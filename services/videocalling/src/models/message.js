import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    // Reference to the parent thread
    threadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatThread",
      required: true,
    },

    // Message sender and receiver
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Actual message text
    message: {
      type: String,
      required: true,
      trim: true,
    },

    // Message status flags
    isRead: {
      type: Boolean,
      default: false,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true } // adds createdAt, updatedAt
);

export default mongoose.model("Message", messageSchema);
