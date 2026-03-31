import { sendError, sendSuccess } from "../utils/customeResponse.js";
import { get } from "../../config/Config.js";
import Stripe from "stripe";
import Plan from "../models/plan.js";
import User from "../models/users.js";
import { sendEmail } from "../utils/emailSend/sendMail.js";
import TransactionDetails from "../models/transactionDetails.js";
import { invoiceTemplate2 } from "../utils/emailSend/emailTemplate.js";
import SubscriptionPurchase from "../models/subscriptionPurchase.js";
import mongoose from "mongoose";

const stripeSecretKey = get(process.env.NODE_ENV).STRIPE_SECRET_KEY;
const endpointSecret = get(process.env.NODE_ENV).STRIPE_WEBHOOK_SECRET;
const stripe = new Stripe(stripeSecretKey);

/**
  Creating subcription, customer ans save transaction details
  **/
const createOrGetCustomer = async (user) => {
  if (user.stripe_customer_id) return user.stripe_customer_id;

  const customer = await stripe.customers.create({
    email: user?.email,
    name: user?.fullName,
    metadata: { userId: user?._id.toString() },
  });

  // Save stripe_customer_id in user document
  user.stripe_customer_id = customer.id;
  await user.save();

  return customer.id;
};

/* Function to create subscription and return client_secret */
const createStripeSubscription = async (req, res) => {
  try {
    // 1. Input validation
    const { userId, planId, payment_method_id } = req.body;
    console.log("req.body________", req.body);

    if (!userId || !planId || !payment_method_id) {
      return sendError(res, 400, "Missing required fields");
    }

    // 2. Fetch user and plan concurrently
    const [user, plan] = await Promise.all([
      User.findById(userId),
      Plan.findById(planId),
    ]);

    if (!user || !plan) {
      return sendError(res, 400, "Invalid user or plan");
    }

    // 3. Get or create Stripe customer
    const customerId = await createOrGetCustomer(user);
    if (!customerId) {
      return sendError(res, 500, "Failed to get or create customer");
    }

    try {
      await stripe.paymentMethods.attach(payment_method_id, {
        customer: customerId,
      });
    } catch (error) {
      console.error("Attach error:", error.message);
      return sendError(res, 400, "Payment method attach failed", error.message);
    }

    // 4️ Set as default payment method
    await stripe.customers.update(customerId, {
      invoice_settings: { default_payment_method: payment_method_id },
    });

    // 5. Calculate discount and create coupon if applicable
    const price = Number(plan?.planPrice);
    const discountPercentage = Number(plan?.discountPercentage || 0);
    let couponId = null;
    let finalAmount = price;

    if (discountPercentage > 0 && discountPercentage <= 100) {
      const coupon = await stripe.coupons.create({
        percent_off: discountPercentage,
        duration: "once",
      });
      couponId = coupon.id;
      finalAmount = price * (1 - discountPercentage / 100);
    }

    // 6. Create subscription
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: plan?.stripe_price_id }],
      default_payment_method: payment_method_id,
      payment_behavior: "default_incomplete",
      collection_method: "charge_automatically",
      expand: ["latest_invoice.payment_intent"],
      discounts: couponId ? [{ coupon: couponId }] : [],
      payment_settings: {
        payment_method_types: ["card"],
        save_default_payment_method: "on_subscription",
      },
      metadata: {
        userId: userId.toString(),
        planId: plan._id.toString(),
        plan_name: plan.planName || "",
        plan_price: price.toString(),
        discount: discountPercentage.toString(),
        finalAmount: finalAmount.toString(),
        plan_type: plan.type || "",
        payment_mode: "card",
        payment_type: "recurring",
        name: user.fullName || "",
        services: Array.isArray(plan.services) ? plan.services.join(", ") : "",
        invoice_number: `INV-${Date.now()}`,
      },
    });

    // 7. Retrieve client_secret
    let clientSecret =
      subscription?.latest_invoice?.payment_intent?.client_secret;

    if (!clientSecret) {
      const latestInvoiceId =
        typeof subscription.latest_invoice === "string"
          ? subscription.latest_invoice
          : subscription.latest_invoice?.id;

      if (latestInvoiceId) {
        const invoice = await stripe.invoices.retrieve(latestInvoiceId, {
          expand: ["payment_intent"],
        });

        clientSecret = invoice.payment_intent?.client_secret;

        if (!clientSecret) {
          const paymentIntent = await stripe.paymentIntents.create({
            amount: invoice.amount_due,
            currency: invoice.currency,
            customer: customerId,
            payment_method: payment_method_id,
            confirmation_method: "automatic",
            capture_method: "automatic",
            confirm: false,
          });
          clientSecret = paymentIntent.client_secret;
        }
      }

      if (!clientSecret) {
        return sendError(res, 500, "Unable to generate client_secret");
      }
    }

    // 8. Save subscription to database
    const subscriptionPurchase = await SubscriptionPurchase.create({
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscription.id,
      status: subscription.status,
      planDetails: {
        planId: plan._id,
        planName: plan.planName,
        planPrice: price,
        discountPercentage,
        services: plan.services,
        currency: plan.currency,
        planDuration: plan.planDuration,
        amountPaid: finalAmount,
      },
      userId: user._id,
      purchaseDate: new Date(),
      subscriptionStatus: "Active",
    });

    // 9. Update user with subscription reference
    await User.findByIdAndUpdate(user._id, {
      subscription_id: subscriptionPurchase._id,
    });

    // 10. Send success response
    return sendSuccess(res, 200, "Subscription created", {
      subscriptionPurchase: {
        ...subscriptionPurchase.toObject(),
        _id: subscriptionPurchase._id,
      },
      clientSecret,
    });
  } catch (error) {
    console.error("Subscription creation error:", error);
    return sendError(res, 500, "Subscription creation failed", error.message);
  }
};

const saveTransaction = async (req, res) => {
  try {
    const {
      amountPaid,
      currency,
      status,
      userId,
      paymentMode,
      paymentType,
      transactionId,
      stripeCustomerId,
      stripeSubscriptionId,
      subscriptionId,
      gatewayTxnId,
    } = req.body;
    // Convert amountPaid by dividing by 100
    const convertedAmountPaid = amountPaid / 100;

    //  Get subscription details
    const subscription = await SubscriptionPurchase.findById(subscriptionId);
    if (!subscription) {
      return sendError(res, 200, "Subscription not found");
    }

    //  Calculate start & end date based on planDuration enum
    const startDate = new Date();
    const endDate = new Date(startDate);

    switch (subscription.planDetails.planDuration) {
      case "Day":
        endDate.setDate(endDate.getDate() + 1);
        break;
      case "Week":
        endDate.setDate(endDate.getDate() + 7);
        break;
      case "Month":
        endDate.setMonth(endDate.getMonth() + 1);
        break;
      case "Year":
        endDate.setFullYear(endDate.getFullYear() + 1);
        break;
      default:
        // fallback → 1 Month
        endDate.setMonth(endDate.getMonth() + 1);
    }

    //  Save transaction record
    const transaction = await TransactionDetails.create({
      amountPaid: convertedAmountPaid,
      currency,
      status,
      userId,
      paymentMode,
      paymentType,
      transactionId,
      stripeCustomerId,
      stripeSubscriptionId,
      subscriptionId,
      gatewayTxnId,
      startDate,
      endDate,
    });

    //  Update subscription record
    subscription.endDate = endDate;
    subscription.recurringDate = startDate;
    await subscription.save();

    return sendSuccess(res, 200, "Transaction saved successfully", {
      transaction,
      subscription,
    });
  } catch (error) {
    console.error("Save Transaction Error:", error);
    return sendError(res, 500, "Transaction saving failed", error.message);
  }
};

/**------------------------------------------------------------------
  # Purchase subcription details API
--------------------------------------------------------------------**/
const subscriptionPlanDetails = async (req, res) => {
  try {
    const { subscriptionId, userId } = req.query; // or req.body if POST

    if (!subscriptionId || !userId) {
      return sendError(res, 400, "subscriptionId and userId are required");
    }

    //  Get subscription details
    const subscription = await SubscriptionPurchase.findOne({
      _id: subscriptionId,
      userId,
    }).lean();

    if (!subscription) {
      return sendError(res, 200, "Subscription not found");
    }

    //  Get related transaction (ek hi h)
    const txn = await TransactionDetails.findOne({
      subscriptionId,
      userId,
    }).lean();

    return sendSuccess(res, 200, "Subscription details fetched", {
      ...subscription,
      endDate: txn?.endDate || null,
    });
  } catch (error) {
    console.error("subscriptionPlanDetails error:", error);
    return sendError(res, 500, "Failed to get details", error.message);
  }
};

/**------------------------------------------------------------------
  # Cancel Purchased subcription
--------------------------------------------------------------------**/

const cancelSubscription = async (req, res) => {
  try {
    const { userId, subscriptionId } = req.body; // dono bhejne honge

    if (!userId || !subscriptionId) {
      return sendError(res, 400, "userId and subscriptionId are required");
    }

    //  Get subscription by subscriptionId + userId
    const subscription = await SubscriptionPurchase.findOne({
      _id: subscriptionId,
      userId,
      subscriptionStatus: "Active",
    });

    if (!subscription) {
      return sendError(res, 200, "No active subscription found for this user");
    }

    //  Cancel in Stripe
    const canceledStripeSub = await stripe.subscriptions.update(
      subscription.stripeSubscriptionId,
      { cancel_at_period_end: true } //  remove if you want immediate cancel
    );

    //  Update in DB
    subscription.subscriptionStatus = "Canceled";
    await subscription.save();

    return sendSuccess(res, 200, "Subscription canceled successfully", {
      stripeResponse: canceledStripeSub,
      subscriptionId: subscription._id,
    });
  } catch (error) {
    console.error("cancelSubscription error:", error);
    return sendError(res, 500, "Failed to cancel subscription", error.message);
  }
};

/**----------------------------------------
  # Stripe-Webhook-API
-----------------------------------------**/
// Common helpers
const calculateDates = (planDuration) => {
  const startDate = new Date();
  let endDate = new Date(startDate);

  switch (planDuration) {
    case "Day":
      endDate.setDate(endDate.getDate() + 1);
      break;
    case "Week":
      endDate.setDate(endDate.getDate() + 7);
      break;
    case "Month":
      endDate.setMonth(endDate.getMonth() + 1);
      break;
    case "Year":
      endDate.setFullYear(endDate.getFullYear() + 1);
      break;
    default:
      endDate.setMonth(endDate.getMonth() + 1);
  }

  return { startDate, endDate, recurringDate: endDate };
};

// Save transaction wrapper
const savehookTransaction = async (data) => {
  const txn = new TransactionDetails(data);
  return await txn.save();
};

// Send notification emails
const notifyUserAndAdmin = async ({
  userEmail,
  userName,
  subjectUser,
  bodyUser,
  subjectAdmin,
  bodyAdmin,
}) => {
  await sendEmail({
    to: userEmail,
    subject: subjectUser,
    html: bodyUser,
  });

  await sendEmail({
    to: process.env.ADMIN_EMAIL,
    subject: subjectAdmin,
    html: bodyAdmin,
  });
};

// Update subscription purchase
const updateSubscriptionPurchase = async (subscriptionPurchase, updates) => {
  Object.assign(subscriptionPurchase, updates);
  return await subscriptionPurchase.save();
};

// Main Webhook Handler
const stripeWebhookHandler = async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case "invoice.payment_succeeded": {
        const invoice = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(
          invoice.subscription
        );
        const customer = await stripe.customers.retrieve(invoice.customer);

        const subscriptionPurchase = await SubscriptionPurchase.findById(
          subscription.metadata.subscriptionId
        );
        if (!subscriptionPurchase) break;

        const { startDate, endDate, recurringDate } = calculateDates(
          subscriptionPurchase?.planDetails?.planDuration
        );

        await savehookTransaction({
          amountPaid: invoice.amount_paid / 100,
          currency: invoice.currency.toUpperCase(),
          status: "Success",
          userId: subscriptionPurchase.userId,
          paymentMode: "card",
          paymentType: "subscription",
          transactionId: invoice.payment_intent || invoice.id,
          stripeCustomerId: subscription.customer,
          stripeSubscriptionId: subscription.id,
          subscriptionId: subscriptionPurchase._id,
          startDate,
          endDate,
          gatewayTxnId: invoice.payment_intent,
        });

        await updateSubscriptionPurchase(subscriptionPurchase, {
          subscriptionStatus: "Active",
          recurringDate,
        });

        await notifyUserAndAdmin({
          userEmail: customer.email,
          userName: customer.name,
          subjectUser: "Subscription Payment Successful",
          bodyUser: invoiceTemplate2({
            fullName: customer.name || "Valued Customer",
            status: "Payment Successful",
            amount: (invoice.amount_paid / 100).toFixed(2),
            currency: invoice.currency.toUpperCase(),
            hostedInvoiceUrl: invoice.hosted_invoice_url,
            invoicePdf: invoice.invoice_pdf,
            invoiceNumber: invoice.number,
            paymentDate: new Date(invoice.created * 1000).toLocaleString(),
          }),
          subjectAdmin: "New Subscription Activated",
          bodyAdmin: `<p>User ${customer.email} has successfully subscribed. Plan: ${subscriptionPurchase.planDetails.planName}</p>`,
        });

        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(
          invoice.subscription
        );
        const customer = await stripe.customers.retrieve(invoice.customer);
        const subscriptionPurchase = await SubscriptionPurchase.findById(
          subscription.metadata.subscriptionId
        );
        if (!subscriptionPurchase) break;

        await savehookTransaction({
          amountPaid: invoice.amount_due / 100,
          currency: invoice.currency.toUpperCase(),
          status: "Failed",
          userId: subscriptionPurchase.userId,
          paymentMode: "card",
          paymentType: "subscription",
          transactionId: invoice.payment_intent || invoice.id,
          stripeCustomerId: subscription.customer,
          stripeSubscriptionId: subscription.id,
          subscriptionId: subscriptionPurchase._id,
          gatewayTxnId: invoice.payment_intent,
        });

        await updateSubscriptionPurchase(subscriptionPurchase, {
          subscriptionStatus: "Expired",
        });

        await notifyUserAndAdmin({
          userEmail: customer.email,
          userName: customer.name,
          subjectUser: "Subscription Payment Failed",
          bodyUser: `<p>Hi ${customer.name || "User"},</p>
                     <p>Your subscription payment has <strong>failed</strong>. Please update your payment method.</p>`,
          subjectAdmin: "Subscription Payment Failed",
          bodyAdmin: `<p>Subscription for user ${customer.email} has failed.</p>`,
        });

        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const customer = await stripe.customers.retrieve(subscription.customer);
        const subscriptionPurchase = await SubscriptionPurchase.findById(
          subscription.metadata.subscriptionId
        );
        if (!subscriptionPurchase) break;

        await updateSubscriptionPurchase(subscriptionPurchase, {
          subscriptionStatus: "Canceled",
        });

        await savehookTransaction({
          amountPaid: 0,
          currency: "USD",
          status: "Canceled",
          userId: subscriptionPurchase.userId,
          paymentMode: "N/A",
          paymentType: "subscription",
          transactionId: subscription.id,
          stripeCustomerId: subscription.customer,
          stripeSubscriptionId: subscription.id,
          subscriptionId: subscriptionPurchase._id,
        });

        await notifyUserAndAdmin({
          userEmail: customer.email,
          userName: customer.name,
          subjectUser: "Subscription Cancelled",
          bodyUser: `<p>Hi ${customer.name || "User"},</p>
                     <p>Your subscription <strong>has been cancelled</strong>.</p>`,
          subjectAdmin: "Subscription Cancelled",
          bodyAdmin: `<p>User ${customer.email} subscription has been cancelled.</p>`,
        });

        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (err) {
    console.error(`Error handling ${event.type}:`, err.message);
  }

  return res.status(200).json({ received: true });
};

/**------------------------------------------------------------------
  # get subcription details for change plan
--------------------------------------------------------------------**/
const changePlanDetails = async (req, res) => {
  try {
    const { newPlanId, userId } = req.query;

    // 🔹 Fetch user with subscription populated
    const findUserPlan = await User.findById(userId).populate(
      "subscription_id"
    );
    if (!findUserPlan || !findUserPlan?.subscription_id) {
      return sendError(res, 200, "No subscription found for this user");
    }

    // 🔹 Get current purchase details
    const purchasePlanDetails = await SubscriptionPurchase.findById(
      findUserPlan?.subscription_id
    );
    if (!purchasePlanDetails) {
      return sendError(res, 200, "Subscription not found");
    }

    // 🔹 Get new plan details
    const newPlanDetail = await Plan.findById(newPlanId);
    if (!newPlanDetail) {
      return sendError(res, 200, "New plan not found");
    }

    // 🔹 Calculate final amount with discount (if any)
    let finalAmount = newPlanDetail?.planPrice;
    if (
      newPlanDetail?.discountPercentage &&
      newPlanDetail?.discountPercentage > 0
    ) {
      const discountValue =
        (newPlanDetail?.planPrice * newPlanDetail?.discountPercentage) / 100;
      finalAmount = newPlanDetail?.planPrice - discountValue;
    }

    // 🔹 Prepare response
    const responseData = {
      currentPlan: {
        planName: purchasePlanDetails?.planDetails?.planName,
        planPrice: purchasePlanDetails?.planDetails?.planPrice,
        services: purchasePlanDetails?.planDetails?.services,
        planDuration: purchasePlanDetails?.planDetails?.planDuration,
        purchaseDate: purchasePlanDetails?.purchaseDate,
        amountPaid: purchasePlanDetails?.planDetails?.amountPaid,
        discountPercentage:
          purchasePlanDetails?.planDetails?.discountPercentage,
      },
      newPlan: {
        planId: newPlanDetail?._id,
        planName: newPlanDetail?.planName,
        description: newPlanDetail?.description,
        planDuration: newPlanDetail?.planDuration,
        planPrice: newPlanDetail?.planPrice,
        discountPercentage: newPlanDetail?.discountPercentage,
        services: newPlanDetail?.services,
        planPrice: newPlanDetail?.planPrice,
        stripe_price_id: newPlanDetail?.stripe_price_id,
      },
      finalAmount: finalAmount,
    };

    return sendSuccess(
      res,
      200,
      "Plan details fetched successfully",
      responseData
    );
  } catch (error) {
    console.error("subscriptionPlanDetails error:", error);
    return sendError(res, 500, "Failed to get details", error.message);
  }
};

/**------------------------------------------------------------------------
  #Subscription plan change, cancel the old plan and activate the new one. 
  #If clientSecret is null, Stripe will auto-deduct from saved card. 
  #If clientSecret exists, show card payment flow on frontend.
--------------------------------------------------------------------------**/
const changeSubscriptionPlan = async (req, res) => {
  try {
    const { userId, newPlan } = req.body;

    // 1. Find user & current subscription
    const user = await User.findById(userId);
    if (!user || !user.subscription_id) {
      return sendError(res, 200, "No subscription found for this user");
    }

    const currentPurchase = await SubscriptionPurchase.findById(
      user?.subscription_id
    );
    if (!currentPurchase) {
      return sendError(res, 200, "Subscription not found");
    }

    // 2. Cancel old subscription in Stripe
    if (currentPurchase.stripeSubscriptionId) {
      await stripe.subscriptions.cancel(currentPurchase.stripeSubscriptionId);
    }

    currentPurchase.subscriptionStatus = "Canceled";
    currentPurchase.status = "Canceled";
    await currentPurchase.save();

    // 3. Discount Calculation
    let finalAmount = newPlan?.planPrice;
    if (newPlan?.discountPercentage && newPlan?.discountPercentage > 0) {
      const discountValue =
        (newPlan.planPrice * newPlan.discountPercentage) / 100;
      finalAmount = newPlan.planPrice - discountValue;
    }

    // 4. Create coupon if discount exists
    let couponId = null;
    if (newPlan?.discountPercentage > 0) {
      const coupon = await stripe.coupons.create({
        percent_off: newPlan.discountPercentage,
        duration: "once",
      });
      couponId = coupon.id;
    }

    // 5. Create new subscription in Stripe
    const newSubscription = await stripe.subscriptions.create({
      customer: currentPurchase.stripeCustomerId,
      items: [{ price: newPlan?.stripe_price_id }],
      ...(couponId ? { discounts: [{ coupon: couponId }] } : {}),
      payment_behavior: "default_incomplete",
      expand: ["latest_invoice.payment_intent"],
      payment_settings: { save_default_payment_method: "on_subscription" }, //  always expand PI
      metadata: {
        userId: userId,
        planId: newPlan?.planId,
        planName: newPlan?.planName,
        planPrice: newPlan?.planPrice,
        discountPercentage: newPlan?.discountPercentage || 0,
        finalAmount,
        planDuration: newPlan?.planDuration,
        services: newPlan?.services?.join(", ") || "",
      },
    });

    // 6. Force Client Secret
    let clientSecret = null;
    if (newSubscription?.latest_invoice?.payment_intent?.client_secret) {
      clientSecret =
        newSubscription?.latest_invoice?.payment_intent?.client_secret;
    } else {
      const manualPaymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(finalAmount * 100),
        currency: "usd",
        customer: currentPurchase.stripeCustomerId,
        description: `Payment for subscription ${newPlan.planName}`,
        metadata: {
          userId: userId,
          subscriptionId: newSubscription?.id,
          planId: newPlan?._id,
        },
        automatic_payment_methods: { enabled: true },
      });
      clientSecret = manualPaymentIntent?.client_secret;
    }
    // 7. Save DB record
    const newPurchase = new SubscriptionPurchase({
      stripeCustomerId: newSubscription?.customer,
      stripeSubscriptionId: newSubscription?.id,
      subscriptionStatus: "Active",
      planDetails: {
        planName: newPlan?.planName,
        planPrice: newPlan?.planPrice,
        discountPercentage: newPlan?.discountPercentage || 0,
        services: newPlan?.services || [],
        amountPaid: finalAmount,
        currency: "usd",
        planDuration: newPlan?.planDuration,
      },
      userId: user._id,
      purchaseDate: new Date(),
    });

    // Set endDate & recurringDate
    const endDate = new Date();
    switch (newPlan?.planDuration) {
      case "Year":
        endDate.setFullYear(endDate.getFullYear() + 1);
        break;
      case "Month":
        endDate.setMonth(endDate.getMonth() + 1);
        break;
      case "Week":
        endDate.setDate(endDate.getDate() + 7);
        break;
      case "Day":
        endDate.setDate(endDate.getDate() + 1);
        break;
    }
    newPurchase.endDate = endDate;
    newPurchase.recurringDate = endDate;
    const data = await newPurchase.save();

    // 8. Update user subscription_id
    await User.findByIdAndUpdate(user._id, { subscription_id: data._id });

    // 9. Response - always send clientSecret
    if (clientSecret !== null) {
      let stripeDetails = {
        stripeCustomerId: user?.stripe_customer_id,
        stripeSubscriptionId: newSubscription.id,
        subscriptionId: data._id,
        clientSecret: clientSecret,
      };
      return sendSuccess(
        res,
        200,
        "Proceed with payment to activate the new subscription plan",
        {
          type: "Yes",
          stripeDetails,
        }
      );
    } else {
      return sendSuccess(
        res,
        200,
        "Your subscription has been updated successfully",
        {
          type: "No",
        }
      );
    }
  } catch (error) {
    console.error("Change subscription error:", error.message);
    return sendError(res, 500, "Failed to change subscription plan", {
      type: "No",
      error: error.message,
    });
  }
};

/**------------------------------------------------------------------------
  #All subscription transaction history details for admin and user
--------------------------------------------------------------------------**/
const listAllTransactionHistory = async (req, res) => {
  try {
    let { limit, page, searchText, userId, fromDate, toDate } = req.query;

    // Ensure limit and page are numbers
    limit = parseInt(limit);
    page = parseInt(page);
    const skip = (page - 1) * limit;

    const matchStage = {};

    if (userId) {
      matchStage.userId = new mongoose.Types.ObjectId(userId);
    }

    if (fromDate && toDate) {
      matchStage.createdAt = {
        $gte: new Date(fromDate),
        $lte: new Date(toDate),
      };
    }

    // Base pipeline
    const pipeline = [
      { $match: matchStage },

      // Lookup User
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
          pipeline: [{ $project: { fullName: 1, email: 1 } }],
        },
      },
      { $unwind: "$user" },

      // Lookup SubscriptionPurchase
      {
        $lookup: {
          from: "subscriptionpurchases",
          localField: "subscriptionId",
          foreignField: "_id",
          as: "subscription",
          pipeline: [
            {
              $project: {
                planDetails: 1,
                subscriptionStatus: 1,
                purchaseDate: 1,
              },
            },
          ],
        },
      },
      { $unwind: { path: "$subscription", preserveNullAndEmptyArrays: true } },

      // Search filter (transactionId, user.fullName, user.email, subscription.plan_name)
      ...(searchText
        ? [
            {
              $match: {
                $or: [
                  { transactionId: { $regex: searchText, $options: "i" } },
                  { "user.fullName": { $regex: searchText, $options: "i" } },
                  { "user.email": { $regex: searchText, $options: "i" } },
                  {
                    "subscription.planDetails.planName": {
                      $regex: searchText,
                      $options: "i",
                    },
                  },
                ],
              },
            },
          ]
        : []),

      // Sort + Pagination + Count in one go
      {
        $facet: {
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                currency: 1,
                status: 1,
                paymentMode: 1,
                paymentType: 1,
                transactionId: 1,
                endDate: 1,
                user: 1,
                subscription: 1,
                createdAt: 1,
              },
            },
          ],
          totalCount: [{ $count: "count" }],
        },
      },
    ];

    const result = await TransactionDetails.aggregate(pipeline);

    const allList = result[0]?.data || [];
    const count = result[0]?.totalCount[0]?.count || 0;

    const body = {
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalRecords: count,
      result: allList,
    };

    return sendSuccess(res, 200, "Successfully fetched list", body);
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return sendError(res, 500, "Failed to get transaction list", error.message);
  }
};

export default {
  createStripeSubscription,
  saveTransaction,
  subscriptionPlanDetails,
  cancelSubscription,
  stripeWebhookHandler,
  changePlanDetails,
  changeSubscriptionPlan,
  listAllTransactionHistory,
};
