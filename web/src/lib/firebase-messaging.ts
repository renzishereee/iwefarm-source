import { getToken, onMessage, Messaging } from "firebase/messaging";
import { getFirebaseMessaging, initializeFirebaseFromEnv } from "./firebase-config";

export function initFirebaseMessagingFromEnv() {
    return initializeFirebaseFromEnv();
}

export async function requestPermissionAndGetToken(vapidKey: string, options?: { registerSW?: boolean; swPath?: string }): Promise<string> {
    const messaging = getFirebaseMessaging();
    if (!messaging) throw new Error("Firebase Messaging is not initialized. Call initFirebaseMessaging first.");

    if (options?.registerSW) {
        try {
            await registerServiceWorker(options.swPath);
        } catch (e) {
            console.warn("Service worker registration failed", e);
        }
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") throw new Error("Notification permission not granted");

    const currentToken = await getToken(messaging, { vapidKey });
    if (!currentToken) throw new Error("Failed to get registration token");
    return currentToken;
}

export function onMessageListener(cb: (payload: any) => void) {
    const messaging = getFirebaseMessaging();
    if (!messaging) throw new Error("Firebase Messaging is not initialized. Call initFirebaseMessaging first.");
    return onMessage(messaging, (payload) => {
        cb(payload);
    });
}

export async function registerServiceWorker(swPath = "/firebase-messaging-sw.js") {
    if ("serviceWorker" in navigator) {
        try {
            const reg = await navigator.serviceWorker.register(swPath);
            return reg;
        } catch (e) {
            console.warn("Service worker registration failed", e);
            throw e;
        }
    }
    throw new Error("Service workers are not supported in this browser");
}
