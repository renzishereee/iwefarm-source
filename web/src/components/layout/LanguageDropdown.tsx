import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Globe } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

const LANGS: { code: string; label: string; native: boolean }[] = [
    { code: "vi", label: "🇻🇳 Tiếng Việt", native: true },
    { code: "en", label: "🇬🇧 English", native: false },
    { code: "zh-CN", label: "🇨🇳 中文 (简体)", native: false },
    { code: "zh-TW", label: "🇹🇼 中文 (繁體)", native: false },
    { code: "ko", label: "🇰🇷 한국어", native: false },
    { code: "ja", label: "🇯🇵 日本語", native: false },
    { code: "th", label: "🇹🇭 ไทย", native: false },
    { code: "km", label: "🇰🇭 ខ្មែរ", native: false },
    { code: "lo", label: "🇱🇦 ລາວ", native: false },
    { code: "id", label: "🇮🇩 Bahasa Indonesia", native: false },
    { code: "ms", label: "🇲🇾 Bahasa Melayu", native: false },
    { code: "tl", label: "🇵🇭 Filipino", native: false },
    { code: "my", label: "🇲🇲 မြန်မာ", native: false },
    { code: "hi", label: "🇮🇳 हिन्दी", native: false },
    { code: "bn", label: "🇧🇩 বাংলা", native: false },
    { code: "ta", label: "🇮🇳 தமிழ்", native: false },
    { code: "ne", label: "🇳🇵 नेपाली", native: false },
    { code: "ur", label: "🇵🇰 اردو", native: false },
    { code: "mn", label: "🇲🇳 Монгол", native: false },
    { code: "fr", label: "🇫🇷 Français", native: false },
    { code: "de", label: "🇩🇪 Deutsch", native: false },
    { code: "es", label: "🇪🇸 Español", native: false },
    { code: "it", label: "🇮🇹 Italiano", native: false },
    { code: "pt", label: "🇵🇹 Português", native: false },
    { code: "ru", label: "🇷🇺 Русский", native: false },
    { code: "uk", label: "🇺🇦 Українська", native: false },
    { code: "pl", label: "🇵🇱 Polski", native: false },
    { code: "nl", label: "🇳🇱 Nederlands", native: false },
    { code: "cs", label: "🇨🇿 Čeština", native: false },
    { code: "sv", label: "🇸🇪 Svenska", native: false },
    { code: "no", label: "🇳🇴 Norsk", native: false },
    { code: "da", label: "🇩🇰 Dansk", native: false },
    { code: "fi", label: "🇫🇮 Suomi", native: false },
    { code: "el", label: "🇬🇷 Ελληνικά", native: false },
    { code: "hu", label: "🇭🇺 Magyar", native: false },
    { code: "ro", label: "🇷🇴 Română", native: false },
    { code: "tr", label: "🇹🇷 Türkçe", native: false },
    { code: "ar", label: "🇸🇦 العربية", native: false },
    { code: "fa", label: "🇮🇷 فارسی", native: false },
    { code: "iw", label: "🇮🇱 עברית", native: false },
    { code: "sw", label: "🇰🇪 Kiswahili", native: false },
];

const getGoogTrans = (): string | null => {
    const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/);
    return m ? m[1] : null;
};

const clearGoogTrans = () => {
    const host = window.location.hostname;
    const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
    domains.forEach((d) => {
        document.cookie = `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${d ? `; domain=${d}` : ""}`;
    });
};

export default function LanguageDropdown() {
    const { i18n } = useTranslation();

    useEffect(() => {
        if (!getGoogTrans() && (i18n.language || "").toLowerCase().startsWith("en")) {
            try {
                if (sessionStorage.getItem("lang_migrated") === "1") return;
                sessionStorage.setItem("lang_migrated", "1");
            } catch {
                return;
            }
            i18n.changeLanguage("vi");
            localStorage.setItem("language", "vi");
            document.cookie = "googtrans=/vi/en; path=/";
            window.location.reload();
        }
    }, []);
    const googLang = typeof document !== "undefined" ? getGoogTrans() : null;
    const currentCode = googLang || i18n.language || "vi";
    const current = LANGS.find((l) => l.code === currentCode) || LANGS[0];

    const pick = (lang: (typeof LANGS)[number]) => {
        if (lang.native) {
            const hadGoogle = !!getGoogTrans();
            clearGoogTrans();
            i18n.changeLanguage(lang.code);
            localStorage.setItem("language", lang.code);
            if (hadGoogle) window.location.reload();
        } else {
            i18n.changeLanguage("vi");
            localStorage.setItem("language", "vi");
            clearGoogTrans();
            document.cookie = `googtrans=/vi/${lang.code}; path=/`;
            window.location.reload();
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1 px-2 notranslate" aria-label="Đổi ngôn ngữ">
                    <Globe className="h-4 w-4" />
                    <span className="hidden sm:inline text-xs font-medium">{current.label}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-[80] notranslate max-h-96 overflow-y-auto">
                {LANGS.map((lang) => (
                    <DropdownMenuItem
                        key={lang.code}
                        onClick={() => pick(lang)}
                        className={lang.code === currentCode ? "bg-accent font-semibold" : ""}
                    >
                        {lang.label}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
