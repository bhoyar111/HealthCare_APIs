import assignmentControl from "./controller/route.js";

export default function (express) {
  let router = express.Router();

  assignmentControl(router);

  return router;
}
