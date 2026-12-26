import fs from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import { google } from "googleapis";
import { db } from "./firebase";

const SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
];

const CREDENTIALS_PATH =
  process.env.GMAIL_CREDENTIALS_PATH ??
  path.join(__dirname, "credentials.json");

interface CredentialsFile {
  installed?: {
    client_id: string;
    client_secret: string;
    redirect_uris: string[];
  };
  web?: {
    client_id: string;
    client_secret: string;
    redirect_uris: string[];
  };
}

// Load credentials from Google Cloud Secret Manager
// or use credentials.json locally during development.
async function loadCredentials(): Promise<CredentialsFile> {
  const secret = process.env.GMAIL_CREDENTIALS;

  if (secret) {
    return JSON.parse(secret) as CredentialsFile;
  }

  // Local development fallback
  const raw = await fs.readFile(CREDENTIALS_PATH, "utf8");
  return JSON.parse(raw) as CredentialsFile;
}


export async function getOAuthClient() {
  const credentials = await loadCredentials();
  const config = credentials.installed ?? credentials.web;

  if (
    !config ||
    !config.client_id ||
    !config.client_secret ||
    !config.redirect_uris?.length
  ) {
    throw new Error("Invalid credentials.json.");
  }

  return new google.auth.OAuth2(
    config.client_id,
    config.client_secret,
    config.redirect_uris[0]
  );
}

// Create a unique OAuth state associated with a Firebase UID.
export async function getAuthUrl(uid: string): Promise<string> {
  const oauth2Client = await getOAuthClient();
  const state = randomBytes(32).toString("hex");
  await db.collection("gmailOAuthStates").doc(state).set({
    uid,
    createdAt: Date.now(),
  });

  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

// Validate OAuth state and retrieve the associated Firebase UID.
export async function consumeOAuthState(state: string): Promise<string> {
  const stateRef = db.collection("gmailOAuthStates").doc(state);
  const stateDoc = await stateRef.get();

  if (!stateDoc.exists) {
    throw new Error("INVALID_OAUTH_STATE");
  }

  const data = stateDoc.data()!;
  // Delete the state so it cannot be reused.
  await stateRef.delete();
  if (Date.now() - data.createdAt > 10 * 60 * 1000) {
    throw new Error("OAUTH_STATE_EXPIRED");
  }

  return data.uid;
}


// Save Gmail tokens for the specific Firebase user.
async function saveToken(uid: string, tokens: any) {
  const tokenRef = db
    .collection("users")
    .doc(uid)
    .collection("privateIntegrations")
    .doc("gmail");

  const existingDoc = await tokenRef.get();
  const oldTokens = existingDoc.data()?.tokens ?? {};

  await tokenRef.set({
    tokens: {
      ...oldTokens,
      ...tokens,
      refresh_token: tokens.refresh_token ?? oldTokens.refresh_token,
    },
  }, { merge: true });
}

// Load Gmail tokens for the specific Firebase user.
async function loadToken(uid: string) {
  const doc = await db
    .collection("users")
    .doc(uid)
    .collection("privateIntegrations")
    .doc("gmail")
    .get();

  if (!doc.exists) return null;

  return doc.data()?.tokens ?? null;
}

// Exchange Google's authorization code and save tokens.
export async function handleOAuthCallback(code: string, uid: string) {
  const oauth2Client = await getOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  await saveToken(uid, tokens);
  return oauth2Client;
}

// Load the authenticated user's saved Gmail credentials.
async function loadSavedCredentials(uid: string) {
  const oauth2Client = await getOAuthClient();
  const token = await loadToken(uid);
  if (!token) return null;
  oauth2Client.setCredentials(token);
  return oauth2Client;
}

// Create Gmail API service for the authenticated user.
export async function getGmailService(uid: string) {
  const auth = await loadSavedCredentials(uid);

  if (!auth) {
    throw new Error("NOT_AUTHENTICATED");
  }

  try {
    await auth.getAccessToken();
    return google.gmail({
      version: "v1",
      auth,
    });
  } catch {
    throw new Error("TOKEN_EXPIRED");
  }
}