import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail, KeyRound } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as z from "zod";

const forgotPasswordSchema = z
    .object({
        email: z.string().email("Email không hợp lệ"),
        otp: z.string().optional(),
        new_password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự").optional(),
        confirm_password: z.string().optional(),
    })
    .refine((data) => !data.new_password || data.new_password === data.confirm_password, {
        message: "Mật khẩu không khớp",
        path: ["confirm_password"],
    });

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordForm() {
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const [isSendingOTP, setIsSendingOTP] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [countdown, setCountdown] = useState(0);

    const navigate = useNavigate();
    const { toast } = useToast();

    const form = useForm<ForgotPasswordFormData>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: {
            email: "",
            otp: "",
            new_password: "",
            confirm_password: "",
        },
    });

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleSendOTP = async () => {
        const email = form.getValues("email");
        if (!email) {
            toast({
                title: t("common.error"),
                description: t("forgotPassword.emailRequired"),
                variant: "destructive",
            });
            return;
        }

        setIsSendingOTP(true);
        try {
            const response = await authApi.sendPasswordResetOTP(email);

            if (response.success) {
                setOtpSent(true);
                setCountdown(60);
                toast({
                    title: t("common.success"),
                    description: t("forgotPassword.otpSentSuccess"),
                });
            } else {
                toast({
                    title: t("common.error"),
                    description: response.message || t("forgotPassword.otpSendFailed"),
                    variant: "destructive",
                });
            }
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || t("forgotPassword.otpSendFailed"),
                variant: "destructive",
            });
        } finally {
            setIsSendingOTP(false);
        }
    };

    const handleResendOTP = async () => {
        const email = form.getValues("email");
        setIsSendingOTP(true);
        try {
            const response = await authApi.sendPasswordResetOTP(email);

            if (response.success) {
                setCountdown(60);
                toast({
                    title: t("common.success"),
                    description: t("forgotPassword.otpResentSuccess"),
                });
            } else {
                toast({
                    title: t("common.error"),
                    description: response.message || t("forgotPassword.otpSendFailed"),
                    variant: "destructive",
                });
            }
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || t("forgotPassword.otpSendFailed"),
                variant: "destructive",
            });
        } finally {
            setIsSendingOTP(false);
        }
    };

    const handleSubmit = async (values: ForgotPasswordFormData) => {
        if (!otpSent) {
            toast({
                title: t("common.error"),
                description: t("forgotPassword.sendOtpFirst"),
                variant: "destructive",
            });
            return;
        }

        if (!values.otp || !values.new_password || !values.confirm_password) {
            toast({
                title: t("common.error"),
                description: t("forgotPassword.fillAllFields"),
                variant: "destructive",
            });
            return;
        }

        setIsLoading(true);
        try {
            const response = await authApi.verifyPasswordResetOTP({
                email: values.email,
                otp: values.otp,
                new_password: values.new_password!,
                confirm_password: values.confirm_password!,
            });

            if (response.success) {
                toast({
                    title: t("common.success"),
                    description: t("forgotPassword.resetSuccessDesc"),
                });

                setTimeout(() => {
                    navigate("/login");
                }, 1500);
            } else {
                toast({
                    title: t("common.error"),
                    description: response.message || t("forgotPassword.resetFailed"),
                    variant: "destructive",
                });
            }
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || t("forgotPassword.resetFailed"),
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("forgotPassword.emailLabel")} *</FormLabel>
                            <div className="flex gap-2">
                                <FormControl>
                                    <Input
                                        {...field}
                                        type="email"
                                        placeholder={t("auth.emailPlaceholder")}
                                        disabled={isLoading || otpSent}
                                        className="flex-1"
                                    />
                                </FormControl>
                                <Button type="button" onClick={handleSendOTP} disabled={isSendingOTP || countdown > 0 || otpSent} variant="outline">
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
                            </div>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {otpSent && (
                    <>
                        <FormField
                            control={form.control}
                            name="otp"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("auth.otpLabel")} *</FormLabel>
                                    <FormControl>
                                        <Input {...field} placeholder={t("auth.otpPlaceholder")} maxLength={6} disabled={isLoading} />
                                    </FormControl>
                                    <FormMessage />
                                    {countdown === 0 && (
                                        <Button
                                            type="button"
                                            variant="link"
                                            onClick={handleResendOTP}
                                            disabled={isSendingOTP}
                                            className="px-0 text-sm"
                                        >
                                            {t("forgotPassword.resendOtp")}
                                        </Button>
                                    )}
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="new_password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("forgotPassword.newPasswordLabel")} *</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            type="password"
                                            placeholder={t("forgotPassword.newPasswordPlaceholder")}
                                            disabled={isLoading}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="confirm_password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("forgotPassword.confirmPasswordLabel")} *</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            type="password"
                                            placeholder={t("forgotPassword.confirmPasswordPlaceholder")}
                                            disabled={isLoading}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </>
                )}

                <Button type="submit" className="w-full bg-gradient-primary hover:shadow-nature-lg" size="lg" disabled={isLoading || !otpSent}>
                    {isLoading ? (
                        <div className="flex items-center space-x-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{t("auth.processing")}</span>
                        </div>
                    ) : (
                        <div className="flex items-center space-x-2">
                            <KeyRound className="h-4 w-4" />
                            <span>{t("forgotPassword.resetButton")}</span>
                        </div>
                    )}
                </Button>

                <div className="text-center text-sm">
                    <span className="text-muted-foreground">{t("forgotPassword.rememberPassword")} </span>
                    <Button type="button" variant="link" className="px-0 text-sm font-medium" onClick={() => navigate("/login")}>
                        {t("forgotPassword.backToLogin")}
                    </Button>
                </div>
            </form>
        </Form>
    );
}
