import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Mail, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface EmailVerificationProps {
    email: string;
    onVerificationSuccess: () => void;
}

const EmailVerification = ({ email, onVerificationSuccess }: EmailVerificationProps) => {
    const [otp, setOtp] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [countdown, setCountdown] = useState(0);

    const { toast } = useToast();
    const { login } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!otp || otp.length !== 6) {
            setError("Vui lòng nhập mã OTP đầy đủ 6 số");
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            const response = await authApi.verifyEmailOtp({
                email,
                otp,
            });

            if (response.success && response.data) {
                login(response.data.token, response.data.user);

                toast({
                    title: "Xác thực thành công",
                    description: "Email của bạn đã được xác thực. Chào mừng bạn đến với iWE FARM!",
                });

                onVerificationSuccess();

                navigate("/", { replace: true });
            } else {
                setError(response.message || "Mã OTP không chính xác");
            }
        } catch (error: unknown) {
            const errorMessage =
                typeof error === "object" && error !== null && "response" in error
                    ? ((error as { response?: { data?: { message?: string } } }).response?.data?.message ??
                      "Có lỗi xảy ra khi xác thực OTP")
                    : "Có lỗi xảy ra khi xác thực OTP";
            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const handleResendOtp = async () => {
        setCountdown(60);

        try {
            const response = await authApi.resendEmailOtp(email);
            console.log(response);

            toast({
                title: "Đã gửi lại mã OTP",
                description: "Vui lòng kiểm tra email của bạn",
            });
        } catch (error) {
            toast({
                title: "Lỗi",
                description: "Không thể gửi lại mã OTP. Vui lòng thử lại sau",
                variant: "destructive",
            });
        }
    };

    return (
        <Card className="card-nature">
            <CardHeader className="space-y-1 text-center">
                <div className="flex justify-center mb-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-primary/10">
                        <Mail className="h-8 w-8 text-primary" />
                    </div>
                </div>
                <CardTitle className="text-2xl font-bold">Xác thực email</CardTitle>
                <CardDescription>
                    Chúng tôi đã gửi mã OTP đến email
                    <br />
                    <strong>{email}</strong>
                </CardDescription>
            </CardHeader>

            <form onSubmit={handleVerifyOtp}>
                <CardContent className="space-y-4">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="otp">Mã OTP (6 số)</Label>
                        <Input
                            id="otp"
                            type="text"
                            placeholder="000000"
                            value={otp}
                            onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "").slice(0, 6);
                                setOtp(value);
                            }}
                            className="text-center text-lg font-mono tracking-widest"
                            maxLength={6}
                            required
                            disabled={isLoading}
                        />
                    </div>

                    <Button type="submit" className="w-full bg-gradient-primary hover:shadow-nature-lg" disabled={isLoading || otp.length !== 6}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isLoading ? "Đang xác thực..." : "Xác thực OTP"}
                    </Button>

                    <div className="text-center space-y-2">
                        <p className="text-sm text-muted-foreground">Không nhận được mã?</p>
                        <Button type="button" variant="outline" size="sm" onClick={handleResendOtp} disabled={countdown > 0} className="text-sm">
                            {countdown > 0 ? `Gửi lại sau ${countdown}s` : "Gửi lại mã OTP"}
                        </Button>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4 border border-dashed">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CheckCircle className="h-4 w-4" />
                            <span>Kiểm tra hộp thư spam nếu không thấy email</span>
                        </div>
                    </div>
                </CardContent>
            </form>
        </Card>
    );
};

export default EmailVerification;
