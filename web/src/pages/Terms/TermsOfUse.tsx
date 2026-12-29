import { useSettings } from "@/contexts/SettingsContext";
import purify from "../../lib/sanitize";
import { ArrowLeft, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";

const TermsOfUse = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { getSettingValue } = useSettings();

    const termsContent = getSettingValue("terms_of_use");

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8 max-w-5xl">

                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <FileText className="h-6 w-6 text-primary" />
                            {t("footer.termsOfUse", "Điều khoản sử dụng")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {termsContent ? (
                            <div
                                className="prose prose-sm max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-ul:text-muted-foreground"
                                dangerouslySetInnerHTML={{ __html: purify(termsContent) }}
                            />
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                                <p>{t("common.noContent", "Nội dung đang được cập nhật")}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="mt-6 text-center text-sm text-muted-foreground">
                    <p>
                        {t("common.lastUpdated", "Cập nhật lần cuối")}: {new Date().toLocaleDateString("vi-VN")}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default TermsOfUse;
