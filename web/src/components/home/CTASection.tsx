import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

const CTASection = () => {
    const { isAuthenticated } = useAuth();
    const { t } = useTranslation();
    const { getSettingValue, getSettingDescription } = useSettings();

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2,
                delayChildren: 0.3,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 30 },
        visible: {
            opacity: 1,
            y: 0,
        },
    };

    return (
        <section className="py-20 bg-gradient-primary relative overflow-hidden">
            <motion.div
                className="absolute top-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl"
                animate={{
                    scale: [1, 1.2, 1],
                    x: [-50, 50, -50],
                    y: [-50, 50, -50],
                }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            />
            <motion.div
                className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl"
                animate={{
                    scale: [1.2, 1, 1.2],
                    x: [50, -50, 50],
                    y: [50, -50, 50],
                }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
            />

            <div className="container mx-auto px-4 text-center relative z-10">
                <motion.div
                    className="max-w-3xl mx-auto"
                    variants={containerVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ amount: 0.3 }}
                >
                    <motion.h2 className="text-3xl lg:text-4xl font-bold text-primary-foreground mb-6" variants={itemVariants}>
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_cta") }} />
                    </motion.h2>
                    <motion.p className="text-lg text-primary-foreground/90 mb-8" variants={itemVariants}>
                        <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_cta") }} />
                    </motion.p>
                    <motion.div className="flex flex-col sm:flex-row gap-4 justify-center" variants={itemVariants}>
                        {!isAuthenticated ? (
                            <>
                                <motion.div
                                    whileHover={{ scale: 1.05, y: -2 }}
                                    whileTap={{ scale: 0.95 }}
                                    transition={{ type: "spring", stiffness: 400, damping: 17 }}
                                >
                                    <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 shadow-lg">
                                        <Link to="/register" className="flex items-center">
                                            {t("home.ctaSection.register")}
                                            <motion.div animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                                                <ArrowRight className="ml-2 h-5 w-5" />
                                            </motion.div>
                                        </Link>
                                    </Button>
                                </motion.div>
                                <motion.div
                                    whileHover={{ scale: 1.05, y: -2 }}
                                    whileTap={{ scale: 0.95 }}
                                    transition={{ type: "spring", stiffness: 400, damping: 17 }}
                                >
                                    <Button asChild size="lg" variant="outline" className="border-white text-black hover:bg-white/10">
                                        <Link to="/products">{t("home.ctaSection.explore")}</Link>
                                    </Button>
                                </motion.div>
                            </>
                        ) : (
                            <motion.div
                                whileHover={{ scale: 1.05, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                            >
                                <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 shadow-lg">
                                    <Link to="/products" className="flex items-center">
                                        {t("home.ctaSection.shopNow")}
                                        <motion.div animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                                            <ArrowRight className="ml-2 h-5 w-5" />
                                        </motion.div>
                                    </Link>
                                </Button>
                            </motion.div>
                        )}
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
};

export default CTASection;
