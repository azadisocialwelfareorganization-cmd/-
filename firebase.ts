import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

// Production Firebase Configuration using environment variables
// Note: Fallback to existing keys for local dev; Vercel should use VITE_ prefix.
const firebaseConfig = {
  apiKey: (process.env as any).VITE_FIREBASE_API_KEY || "AIzaSyDPa1IDtwbPvnxBs7MxTuMPLsy1Ebo7CZY",
  authDomain: (process.env as any).VITE_FIREBASE_AUTH_DOMAIN || "azadisamajkollanshongoh-7b3f2.firebaseapp.com",
  projectId: (process.env as any).VITE_FIREBASE_PROJECT_ID || "azadisamajkollanshongoh-7b3f2",
  storageBucket: (process.env as any).VITE_FIREBASE_STORAGE_BUCKET || "azadisamajkollanshongoh-7b3f2.firebasestorage.app",
  messagingSenderId: (process.env as any).VITE_FIREBASE_MESSAGING_SENDER_ID || "130811790922",
  appId: (process.env as any).VITE_FIREBASE_APP_ID || "1:130811790922:web:8f18ccd7469043b212c8b3",
  measurementId: (process.env as any).VITE_FIREBASE_MEASUREMENT_ID || "G-FLRMFT797G"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;