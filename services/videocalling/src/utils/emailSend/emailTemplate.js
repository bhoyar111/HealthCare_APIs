// utils/emailTemplates/chatNotificationTemplate.js

const chatNotificationTemplate = ({ senderName, messageText, chatUrl }) => {
  return `
  <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #333;">
    <h2 style="color: #4a3aff;">New Message Received</h2>
    <p>Hello,</p>
    <p>You have a new message from <strong>${senderName}</strong>.</p>
    <blockquote style="border-left: 4px solid #ddd; margin: 10px 0; padding-left: 10px;">
      ${messageText || "New message received"}
    </blockquote>
    <p>You can reply or continue the conversation by visiting your chat panel.</p>
    ${
      chatUrl
        ? `<a href="${chatUrl}" style="background: #4a3aff; color: #fff; padding: 8px 16px; border-radius: 4px; text-decoration: none;">Open Chat</a>`
        : ""
    }
    <p style="margin-top: 20px; font-size: 12px; color: #888;">
      This is an automated message. Please do not reply to this email.
    </p>
  </div>
  `;
};

export const templates = {
  chatNotificationTemplate
}