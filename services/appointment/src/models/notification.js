// models/Notification.js
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    // Who will receive the notification
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    recipientRole: {
      type: String,
      enum: ["Patient", "Provider", "Admin"],
      required: true,
    },
    // Notification category/type
    type: {
      type: String,
      enum: [
        "APPOINTMENT", // e.g., appointment booked, rescheduled, cancelled
        "ASSIGNMENT", // e.g., provider assigned to patient
        "CHAT", // e.g., new message
        "registration", // e.g., account created, approved
        "TRANSACTION", // e.g., payment success/failure
        "general", // any other generic notifications
      ],
      required: true,
    },

    // Notification details
    title: { type: String, required: true },
    message: { type: String, required: true },
    metaData: { type: Object }, // optional extra data (appointmentId, transactionId, etc.)

    // Read status
    isRead: { type: Boolean, default: false },

    // Push/email flags (optional)
    isPushSent: { type: Boolean, default: false },
    isEmailSent: { type: Boolean, default: false },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
