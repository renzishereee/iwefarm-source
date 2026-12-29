import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult, PhoneAuthProvider, signInWithCredential } from "firebase/auth";
import { getFirebaseAuth } from "./firebase-config";

let recaptchaVerifier: RecaptchaVerifier | null = null;
let confirmationResult: ConfirmationResult | null = null;

export function initRecaptchaVerifier(
    elementId: string,
    options?: {
        size?: "normal" | "invisible" | "compact";
        callback?: () => void;
        "expired-callback"?: () => void;
    }
) {
    const auth = getFirebaseAuth();

    if (recaptchaVerifier) {
        recaptchaVerifier.clear();
    }

    recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
        size: options?.size || "invisible",
        callback: options?.callback || (() => {}),
        "expired-callback": options?.["expired-callback"] || (() => {}),
    });

    return recaptchaVerifier;
}

export async function sendOTP(phoneNumber: string): Promise<{ success: boolean; message: string }> {
    try {
        const auth = getFirebaseAuth();

        if (!recaptchaVerifier) {
            throw new Error("reCAPTCHA verifier not initialized");
        }

        confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);

        return {
            success: true,
            message: "IWeFarm OTP sent successfully",
        };
    } catch (error: any) {
        console.error("Send OTP error:", error);

        let message = "Failed to send IWeFarm OTP";
        if (error.code === "auth/invalid-phone-number") {
            message = "Invalid phone number format";
        } else if (error.code === "auth/too-many-requests") {
            message = "Too many requests. Please try again later";
        }

        return {
            success: false,
            message,
        };
    }
}

export async function verifyOTP(code: string): Promise<{
    success: boolean;
    message: string;
    idToken?: string;
    phoneNumber?: string;
}> {
    try {
        if (!confirmationResult) {
            throw new Error("No confirmation result. Please send OTP first");
        }

        const userCredential = await confirmationResult.confirm(code);
        const idToken = await userCredential.user.getIdToken();
        const phoneNumber = userCredential.user.phoneNumber || "";

        return {
            success: true,
            message: "OTP verified successfully",
            idToken,
            phoneNumber,
        };
    } catch (error: any) {
        console.error("Verify OTP error:", error);

        let message = "Failed to verify OTP";
        if (error.code === "auth/invalid-verification-code") {
            message = "Invalid OTP code";
        } else if (error.code === "auth/code-expired") {
            message = "OTP code has expired";
        }

        return {
            success: false,
            message,
        };
    }
}

export function clearRecaptcha() {
    if (recaptchaVerifier) {
        recaptchaVerifier.clear();
        recaptchaVerifier = null;
    }
    confirmationResult = null;
}

export function formatPhoneNumber(phone: string, countryCode: string = "+84"): string {
    let cleaned = phone.replace(/\D/g, "");

    if (cleaned.startsWith("0")) {
        cleaned = cleaned.substring(1);
    }

    return `${countryCode}${cleaned}`;
}
