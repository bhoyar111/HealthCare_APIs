import http from "http";
import { get } from "./config/Config.js";
import app from "./app.js";

const env = process.env.NODE_ENV;
const config = get(env);

const port = config.PORT;

const server = http.createServer(app);

server.listen(port, () => {
  console.log(`Questionnaire Server is running--ENV:${env}--Port:${port}`);
});
