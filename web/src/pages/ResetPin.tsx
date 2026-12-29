import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, AlertCircle, CheckCircle, Eye, EyeOff, ArrowLeft, Home } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { pinApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const ResetPin = () => {
    const pinLength = 4;
    const { t } = useTranslation();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const token = searchParams.get("token");

    const [newPin, setNewPin] = useState("");
    const [confirmPin, setConfirmPin] = useState("");
    const [showNewPin, setShowNewPin] = useState(false);
    const [showConfirmPin, setShowConfirmPin] = useState(false);
    const [error, setError] = useState("");
    const [isSuccess, setIsSuccess] = useState(false);
    const [isValidToken, setIsValidToken] = useState(true);

    useEffect(() => {
        if (!token) {
            setIsValidToken(false);
        }
    }, [token]);

    const resetPinMutation = useMutation({
        mutationFn: ({ token, pin, confirmPin }: { token: string; pin: string; confirmPin: string }) => pinApi.resetPin(token, pin, confirmPin),
        onSuccess: () => {
            setIsSuccess(true);
            setError("");
            toast({
                title: t("common.success"),
                description: t("security.pin.management.resetSuccess"),
            });
        },
        onError: (error: unknown) => {
            const err = error as { response?: { data?: { error?: string } } };
            const errorMessage = err.response?.data?.error || "";

            if (errorMessage.includes("PIN và xác nhận PIN không khớp")) {
                setError(t("security.pin.errors.resetPinMismatch"));
            } else if (errorMessage.includes(`PIN phải là ${pinLength} chữ số`)) {
                setError(t("security.pin.errors.resetPinInvalidLength"));
            } else if (errorMessage.includes("Token không hợp lệ") || errorMessage.includes("đã hết hạn")) {
                setError(t("security.pin.errors.tokenInvalid"));
                setIsValidToken(false);
            } else if (errorMessage.includes("Thiếu thông tin")) {
                setError(t("security.pin.errors.tokenMissing"));
            } else if (errorMessage.includes("User không tồn tại")) {
                setError(t("security.pin.errors.userNotFound"));
                setIsValidToken(false);
            } else {
                setError(errorMessage || t("common.errorMessage"));
            }
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!newPin || !confirmPin) {
            setError(t("security.pin.errors.fillAll"));
            return;
        }

        if (newPin.length !== pinLength) {
            setError(t("security.pin.errors.resetPinInvalidLength"));
            return;
        }

        if (newPin !== confirmPin) {
            setError(t("security.pin.errors.resetPinMismatch"));
            return;
        }

        if (/^(.)\1{5}$/.test(newPin) || newPin === "1234" || newPin === "4321") {
            setError(t("security.pin.errors.resetPinWeak"));
            return;
        }

        if (!token) {
            setError(t("security.pin.errors.tokenMissing"));
            return;
        }

        resetPinMutation.mutate({ token, pin: newPin, confirmPin });
    };

    const handleGoHome = () => {
        navigate("/");
    };

    const handleRequestNewReset = () => {
        navigate("/profile", { state: { activeTab: "security" } });
    };

    if (!isValidToken) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
                            <AlertCircle className="h-6 w-6 text-red-600" />
                        </div>
                        <CardTitle className="text-red-600">{t("security.pin.management.tokenExpired")}</CardTitle>
                        <CardDescription>{t("security.pin.management.tokenExpiredDesc")}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {error && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        <div className="space-y-2">
                            <Button onClick={handleRequestNewReset} className="w-full">
                                {t("security.pin.management.requestNewReset")}
                            </Button>
                            <Button onClick={handleGoHome} variant="outline" className="w-full">
                                <Home className="h-4 w-4 mr-2" />
                                {t("security.pin.management.goToDashboard")}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (isSuccess) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <Card className="w-full max-w-md">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle className="h-6 w-6 text-green-600" />
                        </div>
                        <CardTitle className="text-green-600">{t("security.pin.management.resetSuccess")}</CardTitle>
                        <CardDescription>{t("security.pin.management.resetSuccessDesc")}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleGoHome} className="w-full">
                            <Home className="h-4 w-4 mr-2" />
                            {t("security.pin.management.goToDashboard")}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                    <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                        <Shield className="h-6 w-6 text-blue-600" />
                    </div>
                    <CardTitle>{t("security.pin.management.resetPinTitle")}</CardTitle>
                    <CardDescription>{t("security.pin.management.resetPinDesc")}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="new-pin">{t("security.pin.management.resetNewPinLabel")}</Label>
                            <div className="relative">
                                <Input
                                    id="new-pin"
                                    type={showNewPin ? "text" : "password"}
                                    value={newPin}
                                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                    placeholder="••••"
                                    maxLength={pinLength}
                                    className="text-center text-2xl tracking-widest pr-10"
                                    disabled={resetPinMutation.isPending}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3"
                                    onClick={() => setShowNewPin(!showNewPin)}
                                    disabled={resetPinMutation.isPending}
                                >
                                    {showNewPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="confirm-pin">{t("security.pin.management.resetConfirmPinLabel")}</Label>
                            <div className="relative">
                                <Input
                                    id="confirm-pin"
                                    type={showConfirmPin ? "text" : "password"}
                                    value={confirmPin}
                                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                    placeholder="••••"
                                    maxLength={pinLength}
                                    className="text-center text-2xl tracking-widest pr-10"
                                    disabled={resetPinMutation.isPending}
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3"
                                    onClick={() => setShowConfirmPin(!showConfirmPin)}
                                    disabled={resetPinMutation.isPending}
                                >
                                    {showConfirmPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>

                        {error && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        <div className="bg-blue-50 p-4 rounded-lg">
                            <h4 className="font-medium text-blue-900 mb-2">{t("security.pin.management.notes.title")}</h4>
                            <ul className="text-sm text-blue-800 space-y-1">
                                <li>{t("security.pin.management.notes.digits")}</li>
                                <li>{t("security.pin.management.notes.sequence")}</li>
                                <li>{t("security.pin.management.notes.personal")}</li>
                                <li>{t("security.pin.management.notes.remember")}</li>
                            </ul>
                        </div>

                        <div className="space-y-2">
                            <Button
                                type="submit"
                                className="w-full"
                                disabled={newPin.length !== pinLength || confirmPin.length !== pinLength || resetPinMutation.isPending}
                            >
                                {resetPinMutation.isPending ? t("security.pin.management.resetting") : t("security.pin.management.resetButton")}
                            </Button>

                            <Button type="button" variant="outline" className="w-full" onClick={handleGoHome} disabled={resetPinMutation.isPending}>
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                {t("security.pin.management.goToDashboard")}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};

export default ResetPin;
