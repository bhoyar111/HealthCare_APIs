// controllers/feedbackController.js
import Feedback from "../models/feedback.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import Appointment from "../models/appointment.js";

/**
 * Add feedback (Patient only)
 */
const addFeedback = async (req, res) => {
  try {
    const { appointmentId, rating, feedbackText, quickTag } = req.body;
    const patientId = req.user._id;

    if (req.user.role !== "Patient") {
      return sendError(res, 403, "Only patients can add feedback");
    }

    if (!appointmentId || !rating) {
      return sendError(res, 400, "AppointmentId and rating are required");
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return sendError(res, 404, "Appointment not found");
    }

    // Ensure the patient giving feedback is the one from the appointment
    if (appointment.patientId.toString() !== patientId.toString()) {
      return sendError(res, 403, "You can only review your own appointments");
    }

    // Prevent duplicate feedback for same appointment
    const existing = await Feedback.findOne({ appointmentId, patientId });
    if (existing) {
      return sendError(
        res,
        400,
        "Feedback already submitted for this appointment"
      );
    }

    const feedback = await Feedback.create({
      appointmentId,
      providerId: appointment.providerId,
      patientId,
      rating,
      feedbackText,
      quickTag,
    });

    return sendSuccess(res, 200, "Feedback submitted successfully", feedback);
  } catch (error) {
    console.error("Add Feedback Error:", error);
    return sendError(res, 500, "Server error");
  }
};

/**
 * Get feedback list (Admin can see all, provider can see their feedback, patient can see their own)
 */
const listFeedback = async (req, res) => {
  try {
    const { limit, page } = req.query;
    const userId = req.user._id;
    const role = req.user.role;

    let filter = {};

    if (role === "Patient") {
      filter.patientId = userId;
    } else if (role === "Provider") {
      filter.providerId = userId;
    } // Admin = no filter, see all

    const feedbackList = await Feedback.find(filter)
      .populate("providerId", "fullName email")
      .populate("patientId", "fullName email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const count = await Feedback.countDocuments(filter);

    let body = {
      totalPages: Math.ceil(count / limit),
      currentPage: Number(page),
      totalRecords: count,
      result: feedbackList,
    };

    return sendSuccess(res, 200, "Successfully fetched feedback list", body);
  } catch (error) {
    console.error("List Feedback Error:", error);
    return sendError(res, 500, "Server error");
  }
};

export default {
  listFeedback,
  addFeedback,
};
