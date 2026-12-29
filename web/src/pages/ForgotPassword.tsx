import { Link } from "react-router-dom";
import { TreePine } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { useTranslation } from "react-i18next";

const ForgotPassword = () => {
    const { t } = useTranslation();

    return (
        <div className="min-h-[70vh] bg-gray-100 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="flex justify-center mb-8">
                    <Link to="/" className="inline-flex items-center space-x-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary shadow-nature-lg">
                            <TreePine className="h-7 w-7 text-primary-foreground" />
                        </div>
                        <span className="text-2xl font-bold bg-gradient-primary bg-clip-text text-transparent">iWE FARM</span>
                    </Link>
                </div>

                <Card>
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl font-bold">{t("forgotPassword.title")}</CardTitle>
                        <CardDescription>{t("forgotPassword.description")}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ForgotPasswordForm />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default ForgotPassword;
