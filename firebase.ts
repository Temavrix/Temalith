import dotenv from "dotenv";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
//import fire from "./firebase-service-account.json";

dotenv.config({ path: "config.env" });
const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;

//const serviceAccountJson = fire;

if (!serviceAccountJson) {
  throw new Error("FIREBASE_SERVICE_ACCOUNT environment variable is missing");
}

//const serviceAccount = serviceAccountJson as {
//  project_id: string;
//  client_email: string;
//  private_key: string;
//};

const serviceAccount = JSON.parse(serviceAccountJson) as {
  project_id: string;
  client_email: string;
  private_key: string;
};

const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key.replace(/\\n/g, "\n"),
        }),
      });

export const db = getFirestore(app);