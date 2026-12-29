import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { pinApi } from "@/lib/api";
import { useMutation } from "@tanstack/react-query";

interface PinVerificationProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
    title?: string;
    description?: string;
}

export const PinVerification = ({ isOpen, onOpenChange, onSuccess, title, description }: PinVerificationProps) => {
    const { t } = useTranslation();
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const pinLength = 4;

    const verifyPinMutation = useMutation({
        mutationFn: pinApi.verifyPin,
        onSuccess: () => {
            setPin("");
            setError("");
            onSuccess();
            onOpenChange(false);
        },
        onError: (error: unknown) => {
            const err = error as { response?: { data?: { error?: string } } };
            setError(err.response?.data?.error || t("security.pin.errors.incorrect"));
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!pin || pin.length !== pinLength) {
            setError(t("security.pin.errors.invalidLength"));
            return;
        }
        verifyPinMutation.mutate(pin);
    };

    const handlePinChange = (value: string) => {
        const numericValue = value.replace(/\D/g, "").slice(0, pinLength);
        setPin(numericValue);
        if (error) setError("");
        if (numericValue.length === pinLength) {
            verifyPinMutation.mutate(numericValue);
        }
    };

    const handleClose = () => {
        setPin("");
        setError("");
        onOpenChange(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5" />
                        {title || t("security.pin.verifyTitle")}
                    </DialogTitle>
                    <DialogDescription>{description || t("security.pin.verifyDescription")}</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-2">{t("security.pin.enterPin")}</label>
                        <Input
                            type="password"
                            value={pin}
                            onChange={(e) => handlePinChange(e.target.value)}
                            placeholder="••••"
                            maxLength={pinLength}
                            className="text-center text-2xl tracking-widest"
                            autoFocus
                        />
                    </div>

                    {error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <div className="flex gap-2">
                        <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>
                            {t("common.cancel")}
                        </Button>
                        <Button type="submit" className="flex-1" disabled={pin.length !== pinLength || verifyPinMutation.isPending}>
                            {verifyPinMutation.isPending ? t("common.verifying") : t("common.verify")}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};
