import mongoose from "mongoose";

const OnBoardingQuestionsSchema = new mongoose.Schema(
  {
    question: {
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
    }
  },
  { timestamps: true }
);
export default mongoose.model("OnBoardingQuestions", OnBoardingQuestionsSchema);
