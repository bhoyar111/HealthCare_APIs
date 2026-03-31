import mongoose from "mongoose";

const TransactionSchema = new mongoose.Schema(
  {
    amountPaid: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
    },
    status: {
      type: String,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
      required: true,
    },
    paymentMode: {
      type: String,
    },
    paymentType: {
      type: String,
    },
    transactionId: {
      type: String,
      unique: true,
      index: true,
    },
    stripeCustomerId: {
      type: String,
      index: true,
    },
    stripeSubscriptionId:{
        type: String,
        index: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubscriptionPurchase",
      index: true,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    gatewayTxnId: {
      type: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", TransactionSchema);
