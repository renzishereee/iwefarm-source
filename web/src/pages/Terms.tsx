import { useSettings } from "@/contexts/SettingsContext";
import purify from "../lib/sanitize";
import { Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";

const Terms = () => {
    const { t } = useTranslation();
    const { getSettingValue } = useSettings();

    const policies = [
        { slug: "privacy-policy", title: t("footer.privacyPolicy", "Chính sách bảo mật"), key: "privacy_policy" },
        { slug: "shipping-policy", title: t("footer.shippingPolicy", "Chính sách vận chuyển"), key: "shipping_policy" },
        { slug: "inspection-policy", title: t("footer.inspectionPolicy", "Chính sách kiểm hàng"), key: "inspection_policy" },
        { slug: "payment-policy", title: t("footer.paymentPolicy", "Chính sách thanh toán"), key: "payment_policy" },
        { slug: "return-policy", title: t("footer.returnPolicy", "Chính sách đổi trả"), key: "return_policy" },
    ];

    const stripHtmlAndDecode = (html: string) => {
        if (!html) return "";
        if (typeof document !== "undefined") {
            const div = document.createElement("div");
            div.innerHTML = purify(html);
            const text = div.textContent || div.innerText || "";
            return text
                .replace(/\u00A0/g, " ")
                .replace(/\s+/g, " ")
                .trim();
        }

        return html
            .replace(/<[^>]*>/g, "")
            .replace(/(&nbsp;|&#160;)/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    };

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8 max-w-3xl">
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="flex items-center gap-3 text-2xl">
                            <Shield className="h-6 w-6 text-primary" />
                            {t("footer.terms", "Chính sách và Điều khoản")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <ul className="space-y-4">
                            {policies.map((p, idx) => (
                                <li key={p.slug}>
                                    <div className="flex items-start gap-3">
                                        <span className="w-2 flex-shrink-0 text-lg font-semibold text-muted-foreground">{idx + 1}.</span>
                                        <div className="flex-1">
                                            <Link
                                                to={`/terms/${p.slug}`}
                                                className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-lg font-bold pt-0 text-primary"
                                            >
                                                {p.title}
                                            </Link>
                                            <div className="pl-2 text-sm text-muted-foreground mt-1">
                                                {getSettingValue(p.key)
                                                    ? stripHtmlAndDecode(String(getSettingValue(p.key))).slice(0, 120) + "..."
                                                    : t("common.noContent", "Nội dung đang được cập nhật")}
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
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

export default Terms;
