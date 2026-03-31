import express from "express";  // Import Express framework
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from "dotenv";    // Load environment variables from .env file
import cors from "cors";        // Import CORS middleware
import http from "http";
import { proxyRoute } from "./routes/proxy-route.js";  // Import proxy route config
import { setupProxies } from "./middleware/proxy.js";  // Import function to set up proxy routes

dotenv.config();  // Initialize environment variables

const app = express();  // Create an Express app instance

app.use(cors({ origin: "*" }));  

// Proxy Socket.IO traffic to video service
// const socketProxy = createProxyMiddleware({
//   target: process.env.VIDEOCALLING_SERVICE_URL,
//   changeOrigin: true,
//   ws: true,
//   secure: false
// });
// app.use("/socket.io", socketProxy);

app.use('/common-service/uploads', createProxyMiddleware({
  target: process.env.COMMON_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: {
    '^/common-service/uploads': '/uploads',
  },
}));

setupProxies(app, proxyRoute);
// Set up all proxy routes defined in proxyRoute

app.get('/', (req, res) => {
  res.send('Gateway is running!!!');
  // Health check route or root response
});

app.use((req, res) => {
  res.status(404).send("Route Not Found");
   // Fallback for undefined routes
});

const PORT = process.env.PORT;

// Create HTTP server and forward WebSocket upgrades
const server = http.createServer(app);
// server.on("upgrade", socketProxy.upgrade);

server.listen(PORT, () => {
  console.log(`Gateway running on port ${PORT}!!!`);
});
