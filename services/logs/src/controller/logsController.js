import LoginLogs from "../models/loginLogs.js";
import { saveDetails, updateDataById } from "../utils/customeFunction.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";

const logUserAction = async (req, res) => {
  const { user, action, logsId } = req.body;
  try {
    const ipAddress =
      req?.headers["x-forwarded-for"] || req?.connection?.remoteAddress;

    // If logsId is present, update the existing log
    if (logsId) {
      let data = {
        _id: logsId,
        jsonData: {
          logoutAt: new Date(),
          ipAddress,
        },
      };
      const updatedLog = await updateDataById(LoginLogs, data);

      if (!updatedLog) {
        return sendError(res, 200, "Log not found for update");
      } else {
        return sendSuccess(res, 200, "Log updated successfully", updatedLog);
      }
    } else {
      const logData = {
        userId: user.userId,
        fullName: user.fullName,
        role: user.role,
        email: user.email,
        action,
        ipAddress,
      };

      if (action === "Login") {
        logData.loginAt = new Date();
      }
      if (action === "Logout") {
        logData.logoutAt = new Date();
      }
      const saveData = await saveDetails(LoginLogs, logData);
      return sendSuccess(res, 200, "Log created successfully", saveData);
    }
  } catch (err) {
    return sendError(res, 500, err);
  }
};

export default {
  logUserAction,
};
