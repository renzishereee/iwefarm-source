import { Button } from "@/components/ui/button";
import { useSettings } from "@/contexts/SettingsContext";
import { motion, useInView, useScroll, useTransform } from "framer-motion";
import { Sparkles } from "lucide-react";
import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const ginsengImage = "/assets/ginseng.png";

const AboutUsSection: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { amount: 0.3 });
    const { getSettingValue } = useSettings();

    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ["start end", "end start"],
    });

    const imageY = useTransform(scrollYProgress, [0, 1], [100, -100]);
    const imageRotate = useTransform(scrollYProgress, [0, 1], [0, 5]);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.2,
                delayChildren: 0.2,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, x: 50 },
        visible: {
            opacity: 1,
            x: 0,
        },
    };

    return (
        <section ref={sectionRef} className="py-16 bg-white relative overflow-hidden">
            <motion.div
                className="absolute top-20 right-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl"
                animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.3, 0.5, 0.3],
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
                className="absolute bottom-20 left-10 w-96 h-96 bg-primary/5 rounded-full blur-3xl"
                animate={{
                    scale: [1.2, 1, 1.2],
                    opacity: [0.2, 0.4, 0.2],
                }}
                transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            />

            <div className="container mx-auto px-4 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
                    <motion.div
                        className="flex items-center justify-center lg:col-span-1"
                        initial={{ opacity: 0, x: -100 }}
                        animate={isInView ? { opacity: 1, x: 0 } : {}}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                    >
                        <motion.div
                            className="relative h-[355px] w-[240px] md:h-[415px] md:w-[280px]"
                            style={{ y: imageY, rotate: imageRotate }}
                        >
                            <motion.div
                                animate={{
                                    y: [0, -15, 0],
                                }}
                                transition={{
                                    duration: 4,
                                    repeat: Infinity,
                                    ease: "easeInOut",
                                }}
                            >
                                <motion.img
                                    src="/ginseng-plant-transparent.png"
                                    alt={t("about.home.title")}
                                    className="h-full w-full rounded-md object-contain drop-shadow-2xl"
                                    whileHover={{
                                        scale: 1.05,
                                        rotate: [0, 2, -2, 0],
                                        transition: { duration: 0.5 },
                                    }}
                                />
                            </motion.div>

                            <motion.div
                                className="absolute top-10 right-5"
                                animate={{
                                    y: [0, -20, 0],
                                    opacity: [0.5, 1, 0.5],
                                    scale: [1, 1.2, 1],
                                }}
                                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                            >
                                <Sparkles className="h-6 w-6 text-primary" />
                            </motion.div>
                            <motion.div
                                className="absolute bottom-20 left-5"
                                animate={{
                                    y: [0, -15, 0],
                                    opacity: [0.3, 0.8, 0.3],
                                    scale: [1, 1.3, 1],
                                }}
                                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                            >
                                <Sparkles className="h-5 w-5 text-primary" />
                            </motion.div>
                        </motion.div>
                    </motion.div>

                    <motion.div
                        className="space-y-6 lg:col-span-2"
                        variants={containerVariants}
                        initial="hidden"
                        animate={isInView ? "visible" : "hidden"}
                    >
                        <motion.p className="text-base md:text-lg text-primary font-semibold" variants={itemVariants}>
                            {t("about.home.subtitle")}
                        </motion.p>

                        <motion.h2 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight" variants={itemVariants}>
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_title") }} />
                        </motion.h2>

                        <motion.p className="text-lg md:text-xl text-muted-foreground max-w-3xl" variants={itemVariants}>
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_description") }} />
                        </motion.p>

                        <motion.div className="flex items-center gap-4" variants={itemVariants}>
                            <motion.div
                                whileHover={{ scale: 1.05, y: -3 }}
                                whileTap={{ scale: 0.95 }}
                                transition={{ type: "spring", stiffness: 400, damping: 17 }}
                            >
                                <Button
                                    onClick={() => navigate("/about")}
                                    className="bg-primary text-white px-6 py-3 text-lg shadow-lg hover:shadow-xl"
                                >
                                    {t("about.home.learnMore")}
                                </Button>
                            </motion.div>
                        </motion.div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default AboutUsSection;
