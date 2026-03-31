import mongoose from "mongoose";

/**
 * Main schema for subscription plans.
 * Represents pricing, duration, services offered, and plan status.
 */
const PlanSchema = new mongoose.Schema(
  {
    // Name/title of the subscription plan
    planName: {
      type: String,
      required: true,
      trim: true,
    },

    // Optional description of the plan
    description: {
      type: String,
    },

    // List of services included in this plan
    services: [
      {
        type: String,
        required: true,
        enum: [
          "Analytic Report",
          "Audio Library",
          "Sleep Articles",
          "Talk to Expert",
        ],
      },
    ],

    // Total price of the subscription plan
    planPrice: {
      type: Number,
    },

    // Duration of the plan (e.g., Monthly, Yearly)
    planDuration: {
      type: String,
      enum: ["Month", "Week", "Year", "Day"], // Optional: You can remove enum if you want free-form
      trim: true,
    },

    // Whether the plan is currently available for users to purchase
    isActivated: {
      type: Boolean,
      default: true,
    },

    // Logical deletion flag for soft deletes
    isDeleted: {
      type: Boolean,
      default: false,
    },

    discountPercentage:{
      type: Number
    },
    stripe_product_id:{
      type: String,
    },
    stripe_price_id:{
      type: String,
    }
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
  }
);

export default mongoose.model("Plan", PlanSchema);
