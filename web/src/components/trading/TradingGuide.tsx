import { useTranslation } from "react-i18next";
import { CircleDollarSign, HandCoins, Info, ShoppingCart } from "lucide-react";

const SECTIONS = [
    { key: "buy", icon: ShoppingCart, steps: 4 },
    { key: "sell", icon: CircleDollarSign, steps: 4 },
    { key: "request", icon: HandCoins, steps: 2 },
    { key: "notes", icon: Info, steps: 4 },
] as const;

export default function TradingGuide() {
    const { t } = useTranslation();
    return (
        <div className="space-y-5 text-sm">
            {SECTIONS.map(({ key, icon: Icon, steps }) => (
                <section key={key}>
                    <h3 className="flex items-center gap-2 font-semibold text-emerald-700 mb-2">
                        <Icon className="h-4 w-4 shrink-0" />
                        {t(`wallet.trading.guide.${key}.title`)}
                    </h3>
                    <ol className="space-y-1.5 pl-6 list-decimal marker:text-muted-foreground">
                        {Array.from({ length: steps }, (_, i) => (
                            <li key={i} className="leading-relaxed">
                                {t(`wallet.trading.guide.${key}.s${i + 1}`)}
                            </li>
                        ))}
                    </ol>
                </section>
            ))}
        </div>
    );
}
