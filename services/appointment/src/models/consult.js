import mongoose from "mongoose";

const consultSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    consultFor: {
      type: String,
      enum: ["Myself", "A Family Member"],
      required: true,
    },
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
    dob: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    description1: {
      type: String,
    },
    description2: {
      type: String,
    },
    medicalRecords: [
      {
        type: String, // file URLs
      },
    ],
    medicalNotes: {
      type: String,
    },
    mobileNo: {
      type: String,
    },
    isMobileVerified: {
      type: Boolean,
      default: false,
    },
    mobileOtp: { 
      type: String 
    },
    mobileOtpExpiresAt: { 
      type: Date 
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Completed", "Cancelled"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Consult", consultSchema);
