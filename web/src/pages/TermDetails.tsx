import { useSettings } from "@/contexts/SettingsContext";
import purify from "../lib/sanitize";
import { ArrowLeft, Shield } from "lucide-react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";

const TermDetails = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { getSettingValue } = useSettings();
    const { slug } = useParams<{ slug: string }>();

    const slugToKeyMap: Record<string, { key: string; title: string }> = {
        "privacy-policy": { key: "privacy_policy", title: t("footer.privacyPolicy", "Chính sách bảo mật") },
        "shipping-policy": { key: "shipping_policy", title: t("footer.shippingPolicy", "Chính sách vận chuyển") },
        "inspection-policy": { key: "inspection_policy", title: t("footer.inspectionPolicy", "Chính sách kiểm hàng") },
        "payment-policy": { key: "payment_policy", title: t("footer.paymentPolicy", "Chính sách thanh toán") },
        "return-policy": { key: "return_policy", title: t("footer.returnPolicy", "Chính sách đổi trả") },
    };

    const mapping = slug ? slugToKeyMap[slug] : undefined;
    const policyContent = mapping ? getSettingValue(mapping.key) : null;
    const title = mapping ? mapping.title : slug || t("common.notFound", "Không tìm thấy");

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8 max-w-5xl">
                <div className="mb-4">
                    <Link to="/terms" className="inline-flex items-center gap-2 text-sm text-primary">
                        <ArrowLeft className="h-4 w-4" /> {t("common.back", "Quay lại")}
                    </Link>
                </div>

                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Shield className="h-6 w-6 text-primary" />
                            {title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {policyContent ? (
                            <div
                                className="prose prose-sm max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-ul:text-muted-foreground"
                                dangerouslySetInnerHTML={{ __html: purify(String(policyContent)) }}
                            />
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <Shield className="h-16 w-16 mx-auto mb-4 opacity-50" />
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

export default TermDetails;
