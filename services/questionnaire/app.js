import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import routes from "./src/allRoutes.js";
import "./config/Database.js"
import { ensureAuthorized } from "./src/middleware/ensureAuthorized.js";

const app = express();
app.use(bodyParser.json({ limit: "50MB" }));
app.use(bodyParser.json());
app.use(
  bodyParser.urlencoded({
    extended: true,
  })
);
app.use(cors({ origin: "*" }));
app.get('/', (req, res) => {
  res.send('questionnaire is running');
});
app.use(ensureAuthorized);
app.use('/questionnaire',  routes(express)); 


app.use((req, res) => {
  res.status(404).send("Not Found");
});

export default app;
