import mongoose from "mongoose";

const callHistorySchema = new mongoose.Schema(
  {
    sessionId: { 
      type: String, 
      required: true
    },

    applicationId: { 
      type: String, 
    },

    // appointment
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
    },

    // Caller & Receiver
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Call metadata
    status: {
      type: String,
      enum: ["missed", "accepted", "declined", "cancelled", "ended"],
      default: "missed",
    },

    startedAt: { type: Date },
    endedAt: { type: Date },
    duration: { type: Number }, // in seconds
    notes: { type: String, trim: true },

    // Extra info
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // who initiated
  },
  { timestamps: true }
);

export default mongoose.model("CallHistory", callHistorySchema);
