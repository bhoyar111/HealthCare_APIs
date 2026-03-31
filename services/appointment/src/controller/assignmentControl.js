import AssignmentControl from "../models/assignmentControl.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import User from "../models/users.js";
import { createAndSendNotification } from "./notificationControl.js";

/**
 *Sent Notification to patient and provider
 */
const sendAssignmentNotifications = async (assignment) => {
  try {
    const patient = await User.findById(assignment?.patientId);
    const provider = await User.findById(assignment?.providerId);
    const admins = await User.findOne({ role: "Admin" });

    // Push + Email for Patient
    if (patient) {
      await createAndSendNotification({
        toEmail: patient?.email,
        recipientRole: "Patient",
        recipientId: patient?._id,
        type: "ASSIGNMENT",
        title: "Expert assigned to you",
        message: `You have been assigned to ${assignment?.assignExpertName}.`,
        metaData: { assignmentId: assignment._id },
        createdBy: admins?._id,
        channels: ["email", "push"], //  both
        emailTemplateName: "patientAssign",
        emailContent: {
          patientName: patient?.fullName,
          providerName: assignment?.assignExpertName,
          assignedDate: assignment?.assign_date,
        },
        fcmTokens: patient?.fcmToken, //  we’ll handle push below
      });
    }

    // Email for Provider only
    if (provider) {
      await createAndSendNotification({
        toEmail: provider?.email,
        recipientRole: "Provider",
        recipientId: provider._id,
        type: "ASSIGNMENT",
        title: "New Patient Assignment",
        message: `You have been assigned a new patient: ${patient?.fullName}.`,
        metaData: { assignmentId: assignment._id },
        createdBy: admins?._id,
        channels: ["email"], //  only email
        emailTemplateName: "providerAssign",
        emailContent: {
          providerName: provider.fullName,
          patientName: patient?.fullName,
          assignedDate: assignment?.assign_date,
        },
      });
    }
  } catch (error) {
    console.error("Assignment notification error:", error);
  }
};

/**
 * Creates an assignment request for a patient and notifies the admin.
 * @route POST
 * @access Public
 */
const requestAssignment = async (req, res) => {
  try {
    const { patientId, patientName } = req.body;

    // 1. Check if patient already has a pending unassigned request
    const existingRequest = await AssignmentControl.findOne({
      patientId,
      status: "PENDING",
      isAssigned: false,
    });

    if (existingRequest) {
      return sendSuccess(
        res,
        200,
        "Your request is already sent to the admin. Please wait until an expert is assigned.",
        { requestId: existingRequest._id }
      );
    }

    // 2. No existing pending request → create new one
    const newRequest = await AssignmentControl.create({
      patientId,
      patientName,
      status: "PENDING",
      isAssigned: false,
    });

    // 3. Find all admins
    const admins = await User.find({ role: "Admin" });

    // 4. Notify each admin
    for (const admin of admins) {
      await createAndSendNotification({
        createdBy: patientId,
        recipientId: admin._id,
        toEmail: admin?.email,
        recipientRole: "Admin",
        type: "ASSIGNMENT",
        title: "New Patient Assignment Request",
        message: `${patientName} has requested to be assigned to an expert.`,
        metaData: { assignmentId: newRequest._id },
        channels: ["email"],
        emailTemplateName: "assignmentRequest",
        emailContent: { patientName },
      });
    }

    return sendSuccess(res, 200, "Request sent to admin.", {
      requestId: newRequest._id,
    });
  } catch (err) {
    return sendError(res, 500, "Internal server error", err.message);
  }
};

/**
 * Assigns a provider to a patient and updates the assignment record.
 * Sends notifications to both patient and provider.
 * @route POST
 * @access Public
 */
const assignExpert = async (req, res) => {
  try {
    const { requestId, providerId, assignExpertName } = req.body;

    const assignment = await AssignmentControl.findById(requestId);

    if (!assignment) {
      return sendError(res, 200, "Assignment request not found");
    }

    // 1. Mark all other records for this patient as INACTIVE
    await AssignmentControl.updateMany(
      {
        patientId: assignment.patientId,
        _id: { $ne: assignment._id },
      },
      {
        $set: { status: "INACTIVE", isAssigned: true },
      }
    );

    // 2. Update current assignment to ACTIVE
    assignment.providerId = providerId;
    assignment.assignExpertName = assignExpertName;
    assignment.status = "ACTIVE";
    assignment.isAssigned = true;
    assignment.assign_date = new Date();

    const dataSaved = await assignment.save();

    // 3. Update provider's assignedToPatient = true
    await User.findByIdAndUpdate(
      { _id: providerId },
      {
        assignedToPatient: true,
      }
    );

    // 4. Update assignedCount (how many active assignments for this provider)
    const assignedCount = await AssignmentControl.countDocuments({
      providerId: providerId,
      status: "ACTIVE",
    });

    await User.findByIdAndUpdate(
      { _id: providerId },
      {
        assignedCount,
      }
    );

    // Send Push notification to Patient

    await sendAssignmentNotifications(dataSaved);

    return sendSuccess(res, 200, "Provider assigned successfully.", {
      assignment,
      assignedCount,
    });
  } catch (err) {
    console.log("err_______", err);

    return sendError(res, 500, "Internal server error", err.message);
  }
};

/**
 * Retrieves a list of all patient-provider assignments.
 * @route GET
 * @access Public
 */
const listAllAssignment = async (req, res) => {
  try {
    let { limit, page, status, searchText } = req.query;

    limit = parseInt(limit) || 10;
    page = parseInt(page) || 1;

    const filter = {};

    // Apply status filter only if status is not "ALL"
    if (
      status &&
      status !== "ALL" &&
      ["PENDING", "ACTIVE", "INACTIVE"].includes(status)
    ) {
      filter.status = status;
    }

    // Apply search filter
    if (searchText) {
      filter.$or = [
        { patientName: { $regex: searchText, $options: "i" } },
        { assignExpertName: { $regex: searchText, $options: "i" } },
      ];
    }

    // Fetch filtered, paginated records using aggregation
    const assignments = await AssignmentControl.aggregate([
      { $match: filter },
      {
        $addFields: {
          statusOrder: {
            $switch: {
              branches: [
                { case: { $eq: ["$status", "PENDING"] }, then: 0 },
                { case: { $eq: ["$status", "ACTIVE"] }, then: 1 },
                { case: { $eq: ["$status", "INACTIVE"] }, then: 2 },
              ],
              default: 3,
            },
          },
        },
      },
      { $sort: { statusOrder: 1, createdAt: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
    ]);

    // Get counts separately
    const [totalCount, totalPending, totalActive, totalInactive] =
      await Promise.all([
        AssignmentControl.countDocuments({}), // total records (all)
        AssignmentControl.countDocuments({ status: "PENDING" }),
        AssignmentControl.countDocuments({ status: "ACTIVE" }),
        AssignmentControl.countDocuments({ status: "INACTIVE" }),
      ]);

    return sendSuccess(res, 200, "Successfully fetched assignment list", {
      result: assignments,
      totalPages: Math.ceil(totalCount / limit),
      totalRecords: totalCount,
      totalPending,
      totalActive,
      totalInactive,
    });
  } catch (error) {
    return sendError(
      res,
      500,
      "Failed to fetch assignment list",
      error.message
    );
  }
};

/**
 * Retrieves a specific assignment by its ID.
 * @route GET
 * @access Public
 */
const getAssignmentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id.length !== 24) {
      return sendError(res, 400, "Invalid assignment ID");
    }

    const assignment = await AssignmentControl.findById(id)
      .populate("patientId", "firstName lastName email")
      .populate("providerId", "firstName lastName email");

    if (!assignment) {
      return sendError(res, 200, "Assignment not found");
    }

    return sendSuccess(res, 200, "Assignment fetched successfully", assignment);
  } catch (error) {
    return sendError(res, 500, "Failed to fetch assignment", error.message);
  }
};

/**
 * Retrieves a assignment axpert.
 * @route GET
 * @access Public
 */
const getMyAssignedExpert = async (req, res) => {
  try {
    const userId = req.user._id; // patient loginId from auth middleware

    if (req.user.role !== "Patient") {
      return sendError(res, 403, "Only patients can view assigned experts");
    }

    const assignment = await AssignmentControl.findOne({
      patientId: userId,
      isAssigned: true,
      status: "ACTIVE",
    })
      .populate("providerId", "fullName email specialization profile_pic") // only expert fields you want
      .lean();

    if (!assignment) {
      return sendError(res, 404, "No expert assigned to this patient");
    }

    // Only return provider details
    const expertDetails = {
      _id: assignment.providerId._id,
      fullName: assignment.providerId.fullName,
      email: assignment.providerId.email,
      specialization: assignment.providerId.specialization || null,
      assign_date: assignment.assign_date,
    };

    return sendSuccess(
      res,
      200,
      "Assignment fetched successfully",
      expertDetails
    );
  } catch (error) {
    console.error("Error fetching assignment:", error);
    return sendError(res, 500, "Server error");
  }
};

export default {
  requestAssignment,
  assignExpert,
  listAllAssignment,
  getAssignmentById,
  getMyAssignedExpert,
};
