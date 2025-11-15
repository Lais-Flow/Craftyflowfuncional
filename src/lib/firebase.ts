
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

// Defensive check for missing variables
const isConfigured = Object.values(firebaseConfig).every(Boolean);

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Emulators only run in the browser and when explicitly enabled
if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_USE_EMULATORS === "true") {
  console.log("Development mode: Connecting to Firebase Emulators");
  
  // Check if emulators are already connected to prevent errors on hot-reloads
  // @ts-ignore
  if (!auth.emulatorConfig) {
    try {
      connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
      console.log("Auth emulator connected to port 9099.");
    } catch (e) {
      console.warn("Could not connect to Auth emulator.", e);
    }
  }

  // @ts-ignore
  if (!db.INTERNAL.isInitialized) {
     try {
      connectFirestoreEmulator(db, "localhost", 8080); // Default Firestore Emulator port
      console.log("Firestore emulator connected to port 8080.");
    } catch (e) {
      console.warn("Could not connect to Firestore emulator.", e);
    }
  }

  // @ts-ignore
  if (!storage.emulatorConfig) {
    try {
      connectStorageEmulator(storage, "localhost", 9199);
      console.log("Storage emulator connected to port 9199.");
    } catch (e) {
      console.warn("Could not connect to Storage emulator.", e);
    }
  }
}

export { app, auth, db, storage, isConfigured };
