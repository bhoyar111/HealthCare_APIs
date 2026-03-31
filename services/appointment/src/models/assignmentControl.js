import mongoose from "mongoose";

const AssignmentControlSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    patientName: {
      type: String,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    assignExpertName: {
      type: String,
    },
    status: {
      type: String,
      enum: ["PENDING", "ACTIVE", "INACTIVE"],
      default: "PENDING",
    },
    isAssigned: {
      type: Boolean,
      default: false,
    },
    assign_date: {
      type: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model("AssignmentControl", AssignmentControlSchema);
