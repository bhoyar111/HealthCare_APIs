import mongoose from "mongoose";

// Sub-schemas
const FamilyMemberSchema = new mongoose.Schema({
  name: { type: String },
  birthYear: { type: Number },
  isCaregiver: { type: Boolean, default: false },
  isPrimaryContact: { type: Boolean, default: false },
});

const MedicationSchema = new mongoose.Schema({
  name: { type: String },
  dose: { type: String },
  adherence: {
    type: String,
    enum: ["prescribed", "sometimes", "not_currently"],
  },
});

const AllergySchema = new mongoose.Schema({
  medication: { type: String },
  reaction: { type: String },
});

const SpecialistSchema = new mongoose.Schema({
  specialty: { type: String },
  doctorName: { type: String },
  lastVisitDate: { type: Date },
});

const UtilizationSchema = new mongoose.Schema({
  type: { type: String, enum: ["urgent_care", "er", "hospitalization"] },
  monthYear: { type: String }, // YYYY-MM
  events: { type: Number },
});

const TestResultSchema = new mongoose.Schema({
  testType: { type: String },
  notes: { type: String },
  fileUrl: { type: String },
});

// Main schema
const PatientProfileSchema = new mongoose.Schema(
  {
    // Link to User
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // 1. Life Context
    preferredName: { type: String },
    faithCulture: { type: String },
    occupation: { type: String },
    familyMembers: [FamilyMemberSchema],

    // 2. Medical Snapshot
    activeConditions: [{ type: String }],
    pastMedicalHistory: { type: String },
    surgicalHistory: { type: String },
    familyHistory: { type: String },
    tobaccoUse: { type: String },
    alcoholUse: { type: String },
    drugUse: { type: String },
    medications: [MedicationSchema],
    allergies: [AllergySchema],
    recentUtilization: [UtilizationSchema],
    specialists: [SpecialistSchema],
    testResults: [TestResultSchema],

    // 3. Barriers
    barriersToCare: [{ type: String }],
    otherBarrier: { type: String },

    // 4. Consultation
    chiefConcern: { type: String },
    consultationSummary: { type: String },
    advocatePrimaryCare: { type: Boolean, default: false },
    advocateSpecialist: { type: Boolean, default: false },
    advocateUrgentCare: { type: Boolean, default: false },
    advocateHospitalization: { type: Boolean, default: false },

    // 5. Outcomes
    lastICCDate: { type: Date },
    lastICCResponses: { type: Object },
    lastCSATDate: { type: Date },
    lastCSATResponses: { type: Object },

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("PatientProfile", PatientProfileSchema);
