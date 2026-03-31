// import fs from "fs";
// import path from "path";
// import { Auth } from "@vonage/auth";
// import { MediaMode } from "@vonage/video";
// import { Vonage } from "@vonage/server-sdk";
// import { get } from "../../config/Config.js";

// const apiKey = get(process.env.NODE_ENV).VONAGE_API_KEY;
// const appId = get(process.env.NODE_ENV).VONAGE_APP_ID;

// if (!apiKey || !appId) {
//   throw new Error("VONAGE_API_KEY and VONAGE_APP_ID must be set");
// }

// // Try multiple paths to find the private key
// const possiblePaths = [
//   path.resolve("config/private.key"),
//   path.resolve("private.key"),
//   path.resolve(process.cwd(), "config/private.key"),
//   path.resolve(process.cwd(), "private.key"),
// ];

// let privateKey;
// for (const keyPath of possiblePaths) {
//   if (fs.existsSync(keyPath)) {
//     privateKey = fs.readFileSync(keyPath, "utf8");
//     break;
//   }
// }


// if (!privateKey) {
//   throw new Error("Private key file not found in any known location.");
// }

// const credentials = new Auth({ applicationId: appId, privateKey });
// const vonage = new Vonage(credentials);

export async function createVideoSession(archiveMode = "manual") {
  // try {
  //   const session = await vonage.video.createSession({
  //     mediaMode: MediaMode.ROUTED,
  //     archiveMode,
  //   });
  //   return { apiKey, applicationId:appId, sessionId: session.sessionId, success: true };
  // } catch (err) {
  //   throw new Error(`Vonage session creation failed: ${err.message}`);
  // }
}

export function generateUserToken(sessionId, userId="Guest") {
  // if (!sessionId) {
  //   throw new Error("Session ID is required");
  // }
  // const options = {
  //   role: "publisher",
  //   expireTime: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
  //   data: userId,
  //   initialLayoutClassList: ["focus"],
  // };
  // try {
  //   const token = vonage.video.generateClientToken(sessionId, options);
  //   return { apiKey, applicationId:appId, sessionId, token, success: true };
  // } catch (err) {
  //   throw new Error(`Token generation failed: ${err.message}`);
  // }
}
