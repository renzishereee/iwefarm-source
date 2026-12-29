import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettings } from "@/contexts/SettingsContext";
import { motion } from "framer-motion";
import { Mail, MapPin, Phone, FileText, Building2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function ContactSection() {
    const { t } = useTranslation();
    const { getSettingValue, getSettingDescription } = useSettings();

    return (
        <div className="container mx-auto p-0">
            <section className="py-16">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ amount: 0.3 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="mx-auto px-4">
                        <Card className="overflow-hidden">
                            <CardHeader className="px-6 py-4 text-center">
                                <CardTitle className="text-3xl mb-4">{t("about.contact.title")}</CardTitle>
                                <CardDescription className="text-lg pb-8">{t("about.contact.desc")}</CardDescription>

                                <div className="flex items-center justify-center">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="p-3 rounded-md bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center">
                                            <Building2 className="h-6 w-6 text-green-700" />
                                        </div>
                                        <div className="min-w-0 text-center">
                                            <CardTitle className="text-lg font-semibold">
                                                <span dangerouslySetInnerHTML={{ __html: getSettingValue("company") }} />
                                            </CardTitle>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>

                            <CardContent className="px-6 py-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col items-center text-center gap-3 pb-4">
                                    <div className="p-2 rounded-md bg-blue-50 inline-flex items-center justify-center">
                                        <MapPin className="h-5 w-5 text-blue-700" />
                                        <div className="pl-2 text-sm text-muted-foreground">{t("about.contact.addressTitle") || "Địa chỉ"}</div>
                                    </div>
                                    <div>
                                        <div className="text-base font-medium break-words">
                                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("contact_location") }} />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center text-center gap-3 pb-4">
                                    <div className="p-2 rounded-md bg-yellow-50 inline-flex items-center justify-center">
                                        <Phone className="h-5 w-5 text-yellow-700" />
                                        <div className="pl-2 text-sm text-muted-foreground">{t("about.contact.phoneTitle") || "Số điện thoại"}</div>
                                    </div>
                                    <div>
                                        <div className="text-base font-medium">
                                            <a className="underline text-primary" href={`tel:${getSettingValue("contact_phone")}`}>
                                                <span dangerouslySetInnerHTML={{ __html: getSettingValue("contact_phone") }} />
                                            </a>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center text-center gap-3">
                                    <div className="p-2 rounded-md bg-indigo-50 inline-flex items-center justify-center">
                                        <FileText className="h-5 w-5 text-indigo-700" />
                                        <div className="pl-2 text-sm text-muted-foreground">{t("about.contact.businessLicense") || "Giấy phép"}</div>
                                    </div>
                                    <div>
                                        <div className="text-base font-medium break-words">
                                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("license") }} />
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center text-center gap-3">
                                    <div className="p-2 rounded-md bg-pink-50 inline-flex items-center justify-center">
                                        <Mail className="h-5 w-5 text-pink-700" />
                                        <div className="pl-2 text-sm text-muted-foreground">{t("about.contact.emailTitle") || "Email"}</div>
                                    </div>
                                    <div>
                                        <div className="text-base font-medium break-words">
                                            <a className="underline text-primary" href={`mailto:${getSettingValue("contact_email")}`}>
                                                {getSettingValue("contact_email")}
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </motion.div>
            </section>
        </div>
    );
}
