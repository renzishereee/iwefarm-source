import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { formatPhoneNumber } from "@/lib/firebase-phone-auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import * as z from "zod";

const phoneLoginSchema = z.object({
    phone: z.string().min(10, "Số điện thoại không hợp lệ"),
    otp: z.string().optional(),
    password: z.string().optional(),
});

type PhoneLoginFormData = z.infer<typeof phoneLoginSchema>;

interface PhoneLoginFormProps {
    onSuccess?: (token: string, user: any) => void;
}

export default function PhoneLoginForm({ onSuccess }: PhoneLoginFormProps) {
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const [isSendingOTP, setIsSendingOTP] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [mode, setMode] = useState<"password" | "otp">("password");

    const { login } = useAuth();
    const { toast } = useToast();

    const form = useForm<PhoneLoginFormData>({
        resolver: zodResolver(phoneLoginSchema),
        defaultValues: {
            phone: "",
            otp: "",
        },
    });

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleSendOTP = async () => {
        const phone = form.getValues("phone");
        if (!phone || phone.length < 10) {
            toast({
                title: t("common.error"),
                description: t("auth.phoneInvalid"),
                variant: "destructive",
            });
            return;
        }

        setIsSendingOTP(true);
        try {
            const formattedPhone = formatPhoneNumber(phone);
            const result = await authApi.sendLoginOtp(formattedPhone);

            if (result.success) {
                setOtpSent(true);
                setCountdown(60);
                toast({
                    title: t("common.success"),
                    description: result.message || t("auth.otpSentSuccess"),
                });
            } else {
                toast({
                    title: t("common.error"),
                    description: result.message || t("auth.otpSendFailed"),
                    variant: "destructive",
                });
            }
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || error.message || t("auth.otpSendFailed"),
                variant: "destructive",
            });
        } finally {
            setIsSendingOTP(false);
        }
    };

    const handleLoginResponse = (response: any, phone: string): boolean => {
        if (response.success && response.data) {
            login(response.data.token, response.data.user);

            const savedAccounts = JSON.parse(localStorage.getItem("sam_ngoc_linh_saved_accounts") || "[]");
            const existingAccountIndex = savedAccounts.findIndex((acc: { phone?: string }) => acc.phone === phone);

            const accountToSave = {
                id: existingAccountIndex >= 0 ? savedAccounts[existingAccountIndex].id : Date.now().toString(),
                name: response.data.user.full_name,
                email: response.data.user.email || "",
                phone,
                token: response.data.token,
                avatar:
                    response.data.user.avatar_url ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(response.data.user.full_name)}&background=random`,
                role: response.data.user.role,
                createdAt: new Date().toISOString(),
            };

            if (existingAccountIndex >= 0) {
                savedAccounts[existingAccountIndex] = accountToSave;
            } else {
                savedAccounts.unshift(accountToSave);
            }

            if (savedAccounts.length > 10) {
                savedAccounts.splice(10);
            }

            localStorage.setItem("sam_ngoc_linh_saved_accounts", JSON.stringify(savedAccounts));

            toast({
                title: t("auth.loginSuccessTitle"),
                description: t("auth.loginWelcome", { name: response.data.user.full_name }),
            });

            if (onSuccess) {
                onSuccess(response.data.token, response.data.user);
            }
            return true;
        }

        toast({
            title: t("common.error"),
            description: response.message || t("auth.loginFailed"),
            variant: "destructive",
        });
        return false;
    };

    const handlePasswordLogin = async (values: PhoneLoginFormData) => {
        if (!values.password) {
            toast({
                title: t("common.error"),
                description: t("auth.passwordRequired", "Vui lòng nhập mật khẩu"),
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        try {
            const response = await authApi.loginWithPhonePassword({
                phone: formatPhoneNumber(values.phone),
                password: values.password,
            });
            handleLoginResponse(response, values.phone);
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || t("auth.loginFailed"),
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (values: PhoneLoginFormData) => {
        if (mode === "password") {
            return handlePasswordLogin(values);
        }

        if (!otpSent) {
            toast({
                title: t("common.error"),
                description: t("auth.sendOtpFirst"),
                variant: "destructive",
            });
            return;
        }

        if (!values.otp) {
            toast({
                title: t("common.error"),
                description: t("auth.otpRequired"),
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        try {
            const response = await authApi.loginWithPhone({
                phone: formatPhoneNumber(values.phone),
                otp: values.otp,
            });

            handleLoginResponse(response, values.phone);
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || t("auth.loginFailed"),
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">

                <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-md">
                    <button
                        type="button"
                        onClick={() => setMode("password")}
                        className={`h-10 rounded-md text-sm font-medium transition-colors ${
                            mode === "password" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500"
                        }`}
                    >
                        {t("auth.loginWithPassword", "Mật khẩu")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode("otp")}
                        className={`h-10 rounded-md text-sm font-medium transition-colors ${
                            mode === "otp" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500"
                        }`}
                    >
                        {t("auth.loginWithOtp", "OTP")}
                    </button>
                </div>

                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("auth.phoneLabel")}</FormLabel>
                            <div className="flex gap-2">
                                <FormControl>
                                    <Input
                                        {...field}
                                        placeholder="0901234567"
                                        disabled={isLoading || (mode === "otp" && otpSent)}
                                        className="flex-1 h-12 text-base border-gray-300"
                                    />
                                </FormControl>
                                {mode === "otp" && (
                                    <Button
                                        type="button"
                                        onClick={handleSendOTP}
                                        disabled={isSendingOTP || countdown > 0 || otpSent}
                                        variant="outline"
                                        className="h-12"
                                    >
                                        {isSendingOTP ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : countdown > 0 ? (
                                            `${countdown}s`
                                        ) : otpSent ? (
                                            t("auth.otpSent")
                                        ) : (
                                            t("auth.sendOtp")
                                        )}
                                    </Button>
                                )}
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {mode === "password" && (
                    <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("auth.passwordLabel", "Mật khẩu")}</FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        type="password"
                                        placeholder={t("auth.passwordPlaceholder", "Nhập mật khẩu")}
                                        disabled={isLoading}
                                        className="h-12 text-base border-gray-300"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                {mode === "otp" && otpSent && (
                    <FormField
                        control={form.control}
                        name="otp"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("auth.otpLabel")}</FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        placeholder={t("auth.otpPlaceholder")}
                                        maxLength={6}
                                        disabled={isLoading}
                                        className="h-12 text-base border-gray-300"
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                <Button
                    type="submit"
                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-base font-medium rounded-md"
                    disabled={isLoading || (mode === "otp" && !otpSent)}
                >
                    {isLoading ? (
                        <div className="flex items-center space-x-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{t("auth.processing")}</span>
                        </div>
                    ) : (
                        <span>{t("auth.loginTitle")}</span>
                    )}
                </Button>
            </form>
        </Form>
    );
}
