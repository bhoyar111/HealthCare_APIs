import { verifyRole } from "../middleware/ensureAuthorized.js";
import controller from "./controller.js";
import weekDiaryController from "./weekDiaryController.js";
import onBoardingQuestionnaire from "./onBoardingQuestions.js";

export default (router) => {
  router.post('/add-questions', verifyRole(["Admin"]), controller.addQuestions)
  router.put('/update-questions', verifyRole(["Admin"]), controller.updateQuestions)
  router.get('/list-questions', verifyRole(["Admin", "Patient"]), controller.listQuestions)
  router.put('/delete-activate-deactivate-questions', verifyRole(["Admin"]), controller.manageQuestionStatus)
  router.get('/get-questions-by-id', verifyRole(["Admin"]), controller.getQuestionByID)
  router.post('/add-patient-assessment', verifyRole(["Patient"]), controller.addPatientAssessments);
  router.get('/get-patient-assessment',controller.getPatientAssessment);

  // Week Diary Controller
  router.put('/pre-post-assessment-diary', verifyRole(["Admin", "Patient"]), weekDiaryController.prePostDiaryQuestions)
  router.get('/list-pre-post-assess-diary', verifyRole(["Admin", "Patient"]), weekDiaryController.listPrePostDiary)
  router.get('/pre-post-diary-by-id', verifyRole(["Admin", "Patient"]), weekDiaryController.getPrePostDiaryByID)
  

  //On-Boarding-Questions
  router.post('/add-questions-OnBoarding', verifyRole(["Admin"]), onBoardingQuestionnaire.addOnBoardingQuestions)
  router.put('/update-OnBoarding-questions', verifyRole(["Admin"]), onBoardingQuestionnaire.updateOnBoardingQuestions)
  router.get('/list-OnBoarding-questions', verifyRole(["Admin", "Patient"]), onBoardingQuestionnaire.listOnBoardingQuestions)
  router.put('/delete-activate-deactivate-OnBoarding-questions', verifyRole(["Admin"]), onBoardingQuestionnaire.manageOnBoardingQuestionStatus)
  router.get('/get-OnBoarding-questions-by-id', verifyRole(["Admin"]), onBoardingQuestionnaire.getOnBoardingQuestionByID)
  router.post('/add-user-submit', verifyRole(["Patient"]), onBoardingQuestionnaire.addUserSubmit);
  router.get('/get-user-questionnaires', verifyRole(["Patient"]),onBoardingQuestionnaire.getUserSubmission);


  return router;
};
