import mongoose from "mongoose";
import ChatThread from "../models/chatThread.js";
import Message from "../models/message.js";
import User from "../models/users.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
// import { createAndSendNotification } from "./notificationControl.js";

const getConversationList = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.params.userId);

    const threads = await ChatThread.find({
      $or: [{ senderId: userId }, { receiverId: userId }],
      isDeleted: false,
    })
      .sort({ updatedAt: -1 })
      .populate("senderId", "fullName profile_pic")
      .populate("receiverId", "fullName profile_pic");

    // Step 1: Build a map to merge duplicate sender/receiver pairs
    const conversationMap = new Map();

    for (const thread of threads) {
      // Normalize pair key (same for both directions)
      const senderId = thread.senderId._id.toString();
      const receiverId = thread.receiverId._id.toString();

      // Create a consistent key — regardless of who is sender or receiver
      const key =
        senderId < receiverId
          ? `${senderId}_${receiverId}`
          : `${receiverId}_${senderId}`;

      // Fetch latest message for this thread
      const latestMessage = await Message.findOne({ threadId: thread._id })
        .sort({ createdAt: -1 })
        .lean();

      // Count unread messages for this thread
      const unreadCount = await Message.countDocuments({
        threadId: thread._id,
        receiverId: userId,
        isRead: false,
        isDeleted: false,
      });

      // Check if a conversation already exists for this pair
      if (!conversationMap.has(key)) {
        conversationMap.set(key, {
          _id: thread._id,
          sender: thread.senderId,
          receiver: thread.receiverId,
          threadName: thread.subject,
          // latestMessage,
          unreadCount,
          updatedAt: thread.updatedAt,
        });
      } else {
        // Update the existing one if this thread is newer
        const existing = conversationMap.get(key);
        if (thread.updatedAt > existing.updatedAt) {
          existing._id = thread._id;
          existing.threadName = thread.subject;
          // existing.latestMessage = latestMessage;
          existing.updatedAt = thread.updatedAt;
        }
        // Add unread counts together
        existing.unreadCount += unreadCount;
      }
    }

    // Step 2: Convert map to array
    const result = Array.from(conversationMap.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );

    return sendSuccess(res, 200, "Conversation list fetched", result);
  } catch (error) {
    console.error("getConversationList error:", error);
    return sendError(res, 500, "Internal server error", error);
  }
};

const getThreadList = async (req, res) => {
  try {
    let { senderId, receiverId } = req.query;

    const filter = { isDeleted: false };

    // Apply filters dynamically
    if (senderId) {
      filter.senderId = new mongoose.Types.ObjectId(senderId);
    }
    if (receiverId) {
      filter.receiverId = new mongoose.Types.ObjectId(receiverId);
    }

    // Fetch filtered threads
    const threads = await ChatThread.find(filter)
      .sort({ updatedAt: -1 })
      .populate("senderId", "fullName profile_pic")
      .populate("receiverId", "fullName profile_pic");

    // 🟢 Prepare response data
    const result = await Promise.all(
      threads.map(async (thread) => {
        const latestMessage = await Message.findOne({ threadId: thread._id })
          .sort({ createdAt: -1 })
          .lean();

        const unreadCount = await Message.countDocuments({
          threadId: thread._id,
          receiverId: receiverId
            ? new mongoose.Types.ObjectId(receiverId)
            : undefined,
          isRead: false,
          isDeleted: false,
        });

        return {
          _id: thread._id,
          threadName: thread.subject,
          sender: thread.senderId,
          receiver: thread.receiverId,
          // latestMessage,
          // unreadCount,
          updatedAt: thread.updatedAt,
        };
      })
    );

    return sendSuccess(
      res,
      200,
      "Filtered thread list fetched successfully",
      result
    );
  } catch (error) {
    console.error("Error fetching thread list:", error);
    return sendError(res, 500, "Internal server error", error);
  }
};

// Create or find conversation
const createConversation = async (req, res) => {
  try {
    const { senderId, receiverId, subject } = req.body;

    if (!senderId || !receiverId) {
      return sendError(res, 400, "Sender and receiver are required");
    }

    // Check if thread already exists with the same users AND subject
    let thread = await ChatThread.findOne({
      $or: [
        { senderId, receiverId, subject },
        { senderId: receiverId, receiverId: senderId, subject },
      ],
      isDeleted: false,
    });

    if (!thread) {
      // Create a new thread if subject is different or thread doesn't exist
      thread = await ChatThread.create({
        senderId,
        receiverId,
        subject: subject || "",
      });
    }

    return sendSuccess(res, 200, "Conversation ready", thread);
  } catch (error) {
    console.error("createConversation error:", error);
    return sendError(res, 500, "Failed to create chat", error);
  }
};

// Send a message
const sendMessage = async (req, res) => {
  try {
    const { threadId, senderId, receiverId, message } = req.body;

    if (!threadId || !senderId || !message)
      return sendError(
        res,
        400,
        "threadId, senderId, and message are required"
      );

    // Ensure thread exists
    const thread = await ChatThread.findById(threadId);
    if (!thread) return sendError(res, 404, "Chat thread not found");

    const newMessage = await Message.create({
      threadId,
      senderId,
      receiverId,
      message,
    });

    // Update thread timestamp for sorting
    thread.updatedAt = new Date();
    await thread.save();

    return sendSuccess(res, 200, "Message sent successfully", newMessage);
  } catch (error) {
    console.error("sendMessage error:", error);
    return sendError(res, 500, "Failed to send message", error);
  }
};

const getMessageByThreadId = async (req, res) => {
  try {
    const { threadId } = req.params;

    const messages = await Message.find({
      threadId,
      isDeleted: false,
    })
      .populate("senderId", "fullName profile_pic")
      .populate("receiverId", "fullName profile_pic")
      .sort({ createdAt: 1 });

    if (!messages.length) return sendSuccess(res, 200, "No messages found", []);

    return sendSuccess(res, 200, "Messages fetched successfully", messages);
  } catch (error) {
    console.error("getMessageByThreadId error:", error);
    return sendError(res, 500, "Failed to fetch messages", error);
  }
};

const sendChatNotification = async (messageData) => {
  try {
    //  Get receiver details
    const receiverData = await User.findById(messageData?.receiverId);
    if (!receiverData) return;

    //  Get sender details (to include name in notification)
    const senderData = await User.findById(messageData?.senderId);
    const senderName = senderData?.fullName;

    // Build notification details
    const notificationData = {
      toEmail: receiverData?.email,
      recipientRole: receiverData?.role,
      type: "CHAT",
      recipientId: receiverData?._id,
      title: "New Message Received",
      message: `You have a new message from ${senderName}.`,
      metaData: { chatId: messageData?.chatId },
      createdBy: messageData?.senderId,
      emailTemplateName: "",
      emailContent: {
        senderName,
        messageText: messageData?.message || "",
      },
      channels: receiverData.role === "Patient" ? ["push"] : [], // Provider gets email
    };

    // Create and send notification
    const notificationResult = await createAndSendNotification(
      notificationData
    );
    if (notificationResult) {
      return {
        success: true,
        message: "Notification sent!",
        body: notificationResult,
      };
    }
  } catch (err) {
    console.error("Error in sendChatNotification:", err);
    return { success: false, message: "Internal server error", err };
  }
};

export default {
  getConversationList,
  getThreadList,
  createConversation,
  sendMessage,
  getMessageByThreadId,
  sendChatNotification,
};
