import PatientProfile from "../models/patientProfile.js";

import { getMessage } from "../utils/locale.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";

// ------------------- GET ALL PROFILES -------------------
const getAllPatientProfiles = async (req, res) => {
  try {
    let { userId, page, limit, searchText } = req.query;

    // Default pagination values
    page = parseInt(page) || 1;
    limit = parseInt(limit) || 10;
    const skip = (page - 1) * limit;

    // Build query
    const query = { isDeleted: false };
    if (userId) {
      query.userId = userId;
    }

    // Fetch total count for pagination
    const total = await PatientProfile.countDocuments(query);

    if (searchText) {
      const regex = new RegExp(searchText, "i");

      filter.$or = [
        { preferredName: regex },
        { occupation: regex },
        { faithCulture: regex },
        { "familyMembers.name": regex }, // search inside nested array
      ];
    }

    // Fetch profiles with pagination
    const profiles = await PatientProfile.find(query)
      .populate("userId") // include user info
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, getMessage(req, "PATIENT_PROFILES_FETCHED"), {
      total,
      page,
      limit,
      result: profiles,
    });
  } catch (err) {
    console.error("getAllPatientProfiles error:", err);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

// ------------------- CREATE -------------------
const createPatientProfile = async (req, res) => {
  try {
    const { userId } = req.body;

    // Check if user already has a profile
    const exists = await PatientProfile.findOne({ userId, isDeleted: false });
    if (exists) {
      return sendError(res, 400, getMessage(req, "PATIENT_PROFILE_EXISTS"));
    }

    // Prepare data with defaults
    const PatientData = {
      userId,
      preferredName: req.body.preferredName || "",
      faithCulture: req.body.faithCulture || "",
      occupation: req.body.occupation || "",
      familyMembers: req.body.familyMembers || [],
      activeConditions: req.body.activeConditions || [],
      pastMedicalHistory: req.body.pastMedicalHistory || "",
      surgicalHistory: req.body.surgicalHistory || "",
      familyHistory: req.body.familyHistory || "",
      tobaccoUse: req.body.tobaccoUse || "",
      alcoholUse: req.body.alcoholUse || "",
      drugUse: req.body.drugUse || "",
      medications: req.body.medications || [],
      allergies: req.body.allergies || [],
      recentUtilization: req.body.recentUtilization || [],
      specialists: req.body.specialists || [],
      testResults: req.body.testResults || [],
      barriersToCare: req.body.barriersToCare || [],
      otherBarrier: req.body.otherBarrier || "",
      chiefConcern: req.body.chiefConcern || "",
      consultationSummary: req.body.consultationSummary || "",
      advocatePrimaryCare: req.body.advocatePrimaryCare || false,
      advocateSpecialist: req.body.advocateSpecialist || false,
      advocateUrgentCare: req.body.advocateUrgentCare || false,
      advocateHospitalization: req.body.advocateHospitalization || false,
      lastICCDate: req.body.lastICCDate || null,
      lastICCResponses: req.body.lastICCResponses || {},
      lastCSATDate: req.body.lastCSATDate || null,
      lastCSATResponses: req.body.lastCSATResponses || {},
    };

    const profile = await PatientProfile.create(PatientData);

    return sendSuccess(
      res,
      200,
      getMessage(req, "PATIENT_PROFILE_CREATED"),
      profile
    );
  } catch (err) {
    console.error("createPatientProfile error:", err);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

// ------------------- GET BY USER ID -------------------
const getPatientProfile = async (req, res) => {
  try {
    const { id } = req.params;

    const profile = await PatientProfile.findOne({
      _id: id,
      // userId,
      isDeleted: false,
    }).populate("userId");

    if (!profile) {
      return sendError(res, 404, getMessage(req, "PATIENT_PROFILE_NOT_FOUND"));
    }

    return sendSuccess(
      res,
      200,
      getMessage(req, "PATIENT_PROFILES_FETCHED"),
      profile
    );
  } catch (err) {
    console.error("getPatientProfile error:", err);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

// ------------------- UPDATE -------------------
const updatePatientProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Check if profile exists
    const existingProfile = await PatientProfile.findOne({
      _id: id,
      isDeleted: false,
    });

    if (!existingProfile) {
      return sendError(res, 404, getMessage(req, "PATIENT_PROFILE_NOT_FOUND"));
    }

    // 2. Update profile
    const updatedProfile = await PatientProfile.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: req.body },
      { new: true }
    ).populate("userId");

    return sendSuccess(
      res,
      200,
      getMessage(req, "PATIENT_PROFILE_UPDATED"),
      updatedProfile
    );
  } catch (err) {
    console.error("updatePatientProfile error:", err);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

// ------------------- DELETE (SOFT DELETE) -------------------
const deletePatientProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Soft delete the record
    const profile = await PatientProfile.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );

    // 2. If profile not found
    if (!profile) {
      return sendError(res, 404, getMessage(req, "PATIENT_PROFILE_NOT_FOUND"));
    }

    // 3. Success
    return sendSuccess(res, 200, getMessage(req, "PATIENT_PROFILE_DELETED"));
  } catch (err) {
    console.error("deletePatientProfile error:", err);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

export default {
  getAllPatientProfiles,
  createPatientProfile,
  updatePatientProfile,
  getPatientProfile,
  deletePatientProfile,
};
