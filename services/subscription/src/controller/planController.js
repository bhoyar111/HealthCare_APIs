import Plan from "../models/plan.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import { get } from "../../config/Config.js";
import Stripe from "stripe";
/* Create product and price in stripe */
const stripeSecretKey = get(process.env.NODE_ENV).STRIPE_SECRET_KEY;
const stripe = new Stripe(stripeSecretKey);

const createStripeProductAndPrice = async ({ planName, planPrice, planDuration }) => {
  const product = await stripe.products.create({
    name: planName,
  });

  const price = await stripe.prices.create({
    unit_amount: Math.round(planPrice * 100), // Convert dollars to cents
    currency: 'usd',
    recurring: { interval: planDuration.toLowerCase() }, // 'month' or 'year'
    product: product.id,
  });

  return { stripe_product_id: product.id, stripe_price_id: price.id };
};


/* **** Admin-Master: Create or Update Subscription Plan **** */
const createAndUpdatePlan = async (req, res) => {
  try {
    const {
      planId, // optional for updates
      planName,
      description,
      services,
      planPrice,
      planDuration,
      discountPercentage
    } = req.body;

    const normalizedPlanName = planName?.trim();

    // Validation
    if (
      !normalizedPlanName ||
      !services ||
      !Array.isArray(services) ||
      services.length === 0
    ) {
      return sendError(
        res,
        200,
        "planName and at least one service are required."
      );
    }

    // Check for duplicate plan names
    const nameFilter = {
      planName: { $regex: `^${normalizedPlanName}$`, $options: "i" },
      isDeleted: false,
    };

    if (planId) {
      nameFilter._id = { $ne: planId };
    }

    const duplicatePlan = await Plan.findOne(nameFilter);
    if (duplicatePlan) {
      return sendError(res, 200, "A plan with the same name already exists.");
    }

    let result;

    if (planId) {
      // 🟡 Update existing plan
      result = await Plan.findByIdAndUpdate(
        planId,
        {
          planName: normalizedPlanName,
          description,
          services,
          planPrice,
          planDuration,
          discountPercentage
        },
        { new: true }
      );

      if (!result) {
        return sendError(res, 200, "Plan not found for update.");
      }

      return sendSuccess(res, 200, "Plan updated successfully", result);
    } else {
      // 🟢 Create new plan in Stripe
      const { stripe_product_id, stripe_price_id } = await createStripeProductAndPrice({
        planName: normalizedPlanName,
        planPrice,
        planDuration,
      });

      // 🟢 Create new plan in your DB
      const newPlan = new Plan({
        planName: normalizedPlanName,
        description,
        services,
        planPrice,
        planDuration,
        discountPercentage,
        stripe_product_id,
        stripe_price_id,
      });

      result = await newPlan.save();

      return sendSuccess(res, 200, "Plan created successfully", result);
    }
  } catch (error) {
    console.error("An error occurred:", error);
    return sendError(
      res,
      500,
      "Failed to create or update plan",
      error.message
    );
  }
};


const planList = async (req, res) => {
  try {
    const { limit, page, searchText, isActivated } = req.query;

    const filter = { isDeleted: false };

    if(isActivated){
      filter.isActivated = isActivated;
    }

    if (searchText) {
      filter.planName = { $regex: searchText, $options: "i" };
    }

    const allList = await Plan.find(filter)
      .sort({ createdAt: -1 }) // sort by newest first
      .skip(searchText ? 0 : (page - 1) * limit)
      .limit(parseInt(limit)) // ensure limit is a number
      .exec();

    const count = await Plan.countDocuments(filter);

    const body = {
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalRecords: count,
      result: allList,
    };
    if (body) {
      return sendSuccess(res, 200, "Successfully fetched list", body);
    }
  } catch (error) {
    console.error("An error occurred:", error);
    return sendError(res, 500, "Failed to get list", error.message);
  }
};

const managePlan = async (req, res) => {
  try {
    const { planId, action_name, action_value } = req.body;

    const statusUpdated = await Plan.findOneAndUpdate(
      { _id: planId },
      {
        $set: {
          [action_name]: action_value,
        },
      }
    );
    if (statusUpdated) {
      return sendSuccess(
        res,
        200,
        action_name == "isDeleted"
          ? "Plan deleted successfully"
          : "Plan status updated successfully"
      );
    }
  } catch (err) {
    return sendError(res, 500, `failed to update status`, err.message);
  }
};

const getPlanByID = async (req, res) => {
  try {
    const planId = req.query.id;

    const getPlanDetails = await Plan.findById(planId);

    if (getPlanDetails) {
      return sendSuccess(
        res,
        200,
        "Plan details fetched successfully",
        getPlanDetails
      );
    }
  } catch (err) {
    return sendError(res, 500, `failed to update order`, err.essage);
  }
};

export default {
  createAndUpdatePlan,
  getPlanByID,
  managePlan,
  planList,
};
