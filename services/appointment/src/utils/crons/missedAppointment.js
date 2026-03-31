import cron from "node-cron";
import appointmentController from "../../controller/appointment.js";

const missedReminderCron = () => {
  // Run every 20 minutes
//   cron.schedule("*/20 * * * *", async () => {
//     console.log("[CRON] Checking for missed appointments...");
//     try {
//       await appointmentController.missedAppointments();
//       console.log("[CRON] markMissedAppointments executed successfully.");
//     } catch (err) {
//       console.error("[CRON] Error running markMissedAppointments:", err);
//     }
//   });
};

export default missedReminderCron;
