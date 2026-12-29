import { Link } from "react-router-dom";
import { TreePine, Mail, Phone, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/contexts/SettingsContext";
import logoBCT from "@/assets/logoBCT.svg";

const Footer = () => {
    const { t } = useTranslation();
    const { getSettingValue, getSettingDescription } = useSettings();

    return (
        <footer className="relative overflow-hidden bg-gradient-to-br from-emerald-100/50 via-white to-emerald-100 border-t border-border/20">
            <div className="absolute inset-x-0 -top-12 pointer-events-none overflow-hidden">
                <svg className="w-full h-32 opacity-40" viewBox="0 0 1440 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <linearGradient id="g1" x1="0%" x2="100%" y1="0%" y2="0%">
                            <stop offset="0%" stopColor="#ecfccb" />
                            <stop offset="100%" stopColor="#bbf7d0" />
                        </linearGradient>
                    </defs>
                    <path
                        fill="url(#g1)"
                        d="M0,160L48,170.7C96,181,192,203,288,186.7C384,171,480,117,576,101.3C672,85,768,107,864,112C960,117,1056,107,1152,106.7C1248,107,1344,117,1392,122.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                    />
                </svg>
            </div>

            <div className="container mx-auto px-4 py-12 grid md:grid-cols-12 gap-8 text-muted-foreground relative z-10">
                <div className="md:col-span-3">
                    <Link to="/" className="flex items-center space-x-3 mb-4">
                        <img
                            src={getSettingValue("footer")}
                            alt="Logo"
                            className="h-14 w-14 rounded-md object-cover shadow-lg ring-1 ring-emerald-200 hover:scale-105 transition-transform duration-200"
                        />
                        <span
                            className="font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-emerald-900 to-emerald-600"
                            dangerouslySetInnerHTML={{ __html: getSettingValue("site_name") }}
                        />
                    </Link>
                    <p className="text-sm text-muted-foreground/90">
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("footer_description") }} />
                    </p>
                    <div className="mt-4 text-sm text-muted-foreground/90 space-y-1">
                        <p>
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("footer_company_1") }} />
                        </p>
                        <p>
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("footer_company_2") }} />
                        </p>
                    </div>
                    <div className="mt-4">
                        <a
                            href="http://online.gov.vn/Home/WebDetails/137472"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:opacity-80 transition-opacity flex items-center"
                            title="Bộ Công Thương"
                        >
                            <img
                                src={logoBCT}
                                alt="Bộ Công Thương"
                                className="h-10 w-auto"
                            />
                        </a>
                    </div>
                </div>

                <div className="md:col-span-2">
                    <h4 className="font-semibold mb-3 text-foreground">{t("footer.termsTitle", "Điều khoản")}</h4>
                    <ul className="space-y-2">
                        <li>
                            <Link to="/terms/privacy-policy" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.privacyPolicy", "Chính sách bảo mật")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/terms/shipping-policy" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.shippingPolicy", "Chính sách vận chuyển")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/terms/inspection-policy" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.inspectionPolicy", "Chính sách kiểm hàng")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/terms/payment-policy" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.paymentPolicy", "Chính sách thanh toán")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/terms/return-policy" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.returnPolicy", "Chính sách đổi trả")}
                            </Link>
                        </li>
                    </ul>
                </div>

                <div className="md:col-span-2">
                    <h4 className="font-semibold mb-3 text-foreground">{t("footer.linksTitle")}</h4>
                    <ul className="space-y-2">
                        <li>
                            <Link to="/" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.links.home")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/products" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.links.products")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/ginseng" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.links.store")}
                            </Link>
                        </li>
                        <li>
                            <Link to="/about" className="inline-block px-2 py-1 rounded hover:bg-emerald-50 transition text-sm">
                                {t("footer.links.introduce")}
                            </Link>
                        </li>
                    </ul>
                </div>

                <div className="md:col-span-4">
                    <h4 className="font-semibold mb-3 text-foreground">{t("footer.contactTitle")}</h4>
                    <ul className="space-y-2 text-sm">
                        <li className="flex items-center gap-2">
                            <Mail className="h-4 w-4 min-h-4 min-w-4 text-emerald-700" />
                            <span className="text-sm" dangerouslySetInnerHTML={{ __html: getSettingValue("footer_contact_email") }} />
                        </li>
                        <li className="flex items-center gap-2">
                            <Phone className="h-4 w-4 min-h-4 min-w-4 text-emerald-700" />
                            <span className="text-sm" dangerouslySetInnerHTML={{ __html: getSettingValue("footer_contact_phone") }} />
                        </li>
                        <li className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 min-h-4 min-w-4 text-emerald-700" />
                            <span className="text-sm" dangerouslySetInnerHTML={{ __html: getSettingValue("footer_contact_location") }} />
                        </li>
                    </ul>

                    <div className="mt-4">
                        <h5 className="font-medium mb-2">{t("footer.downloadApp", "Tải ứng dụng")}</h5>
                        <div className="flex items-center gap-3">
                            {getSettingValue("link_apk") && (
                                <a
                                    href={getSettingValue("link_apk")}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white text-emerald-800 shadow-sm hover:shadow-md border border-emerald-100 transition"
                                    title={getSettingDescription("link_apk") || t("footer.downloadAndroid", "Tải cho Android")}
                                >
                                    <span className="flex items-center justify-center h-7 w-7 rounded-full bg-emerald-50">
                                        <img
                                            src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/googleplay.svg"
                                            alt="Android"
                                            className="h-4 w-4"
                                            style={{ filter: 'invert(20%) sepia(70%) saturate(400%) hue-rotate(70deg)' }}
                                        />
                                    </span>
                                    <span className="text-sm font-medium">{t("footer.androidApk", "Tải APK")}</span>
                                </a>
                            )}

                            {getSettingValue("link_ios") && (
                                <a
                                    href={getSettingValue("link_ios")}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white text-emerald-800 shadow-sm hover:shadow-md border border-emerald-100 transition"
                                    title={getSettingDescription("link_ios") || t("footer.downloadIos", "Tải cho iOS")}
                                >
                                    <span className="flex items-center justify-center h-7 w-7 rounded-full bg-black">
                                        <img
                                            src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/apple.svg"
                                            alt="iOS"
                                            className="h-4 w-4"
                                            style={{ filter: 'invert(100%)' }}
                                        />
                                    </span>
                                    <span className="text-sm font-medium">{t("footer.appStore", "App Store")}</span>
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                <div className="md:col-span-1">
                    <h4 className="font-semibold mb-3 text-foreground">{t("footer.socialTitle")}</h4>
                    <div className="flex flex-wrap gap-3">
                        {getSettingValue("facebook") == "true" && (
                            <a
                                href={getSettingDescription("facebook")}
                                target="_blank"
                                rel="noopener"
                                className="transition-transform hover:scale-110"
                            >
                                <span className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-[#1877f3] hover:bg-[#145db2] shadow-social transform transition-shadow duration-200">
                                    <img
                                        src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/facebook.svg"
                                        alt={t("footer.social.facebook")}
                                        className="h-5 w-5"
                                        style={{ filter: "invert(100%)" }}
                                    />
                                </span>
                            </a>
                        )}
                        {getSettingValue("instagram") == "true" && (
                            <a
                                href={getSettingDescription("instagram")}
                                target="_blank"
                                rel="noopener"
                                className="transition-transform hover:scale-110"
                            >
                                <span className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] hover:opacity-90 shadow-social">
                                    <img
                                        src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/instagram.svg"
                                        alt={t("footer.social.instagram")}
                                        className="h-5 w-5"
                                        style={{ filter: "invert(100%)" }}
                                    />
                                </span>
                            </a>
                        )}
                        {getSettingValue("tiktok") == "true" && (
                            <a href={getSettingDescription("tiktok")} target="_blank" rel="noopener" className="transition-transform hover:scale-110">
                                <span className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-[#010101] hover:bg-[#222] shadow-social">
                                    <img
                                        src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/tiktok.svg"
                                        alt={t("footer.social.tiktok")}
                                        className="h-5 w-5"
                                        style={{ filter: "invert(100%)" }}
                                    />
                                </span>
                            </a>
                        )}
                        {getSettingValue("youtube") == "true" && (
                            <a
                                href={getSettingDescription("youtube")}
                                target="_blank"
                                rel="noopener"
                                className="transition-transform hover:scale-110"
                            >
                                <span className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-[#ff0000] hover:bg-[#b80000] shadow-social">
                                    <img
                                        src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/youtube.svg"
                                        alt={t("footer.social.youtube")}
                                        className="h-5 w-5"
                                        style={{ filter: "invert(100%)" }}
                                    />
                                </span>
                            </a>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-gradient-to-r from-emerald-900 to-emerald-700 text-emerald-50 border-t border-border/10 py-4">
                <div className="container mx-auto flex justify-center items-center text-xs">
                    <div className="text-center md:text-left w-full md:w-auto mb-2 md:mb-0">
                        <span className="text-sm" dangerouslySetInnerHTML={{ __html: getSettingValue("copy_right") }} />
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
