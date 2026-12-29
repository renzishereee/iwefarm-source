import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { pinApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export const usePinVerification = () => {
    const [isVerificationOpen, setIsVerificationOpen] = useState(false);
    const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
    const { isAuthenticated } = useAuth();

    const { data: pinStatus } = useQuery({
        queryKey: ["pin-status"],
        queryFn: pinApi.getPinStatus,
        enabled: isAuthenticated,
    });

    const requirePin = (action: () => void, forceVerification = false) => {
        if (!forceVerification && (!pinStatus?.data?.has_pin || !pinStatus?.data?.pin_enabled)) {
            action();
            return;
        }

        setPendingAction(() => action);
        setIsVerificationOpen(true);
    };

    const handleVerificationSuccess = () => {
        if (pendingAction) {
            pendingAction();
            setPendingAction(null);
        }
        setIsVerificationOpen(false);
    };

    const handleVerificationCancel = () => {
        setPendingAction(null);
        setIsVerificationOpen(false);
    };

    return {
        isVerificationOpen,
        setIsVerificationOpen,
        requirePin,
        handleVerificationSuccess,
        handleVerificationCancel,
        pinStatus: pinStatus?.data,
        hasPinEnabled: pinStatus?.data?.has_pin && pinStatus?.data?.pin_enabled,
    };
};
