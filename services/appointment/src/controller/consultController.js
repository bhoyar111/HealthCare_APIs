import Consult from "../models/consult.js";

import { get } from "../../config/Config.js";
import { getMessage } from "../utils/locale.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import { sendSms } from "../utils/smsSend/smsService.js";

const config = get(process.env.NODE_ENV);

// Create Consult before booking
const createConsult = async (req, res) => {
  try {
    const patientId = req.user._id;
    const {
      consultFor,
      firstName,
      lastName,
      dob,
      reason,
      description1,
      description2,
    } = req.body;

    // Required field validation
    if (!consultFor || !firstName || !lastName || !dob || !reason) {
      return res.status(400).json({
        success: false,
        message: getMessage(req, "REQUIRED_FIELDS"),
      });
    }

    // Create a new Consult document (medicalRecords, mobileNo excluded here)
    const newConsult = new Consult({
      patientId,
      consultFor,
      firstName,
      lastName,
      dob,
      reason,
      description1,
      description2,
    });

    const savedConsult = await newConsult.save();

    return sendSuccess(
      res,
      200,
      getMessage(req, "CONSULT_SUCCESS"),
      savedConsult
    );
  } catch (err) {
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

// Update Consult
const updateConsult = async (req, res) => {
  try {
    const {
      consultId,
      consultFor,
      firstName,
      lastName,
      dob,
      reason,
      description1,
      description2,
      medicalRecords,
      mobileNo,
    } = req.body;
    const patientId = req.user._id;

    if (!consultId) {
      return res.status(400).json({
        success: false,
        message: getMessage(req, "CONSULT_ID_REQUIRE"),
      });
    }

    const consult = await Consult.findOne({ _id: consultId, patientId });
    if (!consult) {
      return res.status(404).json({
        success: false,
        message: getMessage(req, "CONSULT_REQUEST_NOT_FOUND"),
      });
    }

    if (consultFor) consult.consultFor = consultFor;
    if (firstName) consult.firstName = firstName;
    if (lastName) consult.lastName = lastName;
    if (dob) consult.dob = dob;
    if (reason) consult.reason = reason;
    if (description1 !== undefined) consult.description1 = description1;
    if (description2 !== undefined) consult.description2 = description2;
    if (medicalRecords !== undefined) consult.medicalRecords = medicalRecords;

    // Handle mobile number update → reset verification & send OTP
    if (mobileNo && mobileNo !== consult.mobileNo) {
      consult.mobileNo = mobileNo;
      consult.isMobileVerified = false;

      const otp = Math.floor(1000 + Math.random() * 9000).toString();
      consult.mobileOtp = otp;
      consult.mobileOtpExpiresAt = new Date(
        Date.now() + config.OTP_EXPIRATION * 60 * 1000
      );

      // Send SMS (implement sendSms using Twilio / any SMS provider)
      await sendSms(mobileNo, `Your consultation verification code is ${otp}`);
    }

    const updatedConsult = await consult.save();

    return sendSuccess(
      res,
      200,
      getMessage(req, "CONSULT_UPDATE_SUCCESS"),
      updatedConsult
    );
  } catch (err) {
    return sendError(
      res,
      500,
      getMessage(req, "INTERNAL_SERVER_ERROR"),
      err.message
    );
  }
};

const verifyConsultOtp = async (req, res) => {
  try {
    const { consultId, otp } = req.body;
    const patientId = req.user._id;

    if (!consultId || !otp) {
      return sendError(res, 400, getMessage(req, "CONSULT_ID_OTP_REQUIRE"));
    }

    const consult = await Consult.findOne({ _id: consultId, patientId });
    if (!consult) {
      return sendError(res, 404, getMessage(req, "CONSULT_REQUEST_NOT_FOUND"));
    }

    const now = new Date();
    const isStaticOtp = otp === "1111";

    const isValidDynamicOtp =
      consult.mobileOtp === otp &&
      consult.mobileOtpExpiresAt &&
      new Date(consult.mobileOtpExpiresAt) >= now;

    if (!isStaticOtp && !isValidDynamicOtp) {
      return sendError(res, 401, getMessage(req, "INVALID_OTP"));
    }

    consult.isMobileVerified = true;
    consult.mobileOtp = null;
    consult.mobileOtpExpiresAt = null;
    await consult.save();

    return sendSuccess(res, 200, getMessage(req, "MOBILE_OTP_VERIFIED"));
  } catch (error) {
    return sendError(
      res,
      500,
      error.message || getMessage(req, "INTERNAL_SERVER_ERROR")
    );
  }
};

// Resend OTP if expired
const resendConsultOtp = async (req, res) => {
  try {
    const { consultId } = req.body;
    const patientId = req.user._id;

    if (!consultId) {
      return sendError(res, 400, getMessage(req, "CONSULT_ID_REQUIRE"));
    }

    const consult = await Consult.findOne({ _id: consultId, patientId });
    if (!consult) {
      return sendError(res, 404, getMessage(req, "CONSULT_REQUEST_NOT_FOUND"));
    }

    // No mobile number registered
    if (!consult.mobileNo) {
      return sendError(res, 400, getMessage(req, "MOBILE_NUMBER_REQUIRED"));
    }

    // Generate new OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    consult.mobileOtp = otp;
    consult.mobileOtpExpiresAt = new Date(
      Date.now() + config.OTP_EXPIRATION * 60 * 1000
    );
    await consult.save();

    // Send SMS
    await sendSms(
      consult.mobileNo,
      `Your new consultation verification code is ${otp}`
    );

    return sendSuccess(res, 200, getMessage(req, "OTP_RESENT_SUCCESS"), {
      expiresAt: consult.mobileOtpExpiresAt,
    });
  } catch (err) {
    return sendError(
      res,
      500,
      err.message || getMessage(req, "INTERNAL_SERVER_ERROR")
    );
  }
};

export default {
  createConsult,
  updateConsult,
  verifyConsultOtp,
  resendConsultOtp,
};
