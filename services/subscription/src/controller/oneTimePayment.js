import { sendError, sendSuccess } from "../utils/customeResponse.js";
import { get } from "../../config/Config.js";
import Stripe from "stripe";
import TransactionDetails from "../models/transactionDetails.js";

const stripeSecretKey = get(process.env.NODE_ENV).STRIPE_SECRET_KEY;
const stripe = new Stripe(stripeSecretKey);

/* One-time-payment */
const createPaymentIntent = (req, res) => {
  try {
    const {
      payment_method_types,
      description,
      plan_name,
      plan_price,
      plan_type,
      userId,
      payment_mode,
      payment_type,
      services,
      name,
      discount,
    } = req.body;

    const type = "subscription";

    // Parse price and discount
    const price = parseFloat(plan_price); // e.g., 50
    const discountPercent = parseFloat(discount) || 0; // e.g., 5

    // Calculate discounted amount
    const discountAmount = (price * discountPercent) / 100;
    const finalAmount = price - discountAmount;

    // Convert to cents for Stripe (Stripe expects amount in the smallest currency unit)
    const amountInCents = Math.round(finalAmount * 100);

    stripe.paymentIntents.create(
      {
        amount: amountInCents,
        currency: "usd",
        payment_method_types: [payment_method_types],
        description,
        metadata: {
          plan_name,
          invoice_number: `${Date.now()}`,
          plan_price: String(plan_price),
          plan_type,
          userId,
          services: Array.isArray(services)
            ? services.join(", ")
            : String(services),
          type,
          payment_mode,
          payment_type,
          role: req.header("role"),
          name,
          discount: String(discountPercent),
          finalAmount: String(finalAmount),
        },
      },
      function (err, paymentIntent) {
        if (err) {
          console.log(err, "err");
          return sendError(res, 500, `INTERNAL_SERVER_ERROR`, err.message);
        } else {
          return sendSuccess(
            res,
            200,
            "Payment intent created successfully!",
            paymentIntent
          );
        }
      }
    );
  } catch (error) {
    console.log(error, "error");
    return sendError(
      res,
      500,
      `failed to create payment intent`,
      error.message
    );
  }
};
const saveTransactionDetails = async (req, res) => {
  try {
    const { data } = req.body;

    if (!data.metadata) {
      return sendError(res, 200, "Missing payment metadata");
    }

    const { metadata, id: transaction_id, currency } = data;

    const {
      invoice_number,
      payment_mode,
      payment_type,
      plan_name,
      plan_price,
      finalAmount,
      discount,
      plan_type,
      services,
      userId,
      name,
    } = metadata;

    // Determine expiry date based on plan type
    let expiry_date = null;
    if (plan_type?.toLowerCase() === "monthly") {
      expiry_date = new Date();
      expiry_date.setMonth(expiry_date.getMonth() + 1);
    } else if (
      plan_type?.toLowerCase() === "yearly" ||
      plan_type?.toLowerCase() === "annual"
    ) {
      expiry_date = new Date();
      expiry_date.setFullYear(expiry_date.getFullYear() + 1);
    }

    const newTransaction = new TransactionDetails({
      subscription_plan_name: plan_name,
      invoice_number,
      plan_price,
      services: services?.split(",").map((s) => s.trim()), // Convert string to array
      currency,
      plan_type,
      expiry_date,
      status: data.status,
      userId,
      userName: name,
      payment_type,
      payment_mode,
      transaction_id,
      discountPercentage: discount,
      finalAmount: finalAmount,
    });

    await newTransaction.save();

    return sendSuccess(
      res,
      200,
      "Transaction saved successfully",
      newTransaction
    );
  } catch (error) {
    console.error("Error saving transaction:", error);
    return sendError(res, 500, "Failed to save transaction", error.message);
  }
};
const listAllTransaction = async (req, res) => {
  try {
    let { limit, page, searchText, status, userId, fromDate, toDate } =
      req.query;

    // Ensure limit and page are numbers
    limit = parseInt(limit);
    page = parseInt(page);
    const skip = (page - 1) * limit;

    const filter = {};

    if (status) {
      filter.status = status; // e.g. 'succeeded', 'failed'
    }

    if (searchText) {
      filter.$or = [
        { subscription_plan_name: { $regex: searchText, $options: "i" } },
        { userName: { $regex: searchText, $options: "i" } },
        { transaction_id: { $regex: searchText, $options: "i" } },
      ];
    }

    if (userId) {
      filter.userId = userId;
    }

    if (fromDate && toDate)
      filter.createdAt = { $gte: new Date(fromDate), $lte: new Date(toDate) };

    const [allList, count] = await Promise.all([
      TransactionDetails.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      TransactionDetails.countDocuments(filter),
    ]);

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
const getTransactionById = async (req, res) => {
  try {
    const { id } = req.query; // assuming route: /transactions/:id

    if (!id) {
      return sendError(res, 400, "Transaction ID is required");
    }

    const transaction = await TransactionDetails.findById(id);

    if (transaction) {
      return sendSuccess(
        res,
        200,
        "Transaction fetched successfully",
        transaction
      );
    }
  } catch (error) {
    console.error("Error fetching transaction by ID:", error);
    return sendError(res, 500, "Failed to get transaction", error.message);
  }
};

export default {
  createPaymentIntent,
  saveTransactionDetails,
  listAllTransaction,
  getTransactionById,
};
