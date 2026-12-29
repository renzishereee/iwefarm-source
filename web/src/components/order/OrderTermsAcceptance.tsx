import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { TREE_CONTRACT_URL } from "@/constants/contracts";
import { useSettings } from "@/contexts/SettingsContext";
import { useTranslation } from "react-i18next";
import purify from "../../lib/sanitize";

type OrderTermsAcceptanceProps = {
    checked: boolean;
    disabled?: boolean;
    onCheckedChange: (checked: boolean) => void;
};

export function OrderTermsAcceptance({ checked, disabled, onCheckedChange }: OrderTermsAcceptanceProps) {
    const { getSettingValue } = useSettings();
    const { t } = useTranslation();
    const termsContent = getSettingValue("terms_of_use") || getSettingValue("terms_of_usage") || getSettingValue("terms_of_service");

    return (
        <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
            <div className="flex items-start gap-3">
                <Checkbox
                    id="accept-order-terms"
                    checked={checked}
                    onCheckedChange={(value) => onCheckedChange(value === true)}
                    disabled={disabled}
                    className="mt-1"
                />
                <label htmlFor="accept-order-terms" className="text-sm cursor-pointer leading-relaxed flex-1">
                    {t("orderTerms.accept")}
                </label>
            </div>

            <Accordion type="single" collapsible className="rounded-md border bg-background px-3">
                <AccordionItem value="terms-of-use">
                    <AccordionTrigger className="py-3 text-sm">{t("orderTerms.termsTitle")}</AccordionTrigger>
                    <AccordionContent>
                        {termsContent ? (
                            <div className="max-h-40 overflow-y-auto text-sm leading-relaxed text-muted-foreground" dangerouslySetInnerHTML={{ __html: purify(termsContent) }} />
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {t("orderTerms.termsFallback")}
                            </p>
                        )}
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="tree-contract" className="border-b-0">
                    <AccordionTrigger className="py-3 text-sm">{t("orderTerms.contractTitle")}</AccordionTrigger>
                    <AccordionContent>
                        <p className="mb-2 text-sm text-muted-foreground">
                            {t("orderTerms.contractDesc")}
                        </p>
                        <a href={TREE_CONTRACT_URL} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                            {t("orderTerms.contractLink")}
                        </a>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
}
