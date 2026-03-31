import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    appointment_id: {
      type: String,
      required: true,
    },
    consultationDate: {
      type: String,
    },
    consultationTime: {
      type: String,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    consultId: {
      type: mongoose.Schema.Types.ObjectId,
      // required: true,
      ref: "Consult",
    },
    cancelReason: {
      type: String,
    },
    status: {
      type: String,
      default: "APPROVED",
      enum: ["PENDING", "CANCELLED", "APPROVED", "COMPLETED", "MISSED"],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Appointment", appointmentSchema);
