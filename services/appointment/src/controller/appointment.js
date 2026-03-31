import dayjs from "dayjs";
import moment from "moment-timezone";
import mongoose from "mongoose";

import User from "../models/users.js";
import Counter from "../models/counter.js";
import Consult from "../models/consult.js";
import Appointment from "../models/appointment.js";
import BookedSlot from "../models/bookedSlot.js";
import ProviderAvailability from "../models/providerAvailability.js";

import { getMessage } from "../utils/locale.js";
import { get } from "../../config/Config.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import { createAndSendNotification } from "./notificationControl.js";

const config = get(process.env.NODE_ENV);
/** Send Notification **/

export const sendAppointmentNotifications = async (
  appointment,
  action,
  cancelledBy = null,
  reminderType = null
) => {
  try {
    const patient = await User.findById(appointment?.patientId);
    const provider = await User.findById(appointment?.providerId);
    const admin = await User.findOne({ role: "Admin" });

    if (!patient || !provider || !admin) {
      console.error("Missing patient/provider/admin in notification setup");
      return { success: false, message: "Missing users" };
    }

    const rules = {
      BOOKED: ["admin", "provider"],
      RESCHEDULED: ["admin", "provider"],
      CANCELLED: {
        Admin: ["patient", "provider"],
        Provider: ["patient", "admin"],
        Patient: ["admin", "provider"],
      },
      MISSED: ["admin", "provider", "patient"],
      REMINDER: ["patient", "provider"],
    };

    let recipients = [];

    if (action === "CANCELLED") {
        const key = cancelledBy;
        recipients = rules.CANCELLED[key] || [];
        recipients = rules.CANCELLED[key] || [];
    } else {
      recipients = rules[action] || [];
    }

    const templateMap = {
      BOOKED: {
        provider: "appointmentBookedProvider",
        admin: "appointmentBookedAdmin",
      },
      RESCHEDULED: {
        provider: "appointmentRescheduledProvider",
        admin: "appointmentRescheduledAdmin",
      },
      CANCELLED: {
        patient: "appointmentCancelledPatient",
        provider: "appointmentCancelledProvider",
        admin: "appointmentCancelledAdmin",
      },
      MISSED: {
        patient: "appointmentMissed",
        provider: "appointmentMissed",
        admin: "appointmentMissed",
      },
      REMINDER: {
        patient: "appointmentReminder",
        provider: "appointmentReminder",
      },
    };

    const actionLabels = {
      BOOKED: "Appointment Booked",
      RESCHEDULED: "Appointment Rescheduled",
      CANCELLED: "Appointment Cancelled",
      MISSED: "Appointment Missed",
      REMINDER: "Appointment Reminder",
    };

    let results = [];

    for (const role of recipients) {
      const user =
        role === "patient" ? patient :
        role === "provider" ? provider :
        admin;

      if (!user) continue;

      const templateName = templateMap[action]?.[role];
      if (!templateName) continue;

      const channels = role === "patient" ? ["email", "push"] : ["email"];

      const response = await createAndSendNotification({
        toEmail: user.email,
        recipientRole: role.charAt(0).toUpperCase() + role.slice(1),
        recipientId: user._id,
        type: "APPOINTMENT",
        title: `${actionLabels[action]} - ${appointment.appointment_id}`,
        message: `Appointment ${actionLabels[action].toLowerCase()} between ${patient.fullName} and ${provider.fullName}.`,
        metaData: { appointmentId: appointment._id },
        createdBy: admin._id,
        channels,
        emailTemplateName: templateName,
        emailContent: {
          patientName: patient.fullName,
          providerName: provider.fullName,
          adminName: admin.fullName,
          date: appointment.consultationDate,
          time: appointment.consultationTime,
          cancelReason: appointment.cancelReason || null,
          appointmentId: appointment.appointment_id,
          reminderType,
        },
      });

      results.push({
        role,
        response,
      });
    }

    // Return complete notification details
    return {
      success: true,
      action,
      cancelledBy,
      recipients,
      results,
    };

  } catch (error) {
    console.error("Appointment notification error:", error);
    return { success: false, error: error.message };
  }
};

/** # Provider Available slots based on Timezone **/
const createSlot = (date, slot, providerId, isRescheduled, appointmentData) => {
  return new Promise(async (resolve, reject) => {
    try {
      const getSlot = await BookedSlot.find({
        providerId: { $eq: providerId },
        slot,
        date,
      });
      if (getSlot.length > 0) {
        return reject({
          status: false,
          message: "Slot already booked",
          errorCode: "SLOT_ALREADY_BOOKED",
        });
      }
      const create = new BookedSlot({
        date,
        slot,
        providerId,
      });
      const result = await create.save();
      if (isRescheduled) {
        await BookedSlot.deleteOne({
          date: appointmentData?.consultationDate,
          slot: appointmentData?.consultationTime,
          providerId: providerId,
        });
      }
      if (result) {
        resolve({
          status: true,
          message: "Slot created successfully",
        });
      } else {
        reject({
          status: false,
          message: "Something went wrong while creating slot",
          errorCode: "SLOT_NOT_CREATED",
        });
      }
    } catch (error) {
      reject({
        status: false,
        message: error.message,
      });
    }
  });
};

/**Create provider available Slots */
function generateTimeSlots(startTime, endTime, slotInterval) {
  // Convert HH:mm -> minutes
  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [endHour, endMinute] = endTime.split(":").map(Number);

  let slots = [];
  let currentHour = startHour;
  let currentMinute = startMinute;

  while (
    currentHour < endHour ||
    (currentHour === endHour && currentMinute < endMinute)
  ) {
    let nextHour = currentHour;
    let nextMinute = currentMinute + slotInterval;

    if (nextMinute >= 60) {
      nextMinute -= 60;
      nextHour++;
    }

    // Prevent overflow beyond endTime
    if (
      nextHour > endHour ||
      (nextHour === endHour && nextMinute > endMinute)
    ) {
      break;
    }

    let slotStart = `${String(currentHour).padStart(2, "0")}:${String(
      currentMinute
    ).padStart(2, "0")}`;
    let slotEnd = `${String(nextHour).padStart(2, "0")}:${String(
      nextMinute
    ).padStart(2, "0")}`;

    slots.push({
      slot: `${slotStart}-${slotEnd}`,
      status: 0,
    });

    currentHour = nextHour;
    currentMinute = nextMinute;
  }

  return slots;
}
const providerAvailableSlot = async (req, res) => {
  try {
    const { date, providerId } = req.query;
    const newDate = moment(date, ["YYYY-MM-DD", moment.ISO_8601], true).tz(
      config.TIMEZONE
    );
    const today = moment().tz(config.TIMEZONE);

    // No past days
    if (newDate.isBefore(today, "day")) {
      return sendSuccess(res, 200, getMessage(req, "PAST_DATE_SELECTED"), {
        allAvailableSlots: [],
      });
    }

    // 1. Get provider availability
    const availabilityData = await ProviderAvailability.findOne({
      providerId,
    });

    if (!availabilityData) {
      return sendSuccess(res, 200, getMessage(req, "NO_AVAILABLE"), {
        allAvailableSlots: [],
      });
    }

    const { slot_interval, week_days, monthly_availability } = availabilityData;

    // 2. Get requested day name
    let allSlots = [];

    // Check for specific date availability first (monthly_availability)
    const monthlyAvail = monthly_availability.find((m) =>
      moment(m.date).isSame(newDate, "day")
    );

    if (monthlyAvail) {
      if (!monthlyAvail.is_available) {
        return sendSuccess(
          res,
          200,
          getMessage(req, "DOCTOR_NOT_AVAILABLE_ON_DATE"),
          {
            allAvailableSlots: [],
          }
        );
      }

      // Use date-specific slots
      monthlyAvail.slots.forEach((s) => {
        const generated = generateTimeSlots(
          s.start_time,
          s.end_time,
          parseInt(slot_interval)
        );
        allSlots.push(...generated);
      });
    } else {
      // Otherwise use weekly availability
      const dayName = newDate.format("ddd").toLowerCase(); // mon, tue, ...
      const todaySchedule = week_days.find((d) => d.day === dayName);

      if (!todaySchedule || !todaySchedule.is_available) {
        return sendSuccess(
          res,
          200,
          getMessage(req, "DOCTOR_NOT_AVAILABLE_ON_DATE"),
          { allAvailableSlots: [] }
        );
      }

      allSlots = generateTimeSlots(
        todaySchedule.start_time,
        todaySchedule.end_time,
        parseInt(slot_interval)
      );
    }

    // Remove past slots if same day
    if (newDate.isSame(today, "day")) {
      const currentTime = today.hours() * 100 + today.minutes();
      allSlots = allSlots.filter((slot) => {
        const slotStartTime = parseInt(
          slot.slot.split("-")[0].replace(":", ""),
          10
        );
        return slotStartTime > currentTime;
      });
    }

    // Remove booked slots
    const bookedSlots = await BookedSlot.find({ date, providerId }).lean();
    const bookedSlotList = bookedSlots.map((s) => s.slot);

    if (bookedSlotList.length > 0) {
      allSlots = allSlots.filter((s) => !bookedSlotList.includes(s.slot));
    }

    // Return result
    return sendSuccess(res, 200, getMessage(req, "GETTING_TIME_SLOT"), {
      allAvailableSlots: allSlots,
    });
  } catch (err) {
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

/**  Appointment booking, Listing, View API functions  **/
async function getNextSequenceValue(sequenceName) {
  const sequenceDocument = await Counter.findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { sequence_value: 1 } },
    { new: true, upsert: true }
  ).exec();
  return sequenceDocument?.sequence_value ?? 1;
}
/**Book Appointment */
const bookAppointment = async (req, res) => {
  try {
    const {
      consultationDate,
      consultationTime,
      patientId,
      providerId,
      consultId,
    } = req.body;

    // 0. Validate Consult
    let consult;
    if (consultId) {
      consult = await Consult.findOne({ _id: consultId, patientId });
    } else {
      consult = await Consult.findOne({ patientId })
        .sort({ createdAt: -1 }) // latest consult
        .limit(1);
    }

    if (!consult) {
      return sendError(res, 400, getMessage(req, "CONSULT_ID_REQUIRE"));
    }

    if (!consult.isMobileVerified) {
      return sendError(
        res,
        400,
        getMessage(req, "CONSULT_MOBILE_NOT_VERIFIED")
      );
    }

    // 1. Validate requested date & time
    const requestedDateTime = moment.tz(
      `${consultationDate} ${consultationTime.split("-")[0]}:00`,
      "YYYY-MM-DD HH:mm:ss",
      config.TIMEZONE
    );

    const now = moment().tz(config.TIMEZONE);

    if (!requestedDateTime.isValid()) {
      return sendError(res, 400, getMessage(req, "INVALID_DATE_TIME"));
    }

    if (requestedDateTime.isBefore(now)) {
      return sendError(res, 400, getMessage(req, "NOT_VALID_PASS_APPOI"));
    }

    // 3. Check if provider has created availability for that weekday & time
    const providerAvailability = await ProviderAvailability.findOne({
      providerId: new mongoose.Types.ObjectId(providerId),
    });

    if (!providerAvailability) {
      return sendError(
        res,
        400,
        getMessage(req, "PROVIDER_NOT_CREATE_AVAILABILITY")
      );
    }

    const requestedDay = requestedDateTime.format("ddd").toLowerCase(); // e.g. mon, tue
    const requestedTime = consultationTime.split("-")[0]; // "HH:mm"

    const dayAvailability = providerAvailability.week_days.find(
      (d) => d.day === requestedDay && d.is_available
    );

    if (!dayAvailability) {
      return sendError(res, 400, getMessage(req, "NOT_AVAILABLE_ON_DATE"));
    }

    if (
      requestedTime < dayAvailability.start_time ||
      requestedTime >= dayAvailability.end_time
    ) {
      return sendError(res, 400, getMessage(req, "REQUESTED_TIME"));
    }

    // 4. Prevent double booking (check existing approved appointments)
    const providerAppointment = await Appointment.findOne({
      providerId: new mongoose.Types.ObjectId(providerId),
      consultationDate,
      consultationTime,
      status: { $in: ["APPROVED"] },
    });

    if (providerAppointment) {
      return sendError(res, 400, getMessage(req, "SLOT_BOOK_FOR_PROVIDER"));
    }

    // 5. Create new appointment
    let createAppointmentId = await getNextSequenceValue("appointment");
    await createSlot(consultationDate, consultationTime, providerId);

    const appointmentData = new Appointment({
      appointment_id: "APPOINTMENT-" + createAppointmentId,
      consultationDate,
      consultationTime,
      patientId,
      providerId,
      consultId: consult._id, // link appointment with consult
      status: "APPROVED", // default status
    });

    await appointmentData.save();
    sendAppointmentNotifications(appointmentData, "BOOKED");

    // 6. TODO: send notification to provider
    return sendSuccess(res, 200, getMessage(req, "APPOI_BOOK_SUCCESS"), {
      appointment_id: appointmentData.appointment_id,
      consultId: consult._id,
    });
  } catch (err) {
    console.error("bookAppointment error:", err);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

/*** View Appointment Details */
const getAppointmentById = async (req, res) => {
  try {
    const { appointmentId } = req.query;

    if (!appointmentId) {
      return sendError(res, 400, getMessage(req, "APPOINTMENT_ID_REQUIRED"));
    }

    const appointment = await Appointment.findById(appointmentId)
      .populate(
        "patientId",
        "fullName profile_pic email mobile address gender dob"
      ) // fetch only required fields
      .populate(
        "providerId",
        "fullName profile_pic email mobile speciality experience gender"
      )
      .populate(
        "consultId",
        "consultFor firstName lastName dob reason description1 isMobileVerified"
      );

    if (!appointment) {
      return sendError(res, 200, getMessage(req, "APPOINTMENT_NOT_FOUND"));
    }

    return sendSuccess(
      res,
      200,
      getMessage(req, "APPOINTMENT_FETCH"),
      appointment
    );
  } catch (error) {
    console.error("Get appointment by ID error:", error);
    return sendError(res, 500, getMessage(req, "INTERNAL_SERVER_ERROR"));
  }
};

/*** Cancel Appointment */
const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId, cancelReason } = req.body;
    const userRoleBy = req.user?.role;
     
    if (!appointmentId || !cancelReason) {
      return sendError(res, 400, getMessage(req, "APPOI_ID_CANCLE_REASON"));
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return sendError(res, 200, getMessage(req, "APPOINTMENT_NOT_FOUND"));
    }

    appointment.status = "CANCELLED";
    appointment.cancelReason = cancelReason;
    await appointment.save();

    // send notifications (patient, provider, admin)
    await sendAppointmentNotifications(
      appointment,
      "CANCELLED",
      userRoleBy
    );

    return sendSuccess(
      res,
      200,
      getMessage(req, "APPOI_BOOK_CANCELLED"),
      appointment
    );
  } catch (error) {
    console.error("Cancel appointment error:", error);
    return sendError(res, 500, getMessage(req, "INTERNAL_SERVER_ERROR"));
  }
};

const missedAppointments = async () => {
  try {
    const now = moment().tz(config.TIMEZONE);

    const appointments = await Appointment.find({
      status: { $in: ["PENDING", "APPROVED"] },
    });

    for (const appt of appointments) {
      const [startTime] = appt.consultationTime.split("-");
      const appointmentDateTime = moment.tz(
        `${appt.consultationDate} ${startTime}:00`,
        "YYYY-MM-DD HH:mm:ss",
        config.TIMEZONE
      );

      // if current time is more than X minutes after scheduled time
      if (now.isAfter(appointmentDateTime.add(60, "minutes"))) {
        appt.status = "MISSED";
        await appt.save();
        console.log(`Marked MISSED: ${appt.appointment_id}`);
      }
    }
  } catch (err) {
    console.error("Error marking missed appointments:", err);
  }
};

const completeAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const userRoleBy = req.user?.role;

    if (!appointmentId) {
      return sendError(res, 400, getMessage(req, "APPOINTMENT_ID_REQUIRED"));
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return sendError(res, 200, getMessage(req, "APPOINTMENT_NOT_FOUND"));
    }

    // Update status to COMPLETED
    appointment.status = "COMPLETED";
    await appointment.save();

     // send notifications (patient, provider, admin)
    await sendAppointmentNotifications(
      appointment,
      "COMPLETED",
      userRoleBy
    );

    return sendSuccess(
      res,
      200,
      getMessage(req, "APPOINTMENT_COMPLETED_SUCCESS"),
      appointment
    );
  } catch (error) {
    console.error("Complete appointment error:", error);
    return sendError(res, 500, getMessage(req, "INTERNAL_SERVER_ERROR"));
  }
};

/*** Appointment List for Admin & Provider */
const listAllAppointment = async (req, res) => {
  try {
    let { limit, page, patientName, providerName, status, fromDate, toDate } =
      req.query;

    limit = parseInt(limit) || 10;
    page = parseInt(page) || 1;
    const skip = (page - 1) * limit;

    const matchStage = {};

    // filter according to logged-in user
    if (req.user.role === "Patient") {
      matchStage.patientId = new mongoose.Types.ObjectId(req.user._id);
    } else if (req.user.role === "Provider") {
      matchStage.providerId = new mongoose.Types.ObjectId(req.user._id);
    }

    // filter by status (ignore if ALL)
    if (status && status !== "ALL") {
      matchStage.status = status;
    }

    // filter by createdAt range
    if (fromDate && toDate) {
      matchStage.createdAt = {
        $gte: new Date(fromDate),
        $lte: new Date(toDate),
      };
    }

    const pipeline = [
      { $match: matchStage },

      // join patient info
      {
        $lookup: {
          from: "users",
          localField: "patientId",
          foreignField: "_id",
          as: "patient",
        },
      },
      { $unwind: "$patient" },

      // join provider info
      {
        $lookup: {
          from: "users",
          localField: "providerId",
          foreignField: "_id",
          as: "provider",
        },
      },
      { $unwind: "$provider" },
    ];

    // filter by patientName
    if (patientName) {
      pipeline.push({
        $match: { "patient.fullName": { $regex: patientName, $options: "i" } },
      });
    }

    // filter by providerName
    if (providerName) {
      pipeline.push({
        $match: {
          "provider.fullName": { $regex: providerName, $options: "i" },
        },
      });
    }

    // pagination + counts
    pipeline.push({
      $facet: {
        data: [
          { $sort: { consultationDate: -1, consultationTime: -1 } },
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              appointment_id: 1,
              consultationDate: 1,
              consultationTime: 1,
              status: 1,
              createdAt: 1,
              "patient._id": 1,
              "patient.fullName": 1,
              "patient.email": 1,
              "patient.profile_pic": 1,
              "provider._id": 1,
              "provider.fullName": 1,
              "provider.profile_pic": 1,
              "patient.email": 1,
            },
          },
        ],
        totalCount: [{ $count: "count" }],
        counts: [
          {
            $group: {
              _id: null,
              totalAppointment: { $sum: 1 },
              totalPending: {
                $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] },
              },
              totalApproved: {
                $sum: { $cond: [{ $eq: ["$status", "APPROVED"] }, 1, 0] },
              },
              totalCancelled: {
                $sum: { $cond: [{ $eq: ["$status", "CANCELLED"] }, 1, 0] },
              },
              totalCompleted: {
                $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] },
              },
              totalMissed: {
                $sum: { $cond: [{ $eq: ["$status", "MISSED"] }, 1, 0] },
              },
            },
          },
        ],
      },
    });

    const result = await Appointment.aggregate(pipeline);

    const allList = result[0]?.data || [];
    const count = result[0]?.totalCount[0]?.count || 0;
    const counts = result[0]?.counts[0] || {
      totalAppointment: 0,
      totalPending: 0,
      totalApproved: 0,
      totalCancelled: 0,
      totalCompleted: 0,
      totalMissed: 0,
    };

    const body = {
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalRecords: count,
      ...counts,
      result: allList,
    };

    return sendSuccess(res, 200, getMessage(req, "APPOINTMENT_FETCH"), body);
  } catch (error) {
    console.error("Error fetching list:", error);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      error.message
    );
  }
};

const listProviderPatient = async (req, res) => {
  try {
    let { limit, page, search } = req.query;
    limit = parseInt(limit) || 10;
    page = parseInt(page) || 1;
    const skip = (page - 1) * limit;

    const matchStage = {};

    // Provider only sees assigned patients
    if (req.user.role === "Provider") {
      matchStage.providerId = new mongoose.Types.ObjectId(req.user._id);
    }

    const pipeline = [
      { $match: matchStage },

      // Join patient info
      {
        $lookup: {
          from: "users",
          localField: "patientId",
          foreignField: "_id",
          as: "patient",
        },
      },
      { $unwind: "$patient" },

      // Search filter
      ...(search
        ? [
            {
              $match: {
                "patient.fullName": { $regex: search, $options: "i" },
              },
            },
          ]
        : []),

      // Group to remove duplicate patients
      {
        $group: {
          _id: "$patientId",
          patient: { $first: "$patient" },
        },
      },

      // Pagination
      { $sort: { "patient.fullName": 1 } },
      { $skip: skip },
      { $limit: limit },

      // Clean response
      {
        $project: {
          _id: 1,
          patientId: "$_id",
          fullName: "$patient.fullName",
          email: "$patient.email",
          mobile: "$patient.mobile",
          profile_pic: "$patient.profile_pic",
        },
      },
    ];

    const result = await Appointment.aggregate(pipeline);
    const totalPatients = await Appointment.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$patientId",
        },
      },
      { $count: "count" },
    ]);

    return sendSuccess(res, 200, getMessage(req, "PATIENT_FETCH_SUCCESS"), {
      total: totalPatients[0]?.count || 0,
      page,
      limit,
      data: result,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "Internal Server Error", error.message);
  }
};

/*** Appointment List for Patient */
const getPatientAppointments = async (req, res) => {
  try {
    let { type, limit, page } = req.query; // type = today | upcoming | past
    limit = parseInt(limit) || 10;
    page = parseInt(page) || 1;
    const skip = (page - 1) * limit;

    const patientId = new mongoose.Types.ObjectId(req.user._id);

    // Base filter
    const matchStage = { patientId };

    // Get today's date string (YYYY-MM-DD)
    const today = new Date();
    const todayString = today.toISOString().split("T")[0];

    // Apply type-based date filters
    if (type === "today") {
      matchStage.consultationDate = todayString;
    } else if (type === "upcoming") {
      matchStage.consultationDate = { $gt: todayString };
    } else if (type === "past") {
      matchStage.consultationDate = { $lt: todayString };
    }

    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: "users",
          localField: "providerId",
          foreignField: "_id",
          as: "provider",
        },
      },
      { $unwind: "$provider" },
      { $sort: { consultationDate: 1, consultationTime: 1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          appointment_id: 1,
          consultationDate: 1,
          consultationTime: 1,
          status: 1,
          "provider._id": 1,
          "provider.fullName": 1,
          "provider.specialization": 1,
          "provider.profileImage": 1,
        },
      },
    ];

    const [appointments, totalCount] = await Promise.all([
      Appointment.aggregate(pipeline),
      Appointment.countDocuments(matchStage),
    ]);

    const totalPages = limit > 0 ? Math.ceil(totalCount / limit) : 1;

    return sendSuccess(res, 200, getMessage(req, "APPOINTMENT_FETCH"), {
      currentPage: page,
      perPage: limit,
      totalRecords: totalCount,
      totalPages,
      result: appointments,
    });
  } catch (error) {
    console.error("Error fetching appointments:", error);
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      error.message
    );
  }
};

// Provider dashboard count
const getProviderDashboardStats = async (req, res) => {
  try {
    const matchStage = {};

    if (req.user.role === "Provider") {
      matchStage.providerId = new mongoose.Types.ObjectId(req.user._id);
    }

    const pipeline = [
      { $match: matchStage },

      // Join patient info if you want to apply search
      {
        $lookup: {
          from: "users",
          localField: "patientId",
          foreignField: "_id",
          as: "patient",
        },
      },
      { $unwind: "$patient" },

      {
        $facet: {
          // Unique patients count
          totalPatients: [
            { $group: { _id: "$patientId" } },
            { $count: "count" },
          ],

          // Appointment counts by status
          appointmentStatus: [
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ],

          // Total appointments
          totalAppointments: [{ $count: "count" }],
        },
      },
    ];

    const agg = await Appointment.aggregate(pipeline);

    const totalPatients = agg[0].totalPatients[0]?.count || 0;
    const totalAppointments = agg[0].totalAppointments[0]?.count || 0;

    const statusEnum = [
      "PENDING",
      "CANCELLED",
      "APPROVED",
      "COMPLETED",
      "MISSED",
    ];
    const appointmentStatus = {};
    statusEnum.forEach((status) => {
      const found = agg[0].appointmentStatus.find((a) => a._id === status);
      appointmentStatus[status] = found ? found.count : 0;
    });

    return sendSuccess(res, 200, "Dashboard stats fetched successfully", {
      totalPatients,
      totalAppointments,
      appointmentStatus,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "Internal Server Error", error.message);
  }
};

// Find Consult Booking rate
const getConsultBookingRate = async (req, res) => {
  try {
    const now = dayjs();
    const months = [];

    for (let i = 2; i >= 0; i--) {
      const start = now.subtract(i, "month").startOf("month").toDate();
      const end = now.subtract(i, "month").endOf("month").toDate();
      months.push({
        start,
        end,
        label: now.subtract(i, "month").format("MMM"),
      });
    }

    const results = [];

    for (const month of months) {
      // Total users who had any appointment that month
      const totalUsersThisMonth = await Appointment.distinct("patientId", {
        createdAt: { $gte: month.start, $lte: month.end },
      });

      // Users who booked at least one consult
      const usersWithConsult = await Appointment.distinct("patientId", {
        createdAt: { $gte: month.start, $lte: month.end },
        consultId: { $exists: true, $ne: null },
      });

      const bookingRate =
        totalUsersThisMonth.length > 0
          ? (usersWithConsult.length / totalUsersThisMonth.length) * 100
          : 0;

      results.push({
        month: month.label,
        totalUsers: totalUsersThisMonth.length,
        booked: usersWithConsult.length,
        bookingRate: bookingRate.toFixed(2),
      });
    }

    return res.status(200).json({
      status: true,
      data: results,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: false, message: err.message });
  }
};

const getConsultBooking = async (req, res) => {
  try {
    const now = dayjs();

    // --- Daily bookings (last 1 day) ---
    const dailyBooked = await Appointment.countDocuments({
      createdAt: { $gte: now.startOf("day").toDate() },
      consultId: { $exists: true, $ne: null },
    });

    // --- Weekly bookings (last 7 days) ---
    const weeklyBooked = await Appointment.countDocuments({
      createdAt: { $gte: now.subtract(7, "day").toDate() },
      consultId: { $exists: true, $ne: null },
    });

    // --- Monthly bookings (last 30 days) ---
    const monthlyBooked = await Appointment.countDocuments({
      createdAt: { $gte: now.subtract(30, "day").toDate() },
      consultId: { $exists: true, $ne: null },
    });

    return res.status(200).json({
      status: true,
      data: {
        dailyBooked,
        weeklyBooked,
        monthlyBooked,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: false, message: err.message });
  }
};

// Admin dashboard count
const getAppointmentAdminDetails = async (req, res) => {
  try {
    const pipeline = [
      { $match: {} }, // no filter, get all appointments

      // Join patient info
      {
        $lookup: {
          from: "users",
          localField: "patientId",
          foreignField: "_id",
          as: "patient",
        },
      },
      { $unwind: "$patient" },

      {
        $facet: {
          totalPatients: [
            { $group: { _id: "$patientId" } },
            { $count: "count" },
          ],

          appointmentStatus: [
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ],

          totalAppointments: [{ $count: "count" }],
        },
      },
    ];

    const agg = await Appointment.aggregate(pipeline);

    const totalPatients = agg[0].totalPatients[0]?.count || 0;
    const totalAppointments = agg[0].totalAppointments[0]?.count || 0;

    const statusEnum = [
      "PENDING",
      "CANCELLED",
      "APPROVED",
      "COMPLETED",
      "MISSED",
    ];
    const appointmentStatus = {};
    statusEnum.forEach((status) => {
      const found = agg[0].appointmentStatus.find((a) => a._id === status);
      appointmentStatus[status] = found ? found.count : 0;
    });

    return sendSuccess(res, 200, "Dashboard stats fetched successfully", {
      totalAppointments,
      appointmentStatus,
    });
  } catch (error) {
    console.error(error);
    return sendError(res, 500, "Internal Server Error", error.message);
  }
};

// First-time/ Repeat patients for that month bookings
const getMonthlyConsultStats = async (req, res) => {
  try {
    const now = dayjs();

    // ------------------ Get overall consult history per patient ------------------
    const overallStats = await Appointment.aggregate([
      {
        $match: {
          consultId: { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: "$patientId",
          totalBookings: { $sum: 1 },
        },
      },
    ]);

    const totalFirstTimeConsult = overallStats.filter(
      (p) => p.totalBookings === 1
    ).length;
    const totalRepeatConsult = overallStats.filter(
      (p) => p.totalBookings > 1
    ).length;

    // ------------------  Build last 5 months breakdown -------------------------
    const monthsData = [];

    for (let i = 0; i < 5; i++) {
      const monthStart = now.subtract(i, "month").startOf("month").toDate();
      const monthEnd = now.subtract(i, "month").endOf("month").toDate();

      const monthStats = await Appointment.aggregate([
        {
          $match: {
            consultId: { $exists: true, $ne: null },
            createdAt: { $gte: monthStart, $lte: monthEnd },
          },
        },
        {
          $group: {
            _id: "$patientId",
            bookingCount: { $sum: 1 },
          },
        },
      ]);

      let firstTime = 0;
      let repeat = 0;

      monthStats.forEach((patient) => {
        const history = overallStats.find(
          (p) => p._id.toString() === patient._id.toString()
        );
        if (history?.totalBookings === 1) firstTime++;
        else repeat++;
      });

      monthsData.push({
        month: now.subtract(i, "month").format("MMMM YYYY"),
        totalBookings: monthStats.length,
        firstTimeBookings: firstTime,
        repeatBookings: repeat,
      });
    }

    // ------------------ Response -------------------------
    return sendSuccess(res, 200, "Consult stats fetched successfully", {
      summary: {
        totalFirstTimeConsult,
        totalRepeatConsult,
      },
      monthly: monthsData.reverse(), // oldest → latest
    });
  } catch (err) {
    console.error(err);
    return sendError(res, 500, "Internal Server Error", err.message);
  }
};

export default {
  providerAvailableSlot,
  bookAppointment,
  getAppointmentById,
  cancelAppointment,
  missedAppointments,
  completeAppointment,
  listAllAppointment,
  listProviderPatient,
  getPatientAppointments,
  getProviderDashboardStats,
  getConsultBookingRate,
  getConsultBooking,
  getAppointmentAdminDetails,
  getMonthlyConsultStats,
};
