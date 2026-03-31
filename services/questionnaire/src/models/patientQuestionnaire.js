import mongoose from "mongoose";

const PatientQuestionnaireSchema = new mongoose.Schema(
  {
    assessments: [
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
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    questionFor: {
      type: String,
      enum: ["ICC", "NPS", "CSAT"],
    },
    comments: {
      type: String,
    },
  },
  { timestamps: true }
);
export default mongoose.model(
  "PatientQuestionnaire",
  PatientQuestionnaireSchema
);
