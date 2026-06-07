import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  getDocs, 
  collection, 
  deleteDoc,
  updateDoc
} from "firebase/firestore";
import fs from "fs";
import path from "path";

// Locate and read the provisioned configuration file
const configPath = path.join(process.cwd(), "firebase-applet-config.json");
let firebaseConfig: any = null;

if (fs.existsSync(configPath)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    console.error("Failed to parse firebase-applet-config.json", error);
  }
} else {
  console.warn("firebase-applet-config.json not found! Falling back to dynamic env keys.");
}

// Fallback / standard credentials
const config = firebaseConfig || {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID,
  firestoreDatabaseId: process.env.FIREBASE_FIRESTORE_DATABASE_ID
};

const app = initializeApp(config);
export const db = getFirestore(app, config.firestoreDatabaseId);

/**
 * Service to store and retrieve channel public/metadata and secret tokens securely in Firestore
 */
export const FirestoreDb = {
  /**
   * Save channel metadata
   */
  async saveChannelMetadata(channelId: string, data: any) {
    const channelRef = doc(db, "channels", channelId);
    await setDoc(channelRef, data, { merge: true });
  },

  /**
   * Save channel secret tokens securely under the secrets subcollection
   */
  async saveChannelSecrets(channelId: string, secrets: { access_token: string; refresh_token: string }) {
    const secretsRef = doc(db, "channels", channelId, "secrets", "tokens");
    await setDoc(secretsRef, secrets, { merge: true });
  },

  /**
   * Retrieve all channels metadata
   */
  async getAllChannels() {
    const channelsRef = collection(db, "channels");
    const snapshot = await getDocs(channelsRef);
    const channels: any[] = [];
    snapshot.forEach((docSnap) => {
      channels.push({ id: docSnap.id, ...docSnap.data() });
    });
    return channels;
  },

  /**
   * Get single channel metadata
   */
  async getChannelMetadata(channelId: string) {
    const channelRef = doc(db, "channels", channelId);
    const snap = await getDoc(channelRef);
    if (!snap.exists()) return null;
    return snap.data();
  },

  /**
   * Get channel secret tokens from the secure secrets subcollection
   */
  async getChannelSecrets(channelId: string) {
    const secretsRef = doc(db, "channels", channelId, "secrets", "tokens");
    const snap = await getDoc(secretsRef);
    if (!snap.exists()) return null;
    return snap.data() as { access_token: string; refresh_token: string };
  },

  /**
   * Update the status of a channel (CONNECTED vs RECONNECT_REQUIRED)
   */
  async updateChannelStatus(channelId: string, status: string) {
    const channelRef = doc(db, "channels", channelId);
    await updateDoc(channelRef, { status, updated_at: new Date().toISOString() });
  },

  /**
   * Completely remove a channel and its secrets
   */
  async deleteChannel(channelId: string) {
    try {
      const secretsRef = doc(db, "channels", channelId, "secrets", "tokens");
      await deleteDoc(secretsRef);
    } catch (e) {
      console.warn("Could not delete secrets (maybe already empty)", e);
    }
    const channelRef = doc(db, "channels", channelId);
    await deleteDoc(channelRef);
  }
};
