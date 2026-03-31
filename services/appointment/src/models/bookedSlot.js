import mongoose from "mongoose";
const bookedSlotsSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      default: false,
    },
    slot: {
      type: String,
      default: false,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
  },
  { timestamps: true }
);

export default mongoose.model("BookedSlots", bookedSlotsSchema);
