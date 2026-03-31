import CallHistory from "../models/callHistory.js";
import ChatHistory from "../models/chatHistory.js";
import User from "../models/users.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import {
  createVideoSession,
  generateUserToken,
} from "../utils/videoCalling.js";

// In-memory storage for sessions
const sessions = {};

// Create a session that will attempt to transmit streams directly between
export const getSession = async (req, res) => {
  try {
    const sessionData = await createVideoSession();
    sessions[sessionData.sessionId] = sessionData;
    return sendSuccess(res, 200, "Session created", sessionData);
  } catch (err) {
    console.error("Error creating session:", err);
    return sendError(res, 500, "Session creation failed", err.message);
  }
};

// Generate a Token from just a sessionId
export const getUserToken = async (req, res) => {
  try {
    const { sessionId, userId } = req.body;
    if (!sessionId) return sendError(res, 400, "Session ID required");
    const tokenData = generateUserToken(sessionId, userId);
    return sendSuccess(res, 200, "Token generated", tokenData);
  } catch (err) {
    console.error("Error generating token:", err);
    return sendError(res, 500, "Token generation failed", err.message);
  }
};

// Manage call history
export const manageCallHistory = async (req, res) => {
  try {
    const { sessionId, providerId, patientId, action, createdBy } = req.body;

    if (!sessionId || !providerId || !patientId || !action) {
      return sendError(
        res,
        400,
        "sessionId, providerId, patientId and action are required"
      );
    }

    let call = await CallHistory.findOne({ sessionId });

    // Create new record when call starts
    if (!call && action === "start") {
      call = await CallHistory.create({
        sessionId,
        providerId,
        patientId,
        createdBy: createdBy || providerId,
        status: "missed",
      });
    }

    // Update status based on action
    if (call) {
      if (action === "accept") {
        call.status = "accepted";
        call.startedAt = new Date();
      }

      if (action === "decline") {
        call.status = "declined";
      }

      if (action === "cancel") {
        call.status = "cancelled";
      }

      if (action === "end") {
        call.status = "ended";
        call.endedAt = new Date();
        if (call.startedAt) {
          call.duration = (call.endedAt - call.startedAt) / 1000; // seconds
        }
      }

      await call.save();
    }

    return sendSuccess(res, 200, `Call ${action} processed successfully`, call);
  } catch (err) {
    console.error("Error in manageCallHistory:", err);
    return sendError(res, 500, "Call history update failed", err.message);
  }
};

// Manage chat history for send message
export const sendMessage = async (req, res) => {
  try {
    const { callId, senderId, receiverId, message, type, fileUrl } = req.body;

    if (!callId || !senderId || !receiverId)
      return sendError(
        res,
        400,
        "callId, senderId, and receiverId are required"
      );

    const chatMessage = await ChatHistory.create({
      callId,
      senderId,
      receiverId,
      message,
      type: type || "text",
      fileUrl,
    });

    return sendSuccess(res, 200, "Message sent", chatMessage);
  } catch (err) {
    console.error("Error sending message:", err);
    return sendError(res, 500, "Failed to send message", err.message);
  }
};

// Manage chat history for get messages by callId
export const getMessagesByCallId = async (req, res) => {
  try {
    const { callId } = req.params;
    if (!callId) return sendError(res, 400, "callId required");

    const messages = await ChatHistory.find({ callId })
      .populate("senderId", "firstName lastName email")
      .populate("receiverId", "firstName lastName email")
      .sort({ createdAt: 1 });
    const count = await ChatHistory.countDocuments({ callId });

    return sendSuccess(res, 200, "Messages fetched", {
      count,
      data: messages,
    });
  } catch (err) {
    console.error("Error fetching messages:", err);
    return sendError(res, 500, "Failed to fetch messages", err.message);
  }
};

// Manage call soft note by callId
export const saveCallNote = async (req, res) => {
  try {
    const { callId, notes } = req.body;

    if (!callId || !notes) return sendError(res, 400, "Failed to send note");

    const noteUpdated = await CallHistory.findByIdAndUpdate(
      callId,
      { notes },
      { new: true }
    );

    return sendSuccess(res, 200, "Notes update successfully", noteUpdated);
  } catch (err) {
    console.error("Error sending note:", err);
    return sendError(res, 500, "Failed to send note", err.message);
  }
};

export default {
  getSession,
  getUserToken,
  manageCallHistory,
  sendMessage,
  getMessagesByCallId,
  saveCallNote,
};
