import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import routes from "./src/allRoutes.js";
import "./config/Database.js";
import { ensureAuthorized } from "./src/middleware/ensureAuthorized.js";
import decryptResponse from "./src/decryptResponse.js";
import missedReminderCron from "./src/utils/crons/missedAppointment.js";

const app = express();
app.use(bodyParser.json({ limit: "50MB" }));
app.use(bodyParser.json());
app.use(
  bodyParser.urlencoded({
    extended: true,
  })
);
app.use(cors({ origin: "*" }));
app.get("/", (req, res) => {
  res.send("Appointment is running");
});

app.post("/view-decrypt-res", decryptResponse.viewDecryptRes);


app.use(ensureAuthorized);
app.use("/appointment", routes(express));

app.use((req, res) => {
  res.status(404).send("Not Found");
});

missedReminderCron();

export default app;
