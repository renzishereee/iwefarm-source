import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { CartProvider_v1 } from "@/contexts/CartContext_v1";
import { PaymentProvider } from "@/contexts/PaymentContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import "./i18n";
import { initFirebaseMessagingFromEnv, requestPermissionAndGetToken } from "./lib/firebase-messaging";
import FirebaseNotificationListener from "@/components/notifications/FirebaseNotificationListener";
import SetPasswordPrompt from "@/components/auth/SetPasswordPrompt";

import { SettingsProvider } from "./contexts/SettingsContext";
import AppRoutes from "./routes/AppRoutes";
import { composeProviders } from "./utils/composeProviders";
import InspectContext from "./contexts/InspectContext";

if (import.meta.env.VITE_API_URL_ALLOW_INSPECTOR === "true") {
    const checkDevTools = () => {
        const threshold = 160;
        if (window.outerHeight - window.innerHeight > threshold || window.outerWidth - window.innerWidth > threshold) {
            window.location.href = "about:blank";
            throw new Error("DevTools detected");
        }
    };

    checkDevTools();
    setInterval(checkDevTools, 500);
}

initFirebaseMessagingFromEnv();
requestPermissionAndGetToken(import.meta.env.VITE_FIREBASE_VAPID_KEY || "", { registerSW: true, swPath: "/firebase-messaging-sw.js" })
    .then((token) => {
        console.log("FCM registration token:", token);
    })
    .catch((error) => {
        console.error("Error getting FCM token:", error);
    });

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
        },
    },
});
const Providers = composeProviders(HelmetProvider, AuthProvider, PaymentProvider, CartProvider, CartProvider_v1, SettingsProvider, TooltipProvider);

const App = () => (
    <QueryClientProvider client={queryClient}>
        <InspectContext>
            <Providers>
                <Toaster />
                <Sonner />
                <FirebaseNotificationListener />
                <SetPasswordPrompt />
                <AppRoutes />
            </Providers>
        </InspectContext>
    </QueryClientProvider>
);

export default App;
