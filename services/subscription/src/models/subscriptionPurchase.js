import mongoose from "mongoose";

const SubscriptionPurchaseSchema = new mongoose.Schema(
  {
    stripeCustomerId: {
      type: String,
      index: true,
    },
    stripeSubscriptionId: {
      type: String,
      index: true,
    },
    subscriptionStatus: {
      type: String,
      enum: ["Active", "Expired", "Pending",'Canceled'],
      index: true,
    },
    planDetails: {
      planId:{
        type: String,
        ref:"Plan"
      },
      planName: {
        type: String,
        index: true,
        trim: true,
      },
      planPrice: {
        type: Number,
        required: true,
      },
      discountPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      services: [
        {
          type: String,
          trim: true,
        },
      ],
      amountPaid:{
        type: Number,
      },
      currency: {
        type: String,
      },
      planDuration: {
        type: String,
        enum: ["Day", "Week", "Month", "Year"],
        trim: true,
      },
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
      required: true,
    },
    purchaseDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    recurringDate: {
      type: Date,
    },
    status:{
      type: String
    }
  },
  { timestamps: true }
);

export default mongoose.model("SubscriptionPurchase", SubscriptionPurchaseSchema);
