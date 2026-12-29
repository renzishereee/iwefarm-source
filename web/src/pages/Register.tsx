import EmailVerification from "@/components/auth/EmailVerification";
import PhoneRegisterForm from "@/components/auth/PhoneRegisterForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { authApi } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, TreePine, UserPlus, Mail, Phone } from "lucide-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import * as z from "zod";
import { useTranslation } from "react-i18next";

const registerSchema = z
    .object({
        full_name: z.string().min(1, "Họ tên không được để trống"),
        email: z.string().email("Email không hợp lệ"),
        password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
        confirm_password: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
        phone: z.string().optional(),
        referral_code: z.string().optional(),
    })
    .refine((data) => data.password === data.confirm_password, {
        message: "Mật khẩu xác nhận không khớp",
        path: ["confirm_password"],
    });

type RegisterFormData = z.infer<typeof registerSchema>;

const normalizeReferralCode = (value?: string | null) => value?.trim().toUpperCase() || "";

export default function Register() {
    const { t } = useTranslation();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showEmailVerification, setShowEmailVerification] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState("");
    const [activeTab, setActiveTab] = useState("email");

    const [searchParams] = useSearchParams();
    const refCode = normalizeReferralCode(searchParams.get("ref"));

    const navigate = useNavigate();
    const { login } = useAuth();
    const { toast } = useToast();

    const form = useForm({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            full_name: "",
            email: "",
            password: "",
            confirm_password: "",
            phone: "",
            referral_code: refCode || "",
        },
    });

    useEffect(() => {
        if (refCode) {
            form.setValue("referral_code", refCode);
        }
    }, [refCode, form]);

    const handleVerificationSuccess = () => {
        setShowEmailVerification(false);
    };

    const mutationSubmit = useMutationHooks((data) => authApi.register(data), {
        onSuccess: (data) => {
            if (data.success) {
                setRegisteredEmail(form.getValues("email"));
                setShowEmailVerification(true);
            }
        },

        onError: (error) => {
            const message = error.response?.data?.message || "";
            if (message.includes("xác thực email") || message.includes("verify email") || message.includes("email verification")) {
                setRegisteredEmail(form.getValues("email"));
                setShowEmailVerification(true);
            } else {
                setShowEmailVerification(false);
            }
        },
        onSettled: () => {
            setIsLoading(false);
        },

        showToast: true,
    });

    const handleSubmit = (values) => {
        setIsLoading(true);
        mutationSubmit.mutate({
            ...values,
            referral_code: normalizeReferralCode(values.referral_code) || undefined,
        });
    };

    if (showEmailVerification) {
        return (
            <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-4">
                <div className="w-full max-w-md">
                    <div className="text-center mb-8">
                        <Link to="/" className="inline-flex items-center space-x-2">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary shadow-nature-lg">
                                <TreePine className="h-7 w-7 text-primary-foreground" />
                            </div>
                            <span className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">iWE FARM</span>
                        </Link>
                    </div>

                    <EmailVerification email={registeredEmail} onVerificationSuccess={handleVerificationSuccess} />

                    <div className="text-center mt-4">
                        <Button variant="outline" onClick={() => setShowEmailVerification(false)}>
                            {t("auth.backToRegister")}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-subtle flex items-center justify-center p-4">
            <div className="w-full max-w-2xl">
                <Card className="shadow-nature-lg">
                    <CardHeader className="text-center space-y-4">
                        <div className="flex justify-center">
                            <div className="p-3 bg-gradient-primary rounded-full">
                                <TreePine className="h-8 w-8 text-primary-foreground" />
                            </div>
                        </div>
                        <div>
                            <CardTitle className="text-3xl font-bold text-gradient">{t("auth.registerTitle")}</CardTitle>
                            <CardDescription className="text-base mt-2">{t("auth.registerDesc")}</CardDescription>
                        </div>
                    </CardHeader>

                    <CardContent>
                        <Tabs defaultValue="email" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 mb-6">
                                <TabsTrigger value="email" className="flex items-center gap-2">
                                    <Mail className="h-4 w-4" />
                                    <span>{t("auth.registerWithEmail")}</span>
                                </TabsTrigger>
                                <TabsTrigger value="phone" className="flex items-center gap-2">
                                    <Phone className="h-4 w-4" />
                                    <span>{t("auth.registerWithPhone")}</span>
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="email">
                                <Form {...form}>
                                    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
                                        <div className="space-y-4">
                                            <h3 className="text-lg font-semibold text-foreground">{t("auth.basicInfo")}</h3>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormField
                                                    control={form.control}
                                                    name="full_name"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("auth.fullNameLabel")}</FormLabel>
                                                            <FormControl>
                                                                <Input {...field} placeholder="Nguyễn Văn A" />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />

                                                <FormField
                                                    control={form.control}
                                                    name="email"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("auth.emailLabel")} *</FormLabel>
                                                            <FormControl>
                                                                <Input {...field} type="email" placeholder="email@example.com" />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormField
                                                    control={form.control}
                                                    name="password"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("auth.passwordLabel")} *</FormLabel>
                                                            <FormControl>
                                                                <div className="relative">
                                                                    <Input
                                                                        {...field}
                                                                        type={showPassword ? "text" : "password"}
                                                                        placeholder="Tối thiểu 6 ký tự"
                                                                    />
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                                        onClick={() => setShowPassword(!showPassword)}
                                                                    >
                                                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                                    </Button>
                                                                </div>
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
                                                            <FormLabel>{t("auth.confirmPasswordLabel")}</FormLabel>
                                                            <FormControl>
                                                                <div className="relative">
                                                                    <Input
                                                                        {...field}
                                                                        type={showConfirmPassword ? "text" : "password"}
                                                                        placeholder="Nhập lại mật khẩu"
                                                                    />
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                                    >
                                                                        {showConfirmPassword ? (
                                                                            <EyeOff className="h-4 w-4" />
                                                                        ) : (
                                                                            <Eye className="h-4 w-4" />
                                                                        )}
                                                                    </Button>
                                                                </div>
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <h3 className="text-lg font-semibold text-foreground">{t("auth.additionalInfo")}</h3>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <FormField
                                                    control={form.control}
                                                    name="phone"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("auth.phoneLabel")}</FormLabel>
                                                            <FormControl>
                                                                <Input {...field} placeholder="0901234567" />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <FormField
                                                control={form.control}
                                                name="referral_code"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>
                                                            {t("auth.referralLabel")}
                                                            {refCode && (
                                                                <span className="ml-2 text-xs text-green-600 font-medium">
                                                                    {t("auth.referralApplied")}
                                                                </span>
                                                            )}
                                                        </FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                {...field}
                                                                placeholder={t("auth.referralPlaceholder")}
                                                                disabled={!!refCode}
                                                                className={refCode ? "bg-green-50 border-green-200" : ""}
                                                            />
                                                        </FormControl>
                                                        {refCode && (
                                                            <p className="text-xs text-green-600">
                                                                Mã giới thiệu đã được áp dụng tự động từ link chia sẻ
                                                            </p>
                                                        )}
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>

                                        <Button
                                            type="submit"
                                            className="w-full bg-gradient-primary hover:shadow-nature-lg"
                                            size="lg"
                                            disabled={isLoading}
                                        >
                                            {isLoading ? (
                                                <div className="flex items-center space-x-2">
                                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></div>
                                                    <span>{t("auth.processing")}</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center space-x-2">
                                                    <UserPlus className="h-4 w-4" />
                                                    <span>{t("auth.registerButton")}</span>
                                                </div>
                                            )}
                                        </Button>

                                        <div className="text-center">
                                            <p className="text-muted-foreground">
                                                {t("auth.haveAccount")}{" "}
                                                <Link to="/login" className="text-primary hover:underline font-medium">
                                                    {t("auth.loginNow")}
                                                </Link>
                                            </p>
                                        </div>
                                    </form>
                                </Form>
                            </TabsContent>

                            <TabsContent value="phone">
                                <PhoneRegisterForm onSuccess={() => navigate("/")} />

                                <div className="text-center mt-4">
                                    <p className="text-muted-foreground">
                                        {t("auth.haveAccount")}{" "}
                                        <Link to="/login" className="text-primary hover:underline font-medium">
                                            {t("auth.loginNow")}
                                        </Link>
                                    </p>
                                </div>
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
