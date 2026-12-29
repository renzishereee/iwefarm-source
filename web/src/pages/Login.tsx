import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { authApi, isTokenExpired } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, TreePine } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useCart } from "@/hooks/useCart";
import MultiAccountCards from "@/components/auth/MultiAccountCards";
import PhoneLoginForm from "@/components/auth/PhoneLoginForm";
import EmailVerification from "@/components/auth/EmailVerification";
import { initFirebaseMessagingFromEnv, requestPermissionAndGetToken } from "@/lib/firebase-messaging";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Phone } from "lucide-react";

const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [showEmailVerification, setShowEmailVerification] = useState(false);
    const [verificationEmail, setVerificationEmail] = useState("");
    const [loginAttempts, setLoginAttempts] = useState(0);
    const [cooldownSeconds, setCooldownSeconds] = useState(0);

    const { login } = useAuth();
    const { refetch } = useCart();
    const navigate = useNavigate();
    const location = useLocation();
    const { toast } = useToast();
    const { t } = useTranslation();

    const fromPathname = location.state?.from?.pathname;
    const fromSearch = location.state?.from?.search || "";
    const from = fromPathname && fromPathname !== "/login" ? `${fromPathname}${fromSearch}` : "/";

    const redirectAfterLogin = () => {
        navigate(from, { replace: true });
    };

    const registerFCMToken = async () => {
        try {
            initFirebaseMessagingFromEnv();

            const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
            if (!vapidKey) {
                console.warn("VAPID key not found in environment");
                return;
            }

            const fcmToken = await requestPermissionAndGetToken(vapidKey, {
                registerSW: true,
                swPath: "/firebase-messaging-sw.js",
            });

            await authApi.registerFCMToken(fcmToken);

            console.log("FCM token registered successfully");
            toast({
                title: "Thông báo",
                description: "Đã kích hoạt nhận thông báo push",
            });
        } catch (error) {
            console.error("Failed to register FCM token:", error);
        }
    };

    const loginMutation = useMutation({
        mutationFn: (data: { email: string; password: string }) => authApi.login(data),
        onSuccess: (response) => {
            if (response.success && response.data) {
                login(response.data.token, response.data.user);
                refetch();
                const savedAccounts = JSON.parse(localStorage.getItem("sam_ngoc_linh_saved_accounts") || "[]");
                const existingAccountIndex = savedAccounts.findIndex((acc: { email: string }) => acc.email === response.data.user.email);

                const accountToSave = {
                    id: existingAccountIndex >= 0 ? savedAccounts[existingAccountIndex].id : Date.now().toString(),
                    name: response.data.user.full_name,
                    email: response.data.user.email,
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

                setRefreshTrigger((prev) => prev + 1);

                toast({
                    title: t("auth.loginSuccessTitle"),
                    description: t("auth.loginWelcome", { name: response.data.user.full_name }),
                });

                registerFCMToken();

                redirectAfterLogin();
            } else {
                setError(response.message || t("auth.loginError"));
            }
        },
        onError: (error) => {
            const errorMessage = t("auth.loginError");
            const err = error as any;
            const message = err.response?.data?.message || errorMessage;

            if (err.response?.data?.to_verify_otp) {
                if (err.response?.data?.data?.email_sent === false) {
                    setError(err.response?.data?.data?.email_message || message);
                    return;
                }

                setVerificationEmail(email);
                toast({
                    title: "Xác thực email",
                    description: "Vui lòng xác thực email để tiếp tục đăng nhập",
                });
                setShowEmailVerification(true);
            } else {
                setError(message);
            }
        },
    });

    useEffect(() => {
        if (cooldownSeconds <= 0) return;
        const timer = setInterval(() => {
            setCooldownSeconds((prev) => {
                if (prev <= 1) {
                    setLoginAttempts(0);
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldownSeconds]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (cooldownSeconds > 0) return;
        if (!email || !password) {
            setError("Vui lòng điền đầy đủ thông tin");
            return;
        }

        setError("");
        loginMutation.mutate({ email, password });
    };

    useEffect(() => {
        if (loginMutation.isError) {
            setLoginAttempts((prev) => {
                const next = prev + 1;
                if (next >= 3) {
                    setCooldownSeconds(30);
                }
                return next;
            });
        }
    }, [loginMutation.isError]);

    const handleAccountLogin = (account) => {
        if (account.token.startsWith("demo_")) {
        } else if (isTokenExpired(account.token)) {
            setEmail(account.email);
            setPassword("");
            setError("Phiên đăng nhập đã hết hạn. Vui lòng nhập mật khẩu để đăng nhập lại.");
            toast({
                title: "Phiên đã hết hạn",
                description: "Vui lòng nhập lại mật khẩu để tiếp tục.",
            });
        } else {
            authApi
                .getProfileWithToken(account.token)
                .then((profile) => {
                    if (!profile?.success || !profile?.data) {
                        throw new Error("invalid session");
                    }
                    const p = profile.data;
                    const savedUser = {
                        id: p.id,
                        full_name: p.full_name,
                        email: p.email,
                        role: (p.role || "user") as "admin" | "provider" | "user" | "staff" | "manager",
                        phone: p.phone || "",
                        gender: (p.gender || "other") as "male" | "female" | "other",
                        dob: p.dob || "",
                        address: p.address || "",
                        avatar_url: p.avatar_url || account.avatar,
                        referral_code: p.referral_code || "",
                        rank_id: p.rank_id,
                        created_at: p.created_at,
                        updated_at: p.updated_at,
                        permissions: p.permissions || null,
                        effectivePermissions: p.effectivePermissions || {},
                    };

                    login(account.token, savedUser);
                    refetch();

                    toast({
                        title: t("auth.loginSuccessTitle"),
                        description: t("auth.loginWelcome", { name: savedUser.full_name }),
                    });

                    registerFCMToken();

                    redirectAfterLogin();
                })
                .catch(() => {
                    setEmail(account.email);
                    setPassword("");
                    setError("Phiên đăng nhập đã hết hạn. Vui lòng nhập mật khẩu để đăng nhập lại.");
                    toast({
                        title: "Phiên đã hết hạn",
                        description: "Vui lòng nhập lại mật khẩu để tiếp tục.",
                    });
                });
        }
    };

    const handleCreateFromMultiAccount = (accountData: { email: string; password: string }) => {
        setEmail(accountData.email);
        setPassword(accountData.password);

        loginMutation.mutate({
            email: accountData.email,
            password: accountData.password,
        });
    };

    const handleVerificationSuccess = () => {
        setShowEmailVerification(false);
        setVerificationEmail("");
        setEmail("");
        setPassword("");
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

                    <EmailVerification email={verificationEmail} onVerificationSuccess={handleVerificationSuccess} />

                    <div className="text-center mt-4">
                        <Button variant="outline" onClick={() => setShowEmailVerification(false)}>
                            {t("common.back")}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[70vh] bg-gray-100 flex items-center justify-center p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <div className="text-center mb-8">
                    <Link to="/" className="inline-flex items-center space-x-2 pb-10">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary shadow-nature-lg">
                            <TreePine className="h-7 w-7 text-primary-foreground" />
                        </div>
                        <span className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">iWE FARM</span>
                    </Link>
                    <div className="bg-white rounded-lg p-6 shadow-sm">
                        <MultiAccountCards
                            onLogin={handleAccountLogin}
                            onCreateAccount={handleCreateFromMultiAccount}
                            refreshTrigger={refreshTrigger}
                        />
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm">
                    <div className="p-6">
                        <Tabs defaultValue="email" className="w-full">
                            <TabsList className="grid w-full grid-cols-2 mb-6">
                                <TabsTrigger value="email" className="flex items-center gap-2">
                                    <Mail className="h-4 w-4" />
                                    <span>{t("auth.loginWithEmail")}</span>
                                </TabsTrigger>
                                <TabsTrigger value="phone" className="flex items-center gap-2">
                                    <Phone className="h-4 w-4" />
                                    <span>{t("auth.loginWithPhone")}</span>
                                </TabsTrigger>
                            </TabsList>

                            <TabsContent value="email">
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {error && (
                                        <Alert variant="destructive">
                                            <AlertDescription>{error}</AlertDescription>
                                        </Alert>
                                    )}

                                    <div className="space-y-2">
                                        <Input
                                            type="email"
                                            placeholder={t("auth.emailPlaceholder")}
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="h-12 text-base border-gray-300"
                                            required
                                            disabled={loginMutation.isPending || cooldownSeconds > 0}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Input
                                            type="password"
                                            placeholder={t("auth.passwordPlaceholder")}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="h-12 text-base border-gray-300"
                                            required
                                            disabled={loginMutation.isPending || cooldownSeconds > 0}
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-base font-medium rounded-md"
                                        disabled={loginMutation.isPending || cooldownSeconds > 0}
                                    >
                                        {loginMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        {cooldownSeconds > 0
                                            ? `Vui lòng đợi ${cooldownSeconds}s`
                                            : loginMutation.isPending
                                                ? t("auth.processing")
                                                : t("auth.loginTitle")}
                                    </Button>

                                    <div className="text-center">
                                        <Link to="/forgot-password" className="text-sm text-blue-600 hover:underline">
                                            {t("auth.forgotPassword")}
                                        </Link>
                                    </div>
                                </form>
                            </TabsContent>

                            <TabsContent value="phone">
                                <PhoneLoginForm
                                    onSuccess={(token, user) => {
                                        setRefreshTrigger((prev) => prev + 1);

                                        registerFCMToken();

                                        redirectAfterLogin();
                                    }}
                                />
                            </TabsContent>
                        </Tabs>

                        <div className="mt-6 pt-6 border-t border-gray-200">
                            <div className="text-center">
                                <Link
                                    to="/register"
                                    className="inline-block bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-md font-medium text-base transition-colors"
                                >
                                    {t("multiAccount.createNewAccount")}
                                </Link>
                            </div>
                        </div>

                    </div>

                </div>
            </div>
        </div>
    );
};

export default Login;
