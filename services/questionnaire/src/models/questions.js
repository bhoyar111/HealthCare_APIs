import mongoose from "mongoose";

const QuestionsSchema = new mongoose.Schema(
  {
    question: {
      type: String,
    },
    questionFor: {
      type: String,
      enum: ["ICC", "NPS", "CSAT"]
    },
    type: {
      type: String,
    },
    options: [{
      option: {
        type: String,
      }      
    }],  
    isDeleted: {
      type: Boolean,
      default: false,
    },
    isActivated: {
      type: Boolean,
      default: true,
    },
    orderNo: {
      type: Number,
    }
  },
  { timestamps: true }
);
export default mongoose.model("Questions", QuestionsSchema);
