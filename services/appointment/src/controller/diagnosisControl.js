// controllers/diagnosisController.js
import Diagnosis from "../models/diagnosis.js";
import Appointment from "../models/appointment.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";

/**
 * Provider - Add SOAP Note
 */
const addDiagnosis = async (req, res) => {
  try {
    const { appointmentId, subject, object, assessment, plan } = req.body;

    if (req.user.role !== "Provider") {
      return sendError(res, 403, "Only providers can add SOAP notes");
    }

    if (!appointmentId) {
      return sendError(res, 400, "AppointmentId is required");
    }

    const newNote = await Diagnosis.create({
      subject,
      object,
      assessment,
      plan,
      addedBy: req.user._id,
      appointmentId,
    });

    if (newNote) {
      await Appointment.findByIdAndUpdate(appointmentId, {
        status: "COMPLETED",
      });
      return sendSuccess(res, 200, "SOAP Note added successfully", newNote);
    }
  } catch (error) {
    console.error("Add SOAP Note Error:", error);
    return sendError(res, 500, "Server error");
  }
};

/**
 * Provider - Update SOAP Note
 */
const updateDiagnosis = async (req, res) => {
  try {
    const { id, subject, object, assessment, plan } = req.body;

    if (req.user.role !== "Provider") {
      return sendError(res, 403, "Only providers can update SOAP notes");
    }

    const note = await Diagnosis.findById(id);
    if (!note) return sendError(res, 404, "SOAP Note not found");

    // Ensure provider is the one who added it
    if (note.addedBy.toString() !== req.user._id.toString()) {
      return sendError(res, 403, "You can only update your own notes");
    }

    note.subject = subject || note.subject;
    note.object = object || note.object;
    note.assessment = assessment || note.assessment;
    note.plan = plan || note.plan;

    await note.save();

    return sendSuccess(res, 200, "SOAP Note updated successfully", note);
  } catch (error) {
    console.error("Update SOAP Note Error:", error);
    return sendError(res, 500, "Server error");
  }
};

/**
 * Provider - Delete SOAP Note
 */
const deleteDiagnosis = async (req, res) => {
  try {
    const { diagnosisId } = req.body;

    if (req.user.role !== "Provider") {
      return sendError(res, 403, "Only providers can delete SOAP notes");
    }

    // find and check ownership first
    const note = await Diagnosis.findById({ _id: diagnosisId });
    if (!note) return sendError(res, 200, "SOAP Note not found");

    if (note.addedBy.toString() !== req.user._id.toString()) {
      return sendError(res, 403, "You can only delete your own notes");
    }

    // Soft delete with update
    await Diagnosis.findByIdAndUpdate(
      { _id: diagnosisId },
      { isDeleted: true }
    );

    return sendSuccess(res, 200, "SOAP Note deleted successfully");
  } catch (error) {
    console.error("Delete SOAP Note Error:", error);
    return sendError(res, 500, "Server error");
  }
};

/**
 * Patient - View SOAP Notes (by appointmentId)
 */
const getPatientDiagnosis = async (req, res) => {
  try {
    if (req.user.role !== "Patient") {
      return sendError(res, 403, "Only patients can view their SOAP notes");
    }

    const { id } = req.query;

    const notes = await Diagnosis.findOne({ _id: id }).populate(
      "addedBy",
      "fullName email"
    );

    return sendSuccess(res, 200, "SOAP Notes fetched successfully", notes);
  } catch (error) {
    console.error("Get SOAP Notes Error:", error);
    return sendError(res, 500, "Server error");
  }
};

/**
 * Patient - List SOAP Notes
 */
const listSoapNotes = async (req, res) => {
  try {
    const { limit, page, searchText, appointmentId } = req.query;
    const userId = req.user._id;
    const userRole = req.user.role;

    let filter = {};
    let sortingarray = { createdAt: -1 }; // latest first
    filter.isDeleted = false;
    // Search in subject/object/assessment/plan
    if (searchText) {
      filter.$or = [
        { subject: { $regex: searchText, $options: "i" } },
        { object: { $regex: searchText, $options: "i" } },
        { assessment: { $regex: searchText, $options: "i" } },
        { plan: { $regex: searchText, $options: "i" } },
      ];
    }

    //  Role-based restrictions
    if (userRole === "Patient") {
      // Patient should only see notes for their appointment(s)
      if (!appointmentId) {
        return sendError(res, 400, "AppointmentId is required for patients");
      }
      filter.appointmentId = appointmentId;
    } else if (userRole === "Provider") {
      // Provider can see notes for appointments they handled
      if (!appointmentId) {
        return sendError(res, 400, "AppointmentId is required for providers");
      }
      // confirm provider is assigned to appointment
      const appointment = await Appointment.findById(appointmentId);
      if (
        !appointment ||
        appointment.providerId.toString() !== userId.toString()
      ) {
        return sendError(res, 403, "You are not assigned to this appointment");
      }
      filter.appointmentId = appointmentId;
    } else if (userRole === "Admin") {
      // Admin can see all SOAP notes
      if (appointmentId) filter.appointmentId = appointmentId;
    }

    //  Fetch notes with pagination
    const soapList = await Diagnosis.find(filter)
      .populate("addedBy", "fullName email role")
      .sort(sortingarray)
      .skip(searchText ? 0 : (page - 1) * limit)
      .limit(Number(limit))
      .exec();

    const count = await Diagnosis.countDocuments(filter);

    let body = {
      totalPages: Math.ceil(count / limit),
      currentPage: Number(page),
      totalRecords: count,
      result: soapList,
    };

    return sendSuccess(res, 200, "Successfully fetched list", body);
  } catch (error) {
    console.error("An error occurred while fetching SOAP notes:", error);
    return sendError(res, 500, "Failed to get list", error.message);
  }
};

export default {
  addDiagnosis,
  updateDiagnosis,
  deleteDiagnosis,
  listSoapNotes,
  getPatientDiagnosis,
};
