import controller from "./logsController.js";

export default (router) => {

  router.post("/login-logs", controller.logUserAction);


  return router;
};
