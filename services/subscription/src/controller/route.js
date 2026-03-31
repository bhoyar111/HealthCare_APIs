import { verifyRole } from "../middleware/ensureAuthorized.js";
import planController from "./planController.js";
import oneTimePaymentController from './oneTimePayment.js';
import stripeRecurringController from "./stripeRecurringController.js";

export default (router) => {
  /* subscription */
  router.post('/add-update-plan', verifyRole(["Admin"]), planController.createAndUpdatePlan);
  router.get('/all-plan-list', verifyRole(["Admin", "Patient"]), planController.planList);
  router.put('/delete-activate-deactivate-plan', verifyRole(["Admin"]), planController.managePlan);
  router.get('/get-plan-by-id', verifyRole(["Admin", "Patient"]), planController.getPlanByID);
  
  /* stripe-one-time-payment */
  router.post("/create-payment-intent", oneTimePaymentController.createPaymentIntent);
  router.post("/save-transaction", oneTimePaymentController.saveTransactionDetails);

  /* stripe-recurring-payment */
  router.post("/create-subscription", verifyRole(["Patient"]),stripeRecurringController.createStripeSubscription);
  router.post("/cancel-subscription", verifyRole(["Patient"]),stripeRecurringController.cancelSubscription);
  router.post ("/change-subscription",verifyRole(["Patient"]),stripeRecurringController.changeSubscriptionPlan);
  router.post ("/save-payment-details",verifyRole(["Patient"]),stripeRecurringController.saveTransaction);
  router.get("/get-subscription-details-byId", verifyRole(["Patient"]),stripeRecurringController.subscriptionPlanDetails);
  router.get("/get-change-plan-details",verifyRole(["Patient"]), stripeRecurringController.changePlanDetails);
  router.get("/get-all-transaction-list", verifyRole(["Admin", "Patient"]),stripeRecurringController.listAllTransactionHistory);

  return router;
};
