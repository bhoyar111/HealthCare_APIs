import logsroute from './controller/route.js';

export default function (express) {
  let router = express.Router();

  logsroute(router);

  return router;
}
