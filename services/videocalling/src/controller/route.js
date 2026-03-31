import { verifyRole } from "../middleware/ensureAuthorized.js";
import Controller from "./videoCallController.js";
import ChatController from "./chatController.js";
export default (router) => {
  /* Video Calling */
  router.post('/get-session', verifyRole(["Admin", "Patient", "Provider"]), Controller.getSession);
  router.post("/generate-token", verifyRole(["Admin", "Patient", "Provider"]), Controller.getUserToken);
  router.post("/manage-call-hitory", verifyRole(["Admin", "Patient", "Provider"]), Controller.manageCallHistory);
  router.get("/send-message-by/:callId", verifyRole(["Admin", "Patient", "Provider"]), Controller.getMessagesByCallId);
  router.post("/save-call-notes", verifyRole(["Admin", "Patient", "Provider"]), Controller.saveCallNote);
  /* Chat communication History */
  router.get("/get-conversation-list/:userId", ChatController.getConversationList);
  router.get("/get-thread-list", ChatController.getThreadList);
  router.post("/create-conversation", verifyRole(["Admin", "Patient", "Provider"]), ChatController.createConversation);
  router.post('/send-message', ChatController.sendMessage);
  router.get('/all-messages/:threadId', ChatController.getMessageByThreadId);
  
  return router;
};
