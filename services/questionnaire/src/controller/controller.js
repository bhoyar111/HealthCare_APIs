import PatientQuestionnaire from "../models/patientQuestionnaire.js";
import Questions from "../models/questions.js";
import User from "../models/users.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import { createAndSendNotification } from "./notificationControl.js";

/* ****Admin-master**** */
const addQuestions = async (req, res) => {
  try {
    const { questionFor, question, type, options } = req.body;

    const addObject = {
      question,
      questionFor,
      type,
      options,
    };

    const questionsData = new Questions(addObject);
    const questionsResult = await questionsData.save();

    if (questionsResult) {
      return sendSuccess(
        res,
        200,
        `Questions question added successfully`,
        questionsResult
      );
    }
  } catch (error) {
    console.error("An error occurred:", error);
    return sendError(
      res,
      500,
      "Failed to add Questions questions",
      error.message
    );
  }
};

const updateQuestions = async (req, res) => {
  try {
    const { questionId, questionFor, question, type, options } = req.body;

    const updateObject = {
      questionFor,
      question,
      type,
      options,
    };

    const updateData = await Questions.findOneAndUpdate(
      { _id: questionId },
      { $set: updateObject }
    );
    if (updateData) {
      return sendSuccess(res, 200, `Question updated successfully`);
    }
  } catch (error) {
    console.error("An error occurred:", error);
    return sendError(res, 500, "Failed to update question", error);
  }
};

const listQuestions = async (req, res) => {
  try {
    const { limit, page, questionFor, searchText } = req.query;
    let sortingarray = { orderNo: 1 };
    let filter = { isDeleted: false };
    if (questionFor) {
      filter.questionFor = questionFor;
    }

    if (searchText) {
      filter.question = { $regex: searchText || "", $options: "i" };
    }
    const codeList = await Questions.find(filter)
      .sort(sortingarray)
      .skip(searchText ? 0 : (page - 1) * limit)
      .limit(limit * 1)
      .exec();

    const count = await Questions.countDocuments(filter);
    let body = {
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      totalRecords: count,
      result: codeList,
    };
    return sendSuccess(res, 200, "Successfully fetched list", body);
  } catch (error) {
    console.error("An error occurred:", error);
    return sendError(res, 500, "failed to get list", error.message);
  }
};

const manageQuestionStatus = async (req, res) => {
  try {
    const { questionId, action_name, action_value } = req.body;

    const statusUpdated = await Questions.findOneAndUpdate(
      { _id: questionId },
      {
        $set: {
          [action_name]: action_value,
        },
      }
    );
    if (statusUpdated) {
      return sendSuccess(
        res,
        200,
        action_name == "isDeleted"
          ? "Question deleted successfully"
          : "Question status updated successfully"
      );
    }
  } catch (err) {
    return sendError(res, 500, `failed to update status`, err.message);
  }
};

const getQuestionByID = async (req, res) => {
  try {
    const questionId = req.query.id;

    const getQuestion = await Questions.findById(questionId);

    if (getQuestion) {
      return sendSuccess(
        res,
        200,
        "Question fetched successfully",
        getQuestion
      );
    }
  } catch (err) {
    return sendError(res, 500, `failed to update order`, err.essage);
  }
};

/* ****patient**** */
const addPatientAssessments = async (req, res) => {
  try {
    const { patientId, assessments, questionFor, comments } = req.body;

    const addObject = {
      patientId,
      assessments,
      questionFor,
      comments,
    };

    const addAssessment = new PatientQuestionnaire(addObject);
    const result = await addAssessment.save();
    sendSurveyNotifications(addAssessment, "SUBMITTED");

    return sendSuccess(res, 200, `Record added successfully.`, result);
  } catch (error) {
    return sendError(res, 500, "Internal server error", error);
  }
};

const getPatientAssessment = async (req, res) => {
  try {
    const { page, limit, patientId, fromDate, toDate } = req.query;
    let filter = { patientId: { $eq: patientId } };
    if (fromDate && toDate) {
      const fromDateObj = new Date(`${fromDate} 00:00:00`);
      const toDateObj = new Date(`${toDate} 23:59:59`);
      filter.createdAt = { $gte: fromDateObj, $lte: toDateObj };
    }
    const getAssessment = await PatientQuestionnaire.find(filter)
      .limit(page && limit ? limit : 1)
      .skip(page && limit ? (page - 1) * limit : 0)
      .sort({ createdAt: -1 });
    const totalCount = await PatientQuestionnaire.find(filter).countDocuments();

    const body = {
      totalPages: Math.ceil(totalCount / limit),
      currentPage: page,
      totalRecords: totalCount,
      result: getAssessment,
    };

    return sendSuccess(res, 200, `Records fetched successfully.`, body);
  } catch (error) {
    return sendError(res, 500, "Internal server error", error);
  }
};

export const sendSurveyNotifications = async (survey, action = "SUBMITTED") => {
  try {
    const patient = await User.findById(survey.patientId);
    const admin = await User.findOne({ role: "Admin" });

    if (!patient || !admin) {
      console.error("Missing patient/admin for survey notification");
      return { success: false, message: "Missing users" };
    }

    // Notification Title
    const actionLabels = {
      SUBMITTED: "Survey Assessment Submitted",
    };

    const title = `${actionLabels[action]} - ${patient.fullName}`;
    const message = `Patient ${patient.fullName} submitted a new survey assessment.`;


    // Only Admin receives survey notifications
    const recipient = admin;

    const response = await createAndSendNotification({
      toEmail: recipient.email,
      recipientRole: "Admin",
      recipientId: recipient._id,
      type: "ASSIGNMENT",
      title,
      message,
      metaData: {
        surveyId: survey._id,
        patientId: patient._id,
      },
      createdBy: patient._id,
      channels: ["email", "push"], // push works if admin has fcm
      // emailTemplateName: "assignmentRequestTemplate",
      emailContent: {
        patientName: patient.fullName,
        surveyId: survey._id,
        submittedAt: survey.createdAt,
      },
    });

    return {
      success: true,
      action,
      recipient,
      response,
    };
  } catch (error) {
    console.error("Survey Notification Error:", error);
    return { success: false, error: error.message };
  }
};


export default {
  addQuestions,
  updateQuestions,
  listQuestions,
  manageQuestionStatus,
  getQuestionByID,
  addPatientAssessments,
  getPatientAssessment,
};
