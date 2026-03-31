import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import routes from "./src/allRoutes.js";
import "./config/Database.js"
import { ensureAuthorized } from "./src/middleware/ensureAuthorized.js";
import stripeRecurringController from './src/controller/stripeRecurringController.js';

const app = express();

app.use(cors({ origin: "*" }));

app.post(
  "/subscription/stripe-webhook",
  express.raw({ type: "application/json" }), stripeRecurringController.stripeWebhookHandler  
);

app.use(bodyParser.json({ limit: "50MB" }));
app.use(bodyParser.json());
app.use(
  bodyParser.urlencoded({
    extended: true,
  })
);
app.get('/', (req, res) => {
  res.send('Subscription is running');
});
app.use(ensureAuthorized);
app.use('/subscription',  routes(express)); 


app.use((req, res) => {
  res.status(404).send("Not Found");
});

export default app;
