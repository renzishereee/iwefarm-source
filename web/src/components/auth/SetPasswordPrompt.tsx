import { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { authApi, usersApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Lock } from "lucide-react";

const DISMISS_KEY = "pw_prompt_dismissed";

export default function SetPasswordPrompt() {
    const { t } = useTranslation();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { data: profileData } = useQuery({
        queryFn: () => authApi.getProfile(),
        queryKey: ["user"],
        enabled: isAuthenticated,
    });
    const hasPassword: boolean | undefined = profileData?.data?.has_password;

    const [open, setOpen] = useState(false);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (isAuthenticated && hasPassword === false && !sessionStorage.getItem(DISMISS_KEY)) {
            setOpen(true);
        }
    }, [isAuthenticated, hasPassword]);

    const handleLater = () => {
        sessionStorage.setItem(DISMISS_KEY, "1");
        setOpen(false);
    };

    const handleSubmit = async () => {
        setError("");
        if (newPassword.length < 6) {
            setError(t("setPasswordPrompt.minLength", "Mật khẩu phải có ít nhất 6 ký tự"));
            return;
        }
        if (newPassword !== confirmPassword) {
            setError(t("setPasswordPrompt.mismatch", "Mật khẩu xác nhận không khớp"));
            return;
        }
        setLoading(true);
        try {
            await usersApi.changePassword({ new_password: newPassword, confirm_password: confirmPassword });
            await queryClient.invalidateQueries({ queryKey: ["user"] });
            sessionStorage.setItem(DISMISS_KEY, "1");
            setOpen(false);
            toast({ title: t("setPasswordPrompt.success", "Đặt mật khẩu thành công") });
        } catch (e: unknown) {
            const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
            setError(msg || t("setPasswordPrompt.failed", "Đặt mật khẩu thất bại"));
        } finally {
            setLoading(false);
        }
    };

    if (hasPassword !== false) return null;

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) handleLater(); }}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5 text-green-600" />
                        {t("setPasswordPrompt.title", "Đặt mật khẩu đăng nhập")}
                    </DialogTitle>
                    <DialogDescription>
                        {t(
                            "setPasswordPrompt.desc",
                            "Đặt mật khẩu để lần sau đăng nhập bằng số điện thoại + mật khẩu, không cần chờ mã OTP."
                        )}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 py-2">
                    <Input
                        type="password"
                        autoComplete="new-password"
                        placeholder={t("setPasswordPrompt.newPassword", "Mật khẩu mới")}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="h-11"
                    />
                    <Input
                        type="password"
                        autoComplete="new-password"
                        placeholder={t("setPasswordPrompt.confirmPassword", "Xác nhận mật khẩu")}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
                        className="h-11"
                    />
                    {error && <p className="text-sm text-red-500">{error}</p>}
                </div>
                <DialogFooter className="flex-col gap-2 sm:flex-row">
                    <Button variant="ghost" onClick={handleLater} disabled={loading} className="sm:mr-auto">
                        {t("setPasswordPrompt.later", "Để sau")}
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("setPasswordPrompt.submit", "Đặt mật khẩu")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
