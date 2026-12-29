import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { rankName, salesNoteLabel } from "@/lib/productName";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PinManagementSection } from "@/components/security/PinManagementSection";
import { AddressManagement } from "@/components/profile/AddressManagement";
import { SignatureSection } from "@/components/profile/SignatureSection";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { authApi, usersApi } from "@/lib/api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Copy, CreditCard, Crown, Edit, ExternalLink, Gift, QrCode, Save, Share2, User, Users } from "lucide-react";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

const TAB_MAP: Record<string, string> = {
    profile: "profile",
    address: "address",
    pin: "pin",
    wallet: "wallet",
    activity: "activity",
    referral: "activity",
};
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import * as z from "zod";
import { formatPrice } from "@/utils/utils";

export default function Profile() {
    const { t } = useTranslation();
    const { user, login } = useAuth();
    const [isEditing, setIsEditing] = useState(false);
    const [isQrModalOpen, setIsQrModalOpen] = useState(false);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const { toast } = useToast();

    const { data: profileData } = useQuery({
        queryFn: () => authApi.getProfile(),
        queryKey: ["user"],
        enabled: !!user,
    });

    const { data: QRData } = useQuery({
        queryFn: () => usersApi.getReferralQRCode(),
        queryKey: ["qr"],
    });

    const { data: invitedFriendsData } = useQuery({
        queryFn: () => usersApi.getInvitedFriends(),
        queryKey: ["invited-friends"],
    });

    const profile = profileData?.data;
    const hasPassword: boolean = profile?.has_password ?? true;
    const queryClient = useQueryClient();
    const qrData = QRData?.data;
    const invitedFriends: Array<{ level: number; name: string; phone: string; joined_at?: string }> =
        invitedFriendsData?.data?.friends || [];
    const invitedByLevel = invitedFriendsData?.data?.statistics?.by_level || {};

    const referralMessage = qrData?.message;

    const profileSchema = z.object({
        full_name: z.string().min(1, t("profile.validation.fullNameRequired")),
        email: z.string().email(t("profile.validation.emailRequired")).optional().or(z.literal("")),
        phone: z.string().optional(),
        gender: z.enum(["male", "female", "other"]).optional(),
        dob: z.string().optional(),
        bio: z.string().optional(),
    });

    type ProfileFormData = z.infer<typeof profileSchema>;

    const passwordSchema = z
        .object({
            current_password: z.string().optional(),
            new_password: z.string().min(6, t("profile.validation.newPassword")),
            confirm_password: z.string().min(1, t("profile.validation.confirmPassword")),
        })
        .refine((data) => data.new_password === data.confirm_password, {
            message: t("profile.validation.passwordsMismatch"),
            path: ["confirm_password"],
        })
        .refine((data) => !hasPassword || (!!data.current_password && data.current_password.length >= 1), {
            message: t("profile.validation.currentPassword"),
            path: ["current_password"],
        });

    type PasswordFormData = z.infer<typeof passwordSchema>;

    const profileForm = useForm<ProfileFormData>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            full_name: user?.full_name || "",
            email: user?.email || "",
            phone: user?.phone || "",
            gender: user?.gender || "male",
            dob: user?.dob || "",
            bio: user?.bio || "",
        },
    });

    const [searchParams, setSearchParams] = useSearchParams();
    const paramTab = searchParams.get("tabs");

    const initialTab = paramTab && TAB_MAP[paramTab] ? TAB_MAP[paramTab] : "profile";
    const [activeTab, setActiveTab] = useState<string>(initialTab);

    useEffect(() => {
        const p = searchParams.get("tabs");
        if (p) {
            const mapped = TAB_MAP[p] || "profile";
            setActiveTab(mapped);
        }
    }, [searchParams]);

    const passwordForm = useForm<PasswordFormData>({
        resolver: zodResolver(passwordSchema),
        defaultValues: {
            current_password: "",
            new_password: "",
            confirm_password: "",
        },
    });

    useEffect(() => {
        if (profile) {
            profileForm.reset({
                full_name: profile.full_name || "",
                email: profile.email || "",
                phone: profile.phone || "",
                gender: profile.gender || "male",
                dob: profile.dob || "",
                bio: profile.bio || "",
            });
        }
    }, [profile, profileForm]);

    const copyReferralLink = async () => {
        if (qrData?.referral_link) {
            try {
                await navigator.clipboard.writeText(qrData?.referral_link);
                toast({
                    title: t("profile.referral.copySuccessTitle"),
                    description: t("profile.referral.copySuccessDesc"),
                });
            } catch (err) {
                toast({
                    title: t("common.error"),
                    description: t("profile.referral.copyErrorDesc"),
                    variant: "destructive",
                });
            }
        }
    };

    const copyReferralCode = async () => {
        if (qrData?.referral_code) {
            try {
                await navigator.clipboard.writeText(qrData?.referral_code);
                toast({
                    title: t("profile.referral.copySuccessTitle"),
                    description: t("profile.referral.copyCodeSuccessDesc"),
                });
            } catch (err) {
                toast({
                    title: t("common.error"),
                    description: t("profile.referral.copyErrorDesc"),
                    variant: "destructive",
                });
            }
        }
    };

    const updateProfileMutation = useMutationHooks(
        (profileData) => {
            const formData = new FormData();
            Object.entries(profileData).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    formData.append(key, value as string);
                }
            });
            if (avatarFile) {
                formData.append("avatar", avatarFile);
            }
            return usersApi.updateProfile(formData);
        },
        {
            onSuccess: (data) => {
                if (data.success && user) {
                    login(localStorage.getItem("auth_token")!, { ...user, ...data.data });
                    setIsEditing(false);
                    setAvatarFile(null);
                    setAvatarPreview(null);
                }
            },
            invalidateQueries: ["user"],
            showToast: true,
        }
    );

    const changePasswordMutation = useMutation({
        mutationFn: async (passwordData: PasswordFormData) => {
            return usersApi.changePassword({
                ...(hasPassword ? { old_password: passwordData.current_password } : {}),
                new_password: passwordData.new_password,
                confirm_password: passwordData.confirm_password,
            });
        },
        onSuccess: () => {
            passwordForm.reset();
            queryClient.invalidateQueries({ queryKey: ["user"] });
            toast({ title: t("profile.password.changeSuccess") });
        },
        onError: (error: unknown) => {
            const backendMsg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
            const errorMessage = backendMsg || (error instanceof Error ? error.message : t("common.errorMessage"));
            toast({ title: t("common.error"), description: errorMessage, variant: "destructive" });
        },
    });

    const onProfileSubmit = (data: ProfileFormData) => {
        updateProfileMutation.mutate(data);
    };

    const onPasswordSubmit = (data: PasswordFormData) => {
        changePasswordMutation.mutate(data);
    };

    const [referralInput, setReferralInput] = useState("");
    const setReferralMutation = useMutation({
        mutationFn: (code: string) => usersApi.setReferralCode(code),
        onSuccess: (data: { message?: string }) => {
            queryClient.invalidateQueries({ queryKey: ["user"] });
            setReferralInput("");
            toast({ title: data?.message || t("profile.referrer.setSuccess", "Đã cập nhật người giới thiệu") });
        },
        onError: (error: unknown) => {
            const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
            toast({ title: t("common.error"), description: msg || t("common.errorMessage"), variant: "destructive" });
        },
    });

    const getRoleLabel = (role: string) => {
        switch (role) {
            case "admin":
                return t("profile.roles.admin");
            case "provider":
                return t("profile.roles.provider");
            case "user":
                return t("profile.roles.user");
            case "staff":
                return t("profile.roles.staff");
            case "manager":
                return t("profile.roles.manager");
            default:
                return role;
        }
    };

    if (!user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold mb-4">{t("profile.notLoggedInTitle")}</h1>
                    <p className="text-muted-foreground">{t("profile.notLoggedInDesc")}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <div className="max-w-4xl mx-auto">
                    <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }}>
                        <Card className="mb-8">
                            <CardContent className="p-4">
                                <div className="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
                                    <div className="relative h-24 w-24">
                                        <Avatar className="h-24 w-24 border-4 border-primary">
                                            <AvatarImage src={avatarPreview || profile?.avatar_url} alt={profile?.full_name} />
                                            <AvatarFallback className="bg-gradient-primary text-primary-foreground text-2xl">
                                                {profile?.full_name?.charAt(0)?.toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        {isEditing && (
                                            <label
                                                htmlFor="avatar-upload"
                                                className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer rounded-full group"
                                            >
                                                <span className="text-white text-sm px-2 py-1 rounded bg-black/60 group-hover:bg-primary transition">
                                                    {t("profile.form.changeAvatar")}
                                                </span>
                                                <input
                                                    id="avatar-upload"
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                            setAvatarFile(file);
                                                            const reader = new FileReader();
                                                            reader.onload = () => {
                                                                setAvatarPreview(reader.result as string);
                                                            };
                                                            reader.readAsDataURL(file);
                                                        }
                                                    }}
                                                />
                                            </label>
                                        )}
                                    </div>

                                    <div className="flex-1 text-center md:text-left">
                                        <h1 className="text-3xl font-bold mb-2">{profile?.full_name}</h1>
                                        <p className="text-muted-foreground mb-4">{profile?.email}</p>

                                        <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-4">
                                            <Badge variant="outline" className="flex items-center space-x-1">
                                                <User className="h-3 w-3" />
                                                <span>{getRoleLabel(profile?.role)}</span>
                                            </Badge>

                                            <Badge
                                                variant="outline"
                                                className={`flex items-center space-x-1 text-white border-transparent`}
                                                style={{ backgroundColor: profile?.rank?.color }}
                                            >
                                                <Crown className="h-3 w-3" />
                                                <span>{t("profile.rankLabel", { name: profile?.rank?.name })}</span>
                                            </Badge>

                                            {qrData?.referral_code && (
                                                <Badge variant="outline" className="flex items-center space-x-1">
                                                    <Gift className="h-3 w-3" />
                                                    <span>
                                                        {t("profile.referralCodeLabel")}: {qrData?.referral_code}
                                                    </span>
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    <Button
                                        variant={isEditing ? "default" : "outline"}
                                        onClick={() => setIsEditing(!isEditing)}
                                        className="flex items-center space-x-2"
                                    >
                                        <Edit className="h-4 w-4" />
                                        <span>{isEditing ? t("profile.cancelEdit") : t("profile.edit")}</span>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
                    >
                        <Tabs
                            value={activeTab}
                            onValueChange={(val) => {
                                setActiveTab(val);
                                const urlTab = val === "activity" ? "referral" : val;
                                setSearchParams({ tabs: urlTab }, { replace: true });
                            }}
                            className="space-y-6"
                        >
                            <TabsList className="grid w-full grid-cols-5">
                                <TabsTrigger value="profile">{t("profile.tabs.info")}</TabsTrigger>
                                <TabsTrigger value="address">{t("profile.tabs.address")}</TabsTrigger>
                                <TabsTrigger value="pin">{t("profile.tabs.pin")}</TabsTrigger>
                                <TabsTrigger value="security">{t("profile.tabs.security", "Mật khẩu")}</TabsTrigger>
                                <TabsTrigger value="activity">{t("profile.tabs.referral")}</TabsTrigger>
                            </TabsList>

                            <TabsContent value="profile">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>{t("profile.headers.infoTitle")}</CardTitle>
                                        <CardDescription>{t("profile.headers.infoDesc")}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Form {...profileForm}>
                                            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <FormField
                                                        control={profileForm.control}
                                                        name="full_name"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>{t("profile.form.fullName")}</FormLabel>
                                                                <FormControl>
                                                                    <Input {...field} disabled={!isEditing} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />

                                                    <FormField
                                                        control={profileForm.control}
                                                        name="email"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>{t("profile.form.email")}</FormLabel>
                                                                <FormControl>
                                                                    <Input
                                                                        {...field}
                                                                        disabled={!isEditing || profile?.register_by === "email"}
                                                                        placeholder="abc@gmail.com"
                                                                        className={
                                                                            profile?.register_by === "email" ? "bg-muted cursor-not-allowed" : ""
                                                                        }
                                                                    />
                                                                </FormControl>
                                                                {profile?.register_by === "email" && (
                                                                    <p className="text-xs text-muted-foreground">
                                                                        {t("profile.form.registeredByEmail")}
                                                                    </p>
                                                                )}
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />

                                                    <FormField
                                                        control={profileForm.control}
                                                        name="phone"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>{t("profile.form.phone")}</FormLabel>
                                                                <FormControl>
                                                                    <Input
                                                                        {...field}
                                                                        disabled={!isEditing || profile?.register_by === "phone"}
                                                                        placeholder="0123456789"
                                                                        className={
                                                                            profile?.register_by === "phone" ? "bg-muted cursor-not-allowed" : ""
                                                                        }
                                                                    />
                                                                </FormControl>
                                                                {profile?.register_by === "phone" && (
                                                                    <p className="text-xs text-muted-foreground">
                                                                        {t("profile.form.registeredByPhone")}
                                                                    </p>
                                                                )}
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />

                                                    <FormField
                                                        control={profileForm.control}
                                                        name="gender"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>{t("profile.form.gender")}</FormLabel>
                                                                <FormControl>
                                                                    <Select
                                                                        onValueChange={field.onChange}
                                                                        defaultValue={field.value}
                                                                        disabled={!isEditing}
                                                                    >
                                                                        <SelectTrigger>
                                                                            <SelectValue />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value="male">{t("profile.form.genderMale")}</SelectItem>
                                                                            <SelectItem value="female">{t("profile.form.genderFemale")}</SelectItem>
                                                                            <SelectItem value="other">{t("profile.form.genderOther")}</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />

                                                    <FormField
                                                        control={profileForm.control}
                                                        name="dob"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>{t("profile.form.dob")}</FormLabel>
                                                                <FormControl>
                                                                    <Input type="date" {...field} disabled={!isEditing} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                </div>

                                                <FormField
                                                    control={profileForm.control}
                                                    name="bio"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("profile.form.bio")}</FormLabel>
                                                            <FormControl>
                                                                <Textarea {...field} disabled={!isEditing} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />

                                                {isEditing && (
                                                    <div className="flex justify-end space-x-4">
                                                        <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                                                            {t("profile.cancel")}
                                                        </Button>
                                                        <Button
                                                            type="submit"
                                                            disabled={updateProfileMutation.isPending}
                                                            className="flex items-center space-x-2"
                                                        >
                                                            <Save className="h-4 w-4" />
                                                            <span>{t("profile.saveChanges")}</span>
                                                        </Button>
                                                    </div>
                                                )}
                                            </form>
                                        </Form>
                                    </CardContent>
                                </Card>

                                <div className="mt-6">
                                    <SignatureSection />
                                </div>
                            </TabsContent>

                            <TabsContent value="address">
                                <AddressManagement />
                            </TabsContent>

                            <TabsContent value="security">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center space-x-2">
                                            <CreditCard className="h-5 w-5" />
                                            <span>
                                                {hasPassword
                                                    ? t("profile.headers.securityTitle")
                                                    : t("profile.password.setTitle", "Thiết lập mật khẩu")}
                                            </span>
                                        </CardTitle>
                                        <CardDescription>
                                            {hasPassword
                                                ? t("profile.headers.securityDesc")
                                                : t(
                                                      "profile.password.setDesc",
                                                      "Đặt mật khẩu để đăng nhập bằng số điện thoại + mật khẩu, không cần OTP mỗi lần."
                                                  )}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Form {...passwordForm}>
                                            <form
                                                onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                                                className="space-y-6 max-w-md"
                                            >
                                                {hasPassword && (
                                                    <FormField
                                                        control={passwordForm.control}
                                                        name="current_password"
                                                        render={({ field }) => (
                                                            <FormItem>
                                                                <FormLabel>{t("profile.form.currentPassword")}</FormLabel>
                                                                <FormControl>
                                                                    <Input type="password" autoComplete="current-password" {...field} />
                                                                </FormControl>
                                                                <FormMessage />
                                                            </FormItem>
                                                        )}
                                                    />
                                                )}

                                                <FormField
                                                    control={passwordForm.control}
                                                    name="new_password"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("profile.form.newPassword")}</FormLabel>
                                                            <FormControl>
                                                                <Input type="password" autoComplete="new-password" {...field} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />

                                                <FormField
                                                    control={passwordForm.control}
                                                    name="confirm_password"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>{t("profile.form.confirmPassword")}</FormLabel>
                                                            <FormControl>
                                                                <Input type="password" autoComplete="new-password" {...field} />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />

                                                <Button
                                                    type="submit"
                                                    disabled={changePasswordMutation.isPending}
                                                    className="flex items-center space-x-2"
                                                >
                                                    <Save className="h-4 w-4" />
                                                    <span>
                                                        {hasPassword
                                                            ? t("profile.password.changeButton")
                                                            : t("profile.password.setButton", "Đặt mật khẩu")}
                                                    </span>
                                                </Button>
                                            </form>
                                        </Form>
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            <TabsContent value="pin">
                                <PinManagementSection />
                            </TabsContent>

                            <TabsContent value="wallet">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center space-x-2">
                                            <CreditCard className="h-5 w-5" />
                                            <span>{t("profile.headers.walletTitle")}</span>
                                        </CardTitle>
                                        <CardDescription>{t("profile.headers.walletDesc")}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-center py-8 text-muted-foreground">
                                            <CreditCard className="h-16 w-16 mx-auto mb-4" />
                                            <p>{t("profile.comingSoon")}</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            <TabsContent value="activity">
                                <div className="space-y-6">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2">
                                                <Users className="h-5 w-5" />
                                                <span>{t("profile.referrer.title", "Người giới thiệu")}</span>
                                            </CardTitle>
                                            <CardDescription>
                                                {profile?.can_set_referral
                                                    ? t("profile.referrer.descEmpty", "Nếu bạn quên nhập mã giới thiệu khi đăng ký, hãy bổ sung tại đây. Chỉ nhập được 1 lần, sau đó liên hệ quản trị viên nếu cần thay đổi.")
                                                    : t("profile.referrer.descSet", "Tài khoản đã có người giới thiệu. Liên hệ quản trị viên nếu cần thay đổi.")}
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {profile?.can_set_referral ? (
                                                <div className="flex flex-col sm:flex-row gap-2 max-w-md">
                                                    <Input
                                                        placeholder={t("profile.referrer.inputPlaceholder", "Nhập mã giới thiệu của người mời bạn")}
                                                        value={referralInput}
                                                        onChange={(e) => setReferralInput(e.target.value)}
                                                        className="flex-1"
                                                    />
                                                    <Button
                                                        onClick={() => referralInput.trim() && setReferralMutation.mutate(referralInput.trim())}
                                                        disabled={!referralInput.trim() || setReferralMutation.isPending}
                                                        className="bg-green-600 hover:bg-green-700 text-white"
                                                    >
                                                        {setReferralMutation.isPending ? "..." : t("profile.referrer.saveButton", "Lưu")}
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/40 max-w-md">
                                                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                                                        <Users className="h-5 w-5 text-green-600" />
                                                    </div>
                                                    <div>
                                                        <div className="font-medium">{profile?.referrer?.full_name || "—"}</div>
                                                        <div className="text-sm text-muted-foreground">
                                                            {t("profile.referrer.codeLabel", "Mã")}: {profile?.referrer?.referral_code || "—"}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>

                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2">
                                                <Crown className="h-5 w-5" />
                                                <span>{t("profile.rankProgression.title")}</span>
                                            </CardTitle>
                                            <CardDescription>{t("profile.rankProgression.description")}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-6">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="p-4 border rounded-lg bg-gradient-to-br from-primary/10 to-primary/5">
                                                    <div className="flex items-center space-x-2 mb-2">
                                                        <Crown className="h-4 w-4" style={{ color: profile?.rank?.color }} />
                                                        <span className="font-medium">{t("profile.rankProgression.currentRank")}</span>
                                                    </div>
                                                    <div className="text-2xl font-bold" style={{ color: profile?.rank?.color }}>
                                                        {rankName(profile?.rank?.name)}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground mt-1">
                                                        {t("profile.rankProgression.level")} {profile?.rank?.level}
                                                    </div>
                                                </div>

                                                {profile?.next_rank_condition && (
                                                    <div className="p-4 border rounded-lg bg-gradient-to-br from-amber-100 to-amber-50">
                                                        <div className="flex items-center space-x-2 mb-2">
                                                            <Crown className="h-4 w-4 text-amber-600" />
                                                            <span className="font-medium">{t("profile.rankProgression.nextRank")}</span>
                                                        </div>
                                                        <div className="text-2xl font-bold text-amber-700">
                                                            {rankName(profile.next_rank_condition.next_rank_name)}
                                                        </div>
                                                        <div className="text-sm text-muted-foreground mt-1">
                                                            {t("profile.rankProgression.level")} {profile.next_rank_condition.rank}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {profile?.next_rank_condition && (
                                                <div className="space-y-4">
                                                    <h4 className="font-medium text-lg">{t("profile.rankProgression.requirements")}</h4>

                                                    <div className="space-y-2">
                                                        <div className="flex justify-between text-sm">
                                                            <span>{t("profile.rankProgression.personalSales")}</span>
                                                            <span>
                                                                {new Intl.NumberFormat("vi-VN", {
                                                                    style: "currency",
                                                                    currency: "VND",
                                                                }).format(profile.personal_sales || 0)}
                                                                {" / "}
                                                                {new Intl.NumberFormat("vi-VN", {
                                                                    style: "currency",
                                                                    currency: "VND",
                                                                }).format(profile.next_rank_condition.required_personal_sales)}
                                                            </span>
                                                        </div>
                                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                                            <div
                                                                className="bg-primary h-2 rounded-full transition-all duration-300"
                                                                style={{
                                                                    width: `${Math.min(
                                                                        100,
                                                                        ((profile.personal_sales || 0) /
                                                                            profile.next_rank_condition.required_personal_sales) *
                                                                            100
                                                                    )}%`,
                                                                }}
                                                            ></div>
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {t("profile.rankProgression.remaining")}:{" "}
                                                            {formatPrice(profile.remaining_personal_sales || 0)}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <div className="flex justify-between text-sm">
                                                            <span>
                                                                <b>{t("profile.rankProgression.teamSales")}</b>
                                                            </span>
                                                            <span>
                                                                <b>{formatPrice(profile.team_sales || 0)}</b>
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {profile.next_rank_condition.required_f1_count && (
                                                        <div className="p-4 border rounded-lg bg-blue-50">
                                                            <div className="flex items-center space-x-2 mb-2">
                                                                <Users className="h-4 w-4 text-blue-600" />
                                                                <span className="font-medium">{t("profile.rankProgression.teamRequirements")}</span>
                                                            </div>
                                                            <div className="text-sm space-y-1">
                                                                <div>
                                                                    {t("profile.rankProgression.requiredF1")}:{" "}
                                                                    {profile.next_rank_condition.required_f1_count}{" "}
                                                                    {t("profile.rankProgression.members")}
                                                                </div>
                                                                <div>
                                                                    {t("profile.rankProgression.requiredF1Level")}:{" "}
                                                                    {profile.next_rank_condition.required_f1_level}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {profile?.UserSales && profile.UserSales.length > 0 && (
                                                <div className="space-y-4">
                                                    <h4 className="font-medium text-lg">{t("profile.rankProgression.salesHistory")}</h4>
                                                    <div className="space-y-2">
                                                        {profile.UserSales.slice(0, 5).map((sale: any) => (
                                                            <div key={sale.id} className="flex justify-between items-center p-3 border rounded-lg">
                                                                <div>
                                                                    <div className="text-sm font-medium">{salesNoteLabel(sale.note)}</div>
                                                                    <div className="text-xs text-muted-foreground">
                                                                        {new Date(sale.created_at).toLocaleDateString("vi-VN")}
                                                                    </div>
                                                                </div>
                                                                <div className="text-sm font-medium text-green-600">
                                                                    +
                                                                    {new Intl.NumberFormat("vi-VN", {
                                                                        style: "currency",
                                                                        currency: "VND",
                                                                    }).format(parseFloat(sale.amount))}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>

                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2">
                                                <Users className="h-5 w-5" />
                                                <span>{t("profile.referral.title")}</span>
                                            </CardTitle>
                                            <CardDescription>{t("profile.referral.description")}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="space-y-6">
                                            {qrData ? (
                                                <>
                                                    <div className="space-y-4">
                                                        <div className="flex items-center justify-between">
                                                            <label className="text-sm font-medium">{t("profile.referral.qrTitle")}</label>
                                                            <Dialog open={isQrModalOpen} onOpenChange={setIsQrModalOpen}>
                                                                <DialogTrigger asChild>
                                                                    <Button variant="outline" size="sm">
                                                                        <QrCode className="h-4 w-4 mr-2" />
                                                                        {t("profile.referral.viewQr")}
                                                                    </Button>
                                                                </DialogTrigger>
                                                                <DialogContent className="sm:max-w-md">
                                                                    <DialogHeader>
                                                                        <DialogTitle>{t("profile.referral.qrDialogTitle")}</DialogTitle>
                                                                    </DialogHeader>
                                                                    <div className="flex flex-col items-center space-y-4 p-6">
                                                                        {qrData?.qr_code_base64 ? (
                                                                            <img
                                                                                src={qrData?.qr_code_base64}
                                                                                alt={t("profile.referral.qrDialogTitle")}
                                                                                className="w-64 h-64 border rounded-lg"
                                                                            />
                                                                        ) : (
                                                                            <div className="w-64 h-64 border rounded-lg flex items-center justify-center bg-muted">
                                                                                <QrCode className="h-16 w-16 text-muted-foreground" />
                                                                            </div>
                                                                        )}
                                                                        <div className="text-center space-y-2">
                                                                            <p className="text-sm text-muted-foreground">
                                                                                {referralMessage || t("profile.referral.qrDialogDesc")}
                                                                            </p>
                                                                            <div className="flex space-x-2">
                                                                                <Button variant="outline" size="sm" onClick={copyReferralLink}>
                                                                                    <Copy className="h-4 w-4 mr-2" />
                                                                                    {t("profile.referral.copy")}
                                                                                </Button>
                                                                                <Button
                                                                                    variant="outline"
                                                                                    size="sm"
                                                                                    onClick={() => window.open(qrData?.referral_link, "_blank")}
                                                                                >
                                                                                    <ExternalLink className="h-4 w-4 mr-2" />
                                                                                    {t("profile.referral.openLink")}
                                                                                </Button>
                                                                                <Button
                                                                                    variant="outline"
                                                                                    size="sm"
                                                                                    onClick={() => {
                                                                                        if (qrData?.qr_code_base64) {
                                                                                            const link = document.createElement("a");
                                                                                            link.href = qrData?.qr_code_base64;
                                                                                            link.download = `${qrData?.referral_code}_qr.png`;
                                                                                            document.body.appendChild(link);
                                                                                            link.click();
                                                                                            document.body.removeChild(link);
                                                                                        }
                                                                                    }}
                                                                                >
                                                                                    <QrCode className="h-4 w-4 mr-2" />
                                                                                    {t("profile.referral.download")}
                                                                                </Button>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </DialogContent>
                                                            </Dialog>
                                                        </div>

                                                        <div className="flex items-center space-x-4 p-4 border rounded-lg bg-muted/30">
                                                            {qrData?.qr_code_base64 ? (
                                                                <img
                                                                    src={qrData?.qr_code_base64}
                                                                    alt="QR Code preview"
                                                                    className="w-16 h-16 border rounded"
                                                                />
                                                            ) : (
                                                                <div className="w-16 h-16 border rounded flex items-center justify-center bg-white">
                                                                    <QrCode className="h-8 w-8 text-muted-foreground" />
                                                                </div>
                                                            )}
                                                            <div className="flex-1">
                                                                <p className="text-sm font-medium">{t("profile.referral.qrPreviewTitle")}</p>
                                                                <p className="text-xs text-muted-foreground">{t("profile.referral.qrPreviewDesc")}</p>
                                                            </div>
                                                            <Button variant="outline" size="sm" onClick={() => setIsQrModalOpen(true)}>
                                                                <Share2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <label className="text-sm font-medium">{t("profile.referral.yourCode")}</label>
                                                        <div className="flex items-center space-x-2">
                                                            <Input value={qrData?.referral_code} readOnly className="font-mono bg-muted" />
                                                            <Button variant="outline" size="sm" onClick={copyReferralCode}>
                                                                <Copy className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <label className="text-sm font-medium">{t("profile.referral.yourLink")}</label>
                                                        <div className="flex items-center space-x-2">
                                                            <Input value={qrData?.referral_link} readOnly className="text-sm bg-muted" />
                                                            <Button variant="outline" size="sm" onClick={copyReferralLink}>
                                                                <Copy className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                                        <h4 className="font-medium text-blue-900 mb-2">{t("profile.referral.howTo.title")}</h4>
                                                        <ul className="text-sm text-blue-800 space-y-1">
                                                            <li>{t("profile.referral.howTo.step1")}</li>
                                                            <li>{t("profile.referral.howTo.step2")}</li>
                                                            <li>{t("profile.referral.howTo.step3")}</li>
                                                            <li>{t("profile.referral.howTo.step4")}</li>
                                                        </ul>
                                                    </div>
                                                </>
                                            ) : (
                                                <div className="text-center py-8 text-muted-foreground">
                                                    <Users className="h-16 w-16 mx-auto mb-4" />
                                                    <p>{t("profile.referral.noCode")}</p>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>

                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2">
                                                <Users className="h-5 w-5" />
                                                <span>{t("profile.invitedFriends.title")}</span>
                                            </CardTitle>
                                            <CardDescription>
                                                {t("profile.invitedFriends.description")}
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {invitedFriends.length === 0 ? (
                                                <div className="text-center py-8 text-muted-foreground">
                                                    <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                                                    <p>{t("profile.invitedFriends.empty")}</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-4">
                                                    <div className="flex flex-wrap gap-2 text-sm">
                                                        {[1, 2, 3].map((lv) => (
                                                            <span key={lv} className="rounded-full bg-muted px-3 py-1">
                                                                {t("profile.invitedFriends.levelCount", { level: lv })}: <strong>{invitedByLevel[lv] || 0}</strong>
                                                            </span>
                                                        ))}
                                                    </div>
                                                    <div className="divide-y rounded-lg border">
                                                        {invitedFriends.map((f, i) => (
                                                            <div key={i} className="flex items-center justify-between px-3 py-2">
                                                                <div className="flex items-center gap-3">
                                                                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary/10 px-2 text-xs font-semibold text-primary">
                                                                        {t("profile.invitedFriends.levelPrefix", { level: f.level })}
                                                                    </span>
                                                                    <span className="font-medium">{f.name}</span>
                                                                </div>
                                                                <span className="font-mono text-sm text-muted-foreground">{f.phone || "—"}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>

                                </div>
                            </TabsContent>
                        </Tabs>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
