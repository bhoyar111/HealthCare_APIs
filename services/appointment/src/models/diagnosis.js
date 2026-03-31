import mongoose from "mongoose";

const diagnosisSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
    },
    object: {
      type: String,
    },
    assessment: {
      type: String,
    },
    plan: {
      type: String,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Appointment",
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Diagnosis", diagnosisSchema);
