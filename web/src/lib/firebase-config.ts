import { initializeApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getMessaging, Messaging } from "firebase/messaging";

export interface FirebaseConfig {
    apiKey: string;
    authDomain?: string;
    projectId?: string;
    storageBucket?: string;
    messagingSenderId?: string;
    appId: string;
    measurementId?: string;
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let messaging: Messaging | null = null;

export function initializeFirebaseFromEnv() {
    if (app) return { app, auth, messaging };

    const env: any = import.meta.env || {};
    const apiKey = env.VITE_FIREBASE_API_KEY;
    const appId = env.VITE_FIREBASE_APP_ID;

    if (!apiKey || !appId) {
        throw new Error("Missing VITE_FIREBASE_API_KEY or VITE_FIREBASE_APP_ID in environment");
    }

    const config: FirebaseConfig = {
        apiKey,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId,
        measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
    };

    app = initializeApp(config);
    auth = getAuth(app);
    messaging = typeof window !== "undefined" && "serviceWorker" in navigator ? getMessaging(app) : null;

    return { app, auth, messaging };
}

export function getFirebaseAuth(): Auth {
    if (!auth) {
        const { auth: newAuth } = initializeFirebaseFromEnv();
        if (!newAuth) throw new Error("Firebase Auth not initialized");
        return newAuth;
    }
    return auth;
}

export function getFirebaseMessaging(): Messaging | null {
    if (!messaging && app) {
        if (typeof window !== "undefined" && "serviceWorker" in navigator) {
            messaging = getMessaging(app);
        }
    }
    return messaging;
}

export function getFirebaseApp(): FirebaseApp {
    if (!app) {
        const { app: newApp } = initializeFirebaseFromEnv();
        if (!newApp) throw new Error("Firebase App not initialized");
        return newApp;
    }
    return app;
}
