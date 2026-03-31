import mongoose from "mongoose";

// Define the schema for a weekly diary entry
const WeekDiarySchema = new mongoose.Schema(
  {
    // Date of the diary entry (format: YYYY-MM-DD)
    onDate: {
      type: String,
    },

    // Date when pre-assessments were conducted
    preAssessmentDate: {
      type: String,
    },

    // List of pre-assessment questions and answers
    preAssessments: [
      {
        question: {
          type: String, // Question asked before the day starts
        },
        answer: {
          type: String, // Patient's answer to the question
        },
      },
    ],

    // Reference to the patient this diary entry belongs to
    patientId: {
      type: mongoose.Schema.Types.ObjectId, 
    },

    // Array of audio file URLs associated with the diary entry
    audioUrls: [
      {
        type: String, // URL of an audio recording
      },
    ],

    // Time the patient started their day
    startTime: {
      type: String, 
    },

    // Time the patient woke up
    wakeUpTime: {
      type: String, 
    },

    // Count the patient woke up
    wakeUpCount: {
      type: String, 
    },

    // Duration the patient woke up
    duration: {
      type: String, 
    },

    // List of post-assessment questions and answers
    postAssessments: [
      {
        question: {
          type: String, // Question asked at the end of the day
        },
        answer: {
          type: String, // Patient's answer to the question
        },
      },
    ],

    // Additional notes written by the patient or clinician
    notes: {
      type: String,
    },

    // Date when post-assessments were conducted
    postAssessmentDate: {
      type: String,
    },
  },
  {   
    timestamps: true,
  }
);

// Export the WeekDiary model for use in other parts of the application
export default mongoose.model("WeekDiary", WeekDiarySchema);
