import http from "http";
import cors from "cors"; 
import { Server } from "socket.io";
import { get } from "./config/Config.js";
import app from "./app.js";
import { generateUserToken } from "./src/utils/videoCalling.js";

const env = process.env.NODE_ENV;
const config = get(env);

const port = config.PORT;
const server = http.createServer(app);

// Socket.IO Setup
app.use(cors({
  origin: process.env.CLIENT_BASE_PATH,
  credentials: true
}));

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_BASE_PATH,
    credentials: true
  }
});

const connectedUsers = {}; // userId -> socketId

io.on("connection", (socket) => {
  // console.log("User connected:", socket.id);

  // Register user
  socket.on("register", (userId) => {
    connectedUsers[userId] = socket.id;
    socket.emit("registered", { userId, socketId: socket.id });
    // console.log(`Registered: ${userId}`);
  });

  // Provider initiates call
  socket.on("call-user", ({ providerId, patientId, sessionData }) => {
    // console.log(`call-userproviderId: ${providerId}, "patientId": ${patientId}, "sessionData": ${sessionData}`);
    const patientSocketId = connectedUsers[patientId];
    
    if (patientSocketId) {
      io.to(patientSocketId).emit("incoming-call", {
        providerId,
        sessionData
      });
    } else {
      console.log("Patient not connected");
    }
  });


  // Patient accepts call
  socket.on("accept-call", ({ patientId, providerId, sessionId }) => {
    const providerSocket = connectedUsers[providerId];
    if (providerSocket) {
      const tokenData = generateUserToken(sessionId);
      io.to(providerSocket).emit("call-accepted", {
        by: patientId,
        sessionData: {
        applicationId: tokenData.applicationId,
        sessionId,
        token: tokenData.token
      }
      });
    }
  });

  // Decline call
  socket.on("decline-call", ({ patientId, providerId }) => {
    const providerSocket = connectedUsers[providerId];
    if (providerSocket)
      io.to(providerSocket).emit("call-declined", { by: patientId });
  });

  // Cancel call
  socket.on("cancel-call", ({ providerId, patientId }) => {
    const patientSocket = connectedUsers[patientId];
    if (patientSocket)
      io.to(patientSocket).emit("call-cancelled", { by: providerId });
  });

// End call from provider
socket.on("end-call", ({ providerId, patientId }) => {
  const patientSocket = connectedUsers[patientId];
  if (patientSocket) {
    io.to(patientSocket).emit("end-call", { by: providerId });
  }
});

  // Disconnect
  socket.on('disconnect', () => {
    for (const [userId, socketId] of Object.entries(connectedUsers)) {
      if (socketId === socket.id) {
        delete connectedUsers[userId];
        console.log(`User ${userId} disconnected`);
        break;
      }
    }
  });
});

server.listen(port, () => {
  console.log(`Video-Calling Server is running--ENV:${env}--Port:${port}`);
});
