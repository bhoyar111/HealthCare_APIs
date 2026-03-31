import OnBoardingQuestion from "../models/onBoardingQuestion.js";
import { sendError, sendSuccess } from "../utils/customeResponse.js";
import onBoardingSubmit from "../models/onBoardingSubmit.js";

/* ****Admin-master**** */
const addOnBoardingQuestions = async (req, res) => {
  try {
    const { question, options } = req.body;

    const addObject = {
      question,
      options,
    };

    const questionsData = new OnBoardingQuestion(addObject);
    const questionsResult = await questionsData.save();

    if (questionsResult) {
      return sendSuccess(
        res,
        200,
        `Questions added successfully`,
        questionsResult
      );
    }
  } catch (error) {
    console.error("An error occurred:", error);
    return sendError(
      res,
      500,
      "Failed to add Questions",
      error.message
    );
  }
};

const updateOnBoardingQuestions = async (req, res) => {
  try {
    const { questionId, question, options } = req.body;
    const updateObject = { question, options };

    const updateData = await OnBoardingQuestion.findOneAndUpdate(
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

const listOnBoardingQuestions = async (req, res) => {
  try {
    const { limit, page, searchText } = req.query;
    let sortingarray = { orderNo: 1 };
    let filter = { isDeleted: false };

    if (searchText) {
      filter.question = { $regex: searchText || "", $options: "i" };
    }
    const codeList = await OnBoardingQuestion.find(filter)
      .sort(sortingarray)
      .skip(searchText ? 0 : (page - 1) * limit)
      .limit(limit * 1)
      .exec();

    const count = await OnBoardingQuestion.countDocuments(filter);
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

const manageOnBoardingQuestionStatus = async (req, res) => {
  try {
    const { questionId, action_name, action_value } = req.body;

    const statusUpdated = await OnBoardingQuestion.findOneAndUpdate(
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

const getOnBoardingQuestionByID = async (req, res) => {
  try {
    const questionId = req.query.id;

    const getQuestion = await OnBoardingQuestion.findById(questionId);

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

/* ****UserSubmit**** */
const addUserSubmit = async (req, res) => {
    try {
        const { userId, submission } = req.body;
    
        const addObject = { userId, submission };
    
        const addsubmission = new onBoardingSubmit(addObject);
        const result = await addsubmission.save();
    
        return sendSuccess(res, 200, `Record added successfully.`, result);
      } catch (error) {
        return sendError(res, 500, "Internal server error", error.message);
      }
};

const getUserSubmission = async (req, res) => {
  try {

    const getAssessment = await onBoardingSubmit.find({ userId : req?.user?._id });

    return sendSuccess(res, 200, `Records fetched successfully`, {
      result: getAssessment,
    });
  } catch (error) {
    return sendError(res, 500, "Internal server error", error.message);
  }
};
export default {
  addOnBoardingQuestions,
  updateOnBoardingQuestions,
  listOnBoardingQuestions,
  manageOnBoardingQuestionStatus,
  getOnBoardingQuestionByID,
  addUserSubmit,
  getUserSubmission,
};
