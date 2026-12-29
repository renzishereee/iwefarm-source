import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, AlertCircle, CheckCircle, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { pinApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface ForgotPinDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const ForgotPinDialog = ({ open, onOpenChange }: ForgotPinDialogProps) => {
    const { t } = useTranslation();
    const { toast } = useToast();

    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);

    const forgotPinMutation = useMutation({
        mutationFn: (email: string) => pinApi.forgotPin(email),
        onSuccess: () => {
            setIsSuccess(true);
            setError("");
            toast({
                title: t("common.success"),
                description: t("security.pin.success.resetSent"),
            });
        },
        onError: (error: unknown) => {
            const err = error as { response?: { data?: { error?: string } } };
            const errorMessage = err.response?.data?.error;

            if (errorMessage?.includes("email")) {
                setError(t("security.pin.errors.emailRequired"));
            } else if (errorMessage?.includes("Không tìm thấy user")) {
                setError(t("security.pin.errors.userNotFound"));
            } else if (errorMessage?.includes("bị khóa")) {
                setError(t("security.pin.errors.accountLocked"));
            } else {
                setError(errorMessage || t("common.errorMessage"));
            }
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!email.trim()) {
            setError(t("security.pin.errors.emailRequired"));
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            setError(t("security.pin.errors.emailInvalid"));
            return;
        }

        forgotPinMutation.mutate(email);
    };

    const handleClose = () => {
        setEmail("");
        setError("");
        setIsSuccess(false);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Mail className="h-5 w-5" />
                        {t("security.pin.management.forgotPinTitle")}
                    </DialogTitle>
                    <DialogDescription>
                        {isSuccess ? t("security.pin.management.resetSentDesc") : t("security.pin.management.forgotPinDesc")}
                    </DialogDescription>
                </DialogHeader>

                {isSuccess ? (
                    <div className="space-y-4">
                        <div className="flex items-center justify-center p-6">
                            <div className="text-center">
                                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-green-800 mb-2">{t("security.pin.management.resetSent")}</h3>
                                <p className="text-sm text-muted-foreground">{t("security.pin.management.resetSentDesc")}</p>
                            </div>
                        </div>
                        <Button onClick={handleClose} className="w-full">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            {t("security.pin.management.backToLogin")}
                        </Button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="forgot-email">{t("security.pin.management.emailLabel")}</Label>
                            <Input
                                id="forgot-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="your.email@example.com"
                                className="w-full"
                                autoComplete="email"
                                disabled={forgotPinMutation.isPending}
                            />
                        </div>

                        {error && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        <div className="space-y-2">
                            <Button type="submit" className="w-full" disabled={forgotPinMutation.isPending}>
                                {forgotPinMutation.isPending ? t("security.pin.management.sending") : t("security.pin.management.sendResetLink")}
                            </Button>
                            <Button type="button" variant="outline" className="w-full" onClick={handleClose} disabled={forgotPinMutation.isPending}>
                                {t("common.cancel")}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
};
