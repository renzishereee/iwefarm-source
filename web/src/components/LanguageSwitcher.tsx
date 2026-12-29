import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import languages from "../configs/languages";

const LanguageSwitcher = () => {
    const { t, i18n } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);

    const handleChange = (lang: string) => {
        i18n.changeLanguage(lang);
        localStorage.setItem("language", lang);
        setIsOpen(false);
    };

    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                        <button className="flex items-center p-2 rounded-full hover:bg-accent">
                            <Languages className="h-5 w-5" />
                        </button>
                    </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                    <p>{t("header.language")}</p>
                </TooltipContent>
            </Tooltip>

            <DropdownMenuContent
                align="end"
                className="z-[70]"
                onCloseAutoFocus={(e) => e.preventDefault()}
                sideOffset={5}
            >
                {languages.map((lang) => (
                    <DropdownMenuItem
                        key={lang.code}
                        onClick={() => handleChange(lang.code)}
                        className={i18n.language === lang.code ? "font-bold" : ""}
                    >
                        {lang.flag && (
                            <span className="mr-2">
                                <img src={lang.flag} alt={lang.label} className="inline-block w-4" />
                            </span>
                        )}
                        {lang.label}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default LanguageSwitcher;
