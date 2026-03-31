import mongoose from "mongoose";

const chatThreadSchema = new mongoose.Schema(
  {
    // Participants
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

    // Optional subject line or chat topic
    subject: {
      type: String,
      trim: true,
      default: "",
    },

    // Soft delete support
    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true } // createdAt, updatedAt
);

export default mongoose.model("ChatThread", chatThreadSchema);
