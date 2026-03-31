import mongoose from "mongoose";

const OnboardingSubmitSchema = new mongoose.Schema(
  {
    submission: [
      {
        questionId: {
          type: String,
        },
        question: {
          type: String,
        },
        answer: {
          type: String,
        },
      },
    ],
    userId: {
      type: mongoose.Schema.Types.ObjectId,
    },
  },
  { timestamps: true }
);
export default mongoose.model("OnboardingSubmit", OnboardingSubmitSchema);
