import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import vi from "./locales/vi.json";

const storedLanguage = localStorage.getItem("language") || "vi";

i18n.use(initReactI18next).init({
    lng: storedLanguage,
    fallbackLng: "vi",
    resources: {
        vi: { translation: vi },
        en: { translation: en },
    },
    interpolation: {
        escapeValue: false,
    },
    keySeparator: ".",
    pluralSeparator: "_",
    compatibilityJSON: "v4",
});

export default i18n;
