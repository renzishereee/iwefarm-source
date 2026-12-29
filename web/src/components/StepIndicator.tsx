import { Check, CreditCard, Package, ShoppingCart, FileText, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

interface Step {
    id: number;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
}

interface StepIndicatorProps {
    currentStep: number;
    className?: string;
}

const STEPS: Omit<Step, "title">[] = [
    {
        id: 1,
        icon: ShoppingCart,
    },
    {
        id: 2,
        icon: FileText,
    },
    {
        id: 3,
        icon: CreditCard,
    },
    {
        id: 4,
        icon: MapPin,
    },
    {
        id: 5,
        icon: Package,
    },
];

const StepIndicator = ({ currentStep, className }: StepIndicatorProps) => {
    const { t } = useTranslation();
    const stepTitles = [t("cart.title"), t("cart.checkout"), t("cart.payment"), t("cellSelection.title"), t("orders.orderSuccess")];
    return (
        <div className={cn("w-full", className)}>
            <div className="flex items-center justify-between">
                {STEPS.map((step, index) => {
                    const isCompleted = currentStep > step.id;
                    const isCurrent = currentStep === step.id;
                    const IconComponent = step.icon;
                    return (
                        <div
                            key={step.id}
                            className={cn("flex items-center", {
                                "flex-1": index < STEPS.length - 1,
                            })}
                        >
                            <div className="relative flex flex-col items-center">
                                <div
                                    className={cn("flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-300", {
                                        "bg-green-500 border-green-500 text-white": isCompleted,
                                        "bg-primary border-primary text-white": isCurrent,
                                        "bg-white border-gray-300 text-gray-400": !isCurrent && !isCompleted,
                                    })}
                                >
                                    {isCompleted ? <Check className="w-6 h-6" /> : <IconComponent className="w-6 h-6" />}
                                </div>
                                <div className="mt-2 text-center">
                                    <p
                                        className={cn("text-sm font-medium transition-colors duration-300", {
                                            "text-green-600": isCompleted,
                                            "text-primary": isCurrent,
                                            "text-gray-400": !isCurrent && !isCompleted,
                                        })}
                                    >
                                    </p>
                                </div>
                            </div>
                            {index < STEPS.length - 1 && (
                                <div className="flex-1 px-1">
                                    <div
                                        className={cn("h-0.5 transition-colors duration-300", {
                                            "bg-green-500": currentStep > step.id,
                                            "bg-gray-300": currentStep <= step.id,
                                        })}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default StepIndicator;
