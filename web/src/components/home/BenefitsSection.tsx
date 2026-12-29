import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { motion, useInView } from "framer-motion";
import { Tag, Truck, Shield, Headphones, Package } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

const benefits = [
    {
        icon: Tag,
        title: "Giá tốt, nhiều ưu đãi hấp dẫn",
        titleEn: "Great prices, many attractive offers",
        color: "text-red-600",
        bgColor: "bg-red-50",
    },
    {
        icon: Shield,
        title: "Sản phẩm chính hãng",
        titleEn: "Authentic products",
        color: "text-green-600",
        bgColor: "bg-green-50",
    },
    {
        icon: Headphones,
        title: "CSKH 24/7",
        titleEn: "Customer support 24/7",
        color: "text-blue-600",
        bgColor: "bg-blue-50",
    },
    {
        icon: Package,
        title: "Sản phẩm Việt Nam",
        titleEn: "Vietnamese products",
        color: "text-purple-600",
        bgColor: "bg-purple-50",
    },
];

const AnimatedBenefitCard = ({ benefit, index }: { benefit: (typeof benefits)[0]; index: number }) => {
    const { t, i18n } = useTranslation();
    const cardRef = useRef(null);
    const cardInView = useInView(cardRef, { margin: "-50px" });
    const Icon = benefit.icon;

    return (
        <motion.div
            ref={cardRef}
            initial={{ opacity: 0, y: 50 }}
            animate={cardInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
        >
            <Card className={`${benefit.bgColor} border-none hover:shadow-lg transition-all duration-300 hover:scale-105 h-full`}>
                <CardContent className="flex flex-col items-center text-center p-6 space-y-4">
                    <div className={`p-4 rounded-full ${benefit.bgColor} ring-4 ring-white shadow-md`}>
                        <Icon className={`h-8 w-8 ${benefit.color}`} />
                    </div>
                    <h3 className="font-semibold text-base leading-tight">{i18n.language === "vi" ? benefit.title : benefit.titleEn}</h3>
                </CardContent>
            </Card>
        </motion.div>
    );
};

const BenefitsSection = () => {
    const { t } = useTranslation();
    const refTitle = useRef(null);
    const inViewTitle = useInView(refTitle, { margin: "-50px" });

    return (
        <section className="py-16 bg-gradient-to-b from-white to-green-50">
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    {benefits.map((benefit, index) => (
                        <AnimatedBenefitCard key={benefit.title} benefit={benefit} index={index} />
                    ))}
                </div>
            </div>
        </section>
    );
};

export default BenefitsSection;
