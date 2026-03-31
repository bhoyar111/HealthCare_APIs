import WeekDiary from "../models/weekDiary.js";
import { sendSuccess, sendError } from "../utils/customeResponse.js";
import {
  getDayRange,
  getMonthRange,
  getWeekRange,
  updateDocument,
} from "../utils/customeFunction.js";

// handle both Pre and Post Diary Assessments
export const prePostDiaryQuestions = async (req, res) => {
  try {
    const { patientId, onDate, diaryId } = req.body;

    if (!patientId || !onDate) {
      return sendError(res, 400, "patientId and onDate are required.");
    }

    const {
      preAssessmentDate,
      preAssessments,
      audioUrls,
      startTime,
      wakeUpTime,
      wakeUpCount,
      duration,
      postAssessments,
      postAssessmentDate,
      notes,
    } = req.body;

    const diaryData = { patientId, onDate };

    if (preAssessmentDate) diaryData.preAssessmentDate = preAssessmentDate;
    if (Array.isArray(preAssessments)) diaryData.preAssessments = preAssessments;
    if (Array.isArray(audioUrls)) diaryData.audioUrls = audioUrls;
    if (startTime) diaryData.startTime = startTime;
    if (wakeUpTime) diaryData.wakeUpTime = wakeUpTime;
    if (wakeUpCount) diaryData.wakeUpCount = wakeUpCount;
    if (duration) diaryData.duration = duration;
    if (Array.isArray(postAssessments)) diaryData.postAssessments = postAssessments;
    if (postAssessmentDate) diaryData.postAssessmentDate = postAssessmentDate;
    if (typeof notes === "string") diaryData.notes = notes;

    if (Object.keys(diaryData).length <= 2) {  // only patientId, onDate present
      return sendError(res, 400, "No valid fields provided to save.");
    }

    let result;

    // If diaryId is provided, update the specific diary record
    if (diaryId) {
      // Update existing diary
      result = await WeekDiary.findByIdAndUpdate(diaryId, { $set: diaryData }, { new: true });
    // If no document found with the provided ID, return 404
      if (!result) return sendError(res, 404, "Diary entry not found with given diaryId.");
      return sendSuccess(res, 200, "Diary entry updated successfully", result);
    } else {
      // Create new entry even if same patientId + onDate exists
      result = await WeekDiary.create(diaryData);
      return sendSuccess(res, 200, "Diary entry created successfully", result);
    }
  } catch (error) {
    console.error("prePostDiaryQuestions error:", error);
    return sendError(res, 500, "Failed to process diary entry", error.message);
  }
};

// Pre and Post Diary Assessments List
export const listPrePostDiary = async (req, res) => {
  try {
    // Extract query parameters from request
    const { onDate, week, month, diaryId, patientId } = req.query;

    const filter = {};

    // Filter by diary ID && patientId (if provided)
    if (diaryId) filter._id = diaryId;
    if (patientId) filter.patientId = patientId;

    // Filter by specific date (onDate) - Matches any entry within that day
    if (onDate) {
      const { start, end } = getDayRange(onDate);
      filter.onDate = { $gte: start, $lte: end };
    }

    // Filter by ISO Week "2025-W30"
    if (week) {
      const range = getWeekRange(week);
      if (range) filter.onDate = { $gte: range.start, $lte: range.end };
    }

    // Filter by Month "2025-07"
    if (month) {
      const { start, end } = getMonthRange(month);
      filter.onDate = { $gte: start, $lte: end };
    }

    // Fetch matching diary entries from DB, sorted by date descending
    const [data, count] = await Promise.all([
      WeekDiary.find(filter).sort({ createdAt: -1 }),
      WeekDiary.countDocuments(filter),
    ]);
    // Send response with data
    return sendSuccess(res, 200, "Diary entries fetched", {
      count,
      data,
    });
  } catch (error) {
    console.error("Error fetching diary entries:", error);
    return sendError(res, 500, "Failed to fetch diary entries", error.message);
  }
};

// Pre and Post Diary Assessments Get by ID
export const getPrePostDiaryByID = async (req, res) => {
  try {
    // Extract diaryId from request query parameters
    const { diaryId } = req.query;
    if (!diaryId) {
      return sendError(res, 404, "Diary not found");
    }
    // Fetch the diary record from DB
    const diary = await WeekDiary.findById(diaryId);
    // If no diary found, return 404
    if (!diary) {
      return sendError(res, 404, "Diary not found");
    }

    // Return success response with the diary data
    return sendSuccess(res, 200, "GetById successfully", diary);
  } catch (error) {
    console.error("prePostDiaryQuestions error:", error);
    return sendError(res, 500, "Failed to process diary entry", error.message);
  }
};

export default {
  prePostDiaryQuestions,
  listPrePostDiary,
  getPrePostDiaryByID,
};
