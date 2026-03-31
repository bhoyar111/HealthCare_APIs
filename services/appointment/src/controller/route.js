import { verifyRole } from "../middleware/ensureAuthorized.js";
import assignmentController from "./assignmentControl.js";
import appointmentController from "./appointment.js";
import consultController from "./consultController.js";
import diagnosisController from "./diagnosisControl.js";
import patientProfileController from "./patientProfileController.js";
import feedbackController from "./feedbackControl.js";


export default (router) => {
  /*Appointment*/ 
  router.get('/provider-available-slot',verifyRole(["Patient", "Provider","Admin"]), appointmentController.providerAvailableSlot);
  router.post('/book-appointment', appointmentController.bookAppointment);
  router.get('/view-appointment-details', appointmentController.getAppointmentById);
  router.post("/cancel-appointment", appointmentController.cancelAppointment);
  router.post("/completed-appointment", appointmentController.completeAppointment);
  router.get("/appointment-list-for-admin-provider", appointmentController.listAllAppointment);
  router.get("/provider-patients-listing", appointmentController.listProviderPatient);
  router.post("/patient-appointment-list", appointmentController.getPatientAppointments);
  router.get("/provider-details-count", appointmentController.getProviderDashboardStats);
  router.get("/appointment-details-count-for-admin", appointmentController.getAppointmentAdminDetails);
  router.get("/first-repeate-consult-count", appointmentController.getMonthlyConsultStats);

  /*Consultation*/ 
  router.post('/consult-create', verifyRole(["Patient", "Admin"]), consultController.createConsult);
  router.put('/consult-update', verifyRole(["Patient", "Admin"]), consultController.updateConsult);
  router.put('/consult-otp-verify', verifyRole(["Patient", "Admin"]), consultController.verifyConsultOtp);
  router.post('/consult-resend-otp', verifyRole(["Patient", "Admin"]), consultController.resendConsultOtp);

  /*Assignment*/ 
  router.post('/generate-request', verifyRole(["Patient", "Admin"]),assignmentController.requestAssignment);
  router.put('/assign-expert', verifyRole(["Admin"]),assignmentController.assignExpert);
  router.get('/all-assignment-list', verifyRole(["Admin"]),assignmentController.listAllAssignment);
  router.get('/getId-by-request-details', verifyRole(["Admin"]),assignmentController.getAssignmentById);
  router.get('/get-patient-assign-expert-details',verifyRole(["Patient"]), assignmentController.getMyAssignedExpert);

  /*SOAP NOTES*/ 
  router.post("/add-diagnosis", diagnosisController.addDiagnosis); 
  router.put("/update-diagnosis", diagnosisController.updateDiagnosis); 
  router.post("/delete-diagnosis", diagnosisController.deleteDiagnosis); 
  router.get("/view-details", diagnosisController.getPatientDiagnosis); 
  router.get("/list-appointment-diagnosis", diagnosisController.listSoapNotes); 

  /*Feedback*/ 
  router.post("/add-feedback", feedbackController.addFeedback);
  router.get("/feedback-list", feedbackController.listFeedback);

  /*Patient Profile*/ 
  router.get("/patient-profile-details", patientProfileController.getAllPatientProfiles); 
  router.post("/patient-profile-add", patientProfileController.createPatientProfile); 
  router.get("/patient-profile-get-by/:id", patientProfileController.getPatientProfile);
  router.put("/patient-profile-update/:id", patientProfileController.updatePatientProfile); 
  router.delete("/patient-profile-delete/:id", patientProfileController.deletePatientProfile);

  /*Consult Booking rate*/ 
  router.get("/users-consult-booking-rate",appointmentController.getConsultBookingRate);
  router.get("/users-consult-booking",appointmentController.getConsultBooking);

  return router;
};
