import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { formatPhoneNumber } from "@/lib/firebase-phone-auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Phone, UserPlus } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import * as z from "zod";

const phoneRegisterSchema = z.object({
    full_name: z.string().min(1, "Họ tên không được để trống"),
    phone: z.string().min(10, "Số điện thoại không hợp lệ"),
    otp: z.string().optional(),
    referral_code: z.string().optional(),
});

type PhoneRegisterFormData = z.infer<typeof phoneRegisterSchema>;

const normalizeReferralCode = (value?: string | null) => value?.trim().toUpperCase() || "";

interface PhoneRegisterFormProps {
    onSuccess?: () => void;
}

export default function PhoneRegisterForm({ onSuccess }: PhoneRegisterFormProps) {
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const [isSendingOTP, setIsSendingOTP] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [countdown, setCountdown] = useState(0);

    const [searchParams] = useSearchParams();
    const refCode = normalizeReferralCode(searchParams.get("ref"));

    const navigate = useNavigate();
    const { login } = useAuth();
    const { toast } = useToast();

    const form = useForm<PhoneRegisterFormData>({
        resolver: zodResolver(phoneRegisterSchema),
        defaultValues: {
            full_name: "",
            phone: "",
            otp: "",
            referral_code: refCode || "",
        },
    });

    useEffect(() => {
        if (refCode) {
            form.setValue("referral_code", refCode);
        }
    }, [refCode, form]);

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

    const handleSubmit = async (values: PhoneRegisterFormData) => {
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
            const response = await authApi.registerWithPhone({
                phone: formatPhoneNumber(values.phone),
                otp: values.otp,
                full_name: values.full_name,
                referral_code: normalizeReferralCode(values.referral_code) || undefined,
            });

            if (response.success && response.data) {
                login(response.data.token, response.data.user);

                toast({
                    title: t("auth.registerSuccessTitle"),
                    description: t("auth.registerSuccessDesc", { name: response.data.user.full_name }),
                });

                if (onSuccess) {
                    onSuccess();
                } else {
                    setTimeout(() => {
                        navigate("/");
                    }, 500);
                }
            } else {
                toast({
                    title: t("common.error"),
                    description: response.message || t("auth.registerFailed"),
                    variant: "destructive",
                });
            }
        } catch (error: any) {
            toast({
                title: t("common.error"),
                description: error.response?.data?.message || t("auth.registerFailed"),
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
                    name="full_name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("auth.fullNameLabel")}</FormLabel>
                            <FormControl>
                                <Input {...field} placeholder="Nguyễn Văn A" disabled={isLoading} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("auth.phoneLabel")} *</FormLabel>
                            <div className="flex gap-2">
                                <FormControl>
                                    <Input {...field} placeholder="0901234567" disabled={isLoading || otpSent} className="flex-1" />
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
                            </FormItem>
                        )}
                    />
                )}

                <FormField
                    control={form.control}
                    name="referral_code"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("auth.referralLabel")}
                                {refCode && <span className="ml-2 text-xs text-green-600 font-medium">{t("auth.referralApplied")}</span>}
                            </FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    placeholder={t("auth.referralPlaceholder")}
                                    disabled={!!refCode || isLoading}
                                    className={refCode ? "bg-green-50 border-green-200" : ""}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <Button type="submit" className="w-full bg-gradient-primary hover:shadow-nature-lg" size="lg" disabled={isLoading || !otpSent}>
                    {isLoading ? (
                        <div className="flex items-center space-x-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{t("auth.processing")}</span>
                        </div>
                    ) : (
                        <div className="flex items-center space-x-2">
                            <UserPlus className="h-4 w-4" />
                            <span>{t("auth.registerButton")}</span>
                        </div>
                    )}
                </Button>
            </form>
        </Form>
    );
}
