import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettings } from "@/contexts/SettingsContext";
import { motion, useInView } from "framer-motion";
import { Award, Leaf, Users } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

const FeaturesSection = () => {
    const refTitle = useRef(null);
    const refCards = useRef(null);
    const inViewTitle = useInView(refTitle, { margin: "-50px" });
    const inViewCards = useInView(refCards, { margin: "-50px" });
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

    const cardVariants = {
        hidden: { opacity: 0, y: 50, rotateX: -15 },
        visible: {
            opacity: 1,
            y: 0,
            rotateX: 0,
        },
    };

    return (
        <section className="py-20 bg-background">
            <div className="container mx-auto px-4">
                <motion.div
                    ref={refTitle}
                    initial={{ opacity: 0, y: 80 }}
                    animate={inViewTitle ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    style={{ height: "100%" }}
                >
                    <div className="text-center mb-16">
                        <h2 className="text-3xl lg:text-4xl font-bold mb-4">
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_fea_sec") }} />
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_fea_sec") }} />
                        </p>
                    </div>
                </motion.div>

                <motion.div
                    ref={refCards}
                    variants={containerVariants}
                    initial="hidden"
                    animate={inViewCards ? "visible" : "hidden"}
                    className="grid md:grid-cols-2 lg:grid-cols-3 gap-8"
                >
                    <motion.div variants={cardVariants}>
                        <motion.div
                            whileHover={{
                                y: -10,
                                rotateY: 5,
                                rotateX: 5,
                                transition: { duration: 0.3 },
                            }}
                            style={{ transformStyle: "preserve-3d" }}
                        >
                            <Card className="card-nature hover:shadow-nature-lg transition-smooth overflow-hidden">
                                <CardHeader>
                                    <motion.div
                                        className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center mb-4"
                                        whileHover={{
                                            scale: 1.2,
                                            rotate: 360,
                                            transition: { duration: 0.6 },
                                        }}
                                    >
                                        <Leaf className="h-6 w-6 text-primary-foreground" />
                                    </motion.div>
                                    <CardTitle>
                                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_fea_sec_1") }} />
                                    </CardTitle>
                                    <CardDescription>
                                        <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_fea_sec_1") }} />
                                    </CardDescription>
                                </CardHeader>
                            </Card>
                        </motion.div>
                    </motion.div>

                    <motion.div variants={cardVariants}>
                        <motion.div
                            whileHover={{
                                y: -10,
                                rotateY: 5,
                                rotateX: 5,
                                transition: { duration: 0.3 },
                            }}
                            style={{ transformStyle: "preserve-3d" }}
                        >
                            <Card className="card-nature hover:shadow-nature-lg transition-smooth overflow-hidden">
                                <CardHeader>
                                    <motion.div
                                        className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center mb-4"
                                        whileHover={{
                                            scale: 1.2,
                                            rotate: 360,
                                            transition: { duration: 0.6 },
                                        }}
                                    >
                                        <Users className="h-6 w-6 text-primary-foreground" />
                                    </motion.div>
                                    <CardTitle>
                                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_fea_sec_2") }} />
                                    </CardTitle>
                                    <CardDescription>
                                        <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_fea_sec_2") }} />
                                    </CardDescription>
                                </CardHeader>
                            </Card>
                        </motion.div>
                    </motion.div>

                    <motion.div variants={cardVariants}>
                        <motion.div
                            whileHover={{
                                y: -10,
                                rotateY: 5,
                                rotateX: 5,
                                transition: { duration: 0.3 },
                            }}
                            style={{ transformStyle: "preserve-3d" }}
                        >
                            <Card className="card-nature hover:shadow-nature-lg transition-smooth overflow-hidden">
                                <CardHeader>
                                    <motion.div
                                        className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center mb-4"
                                        whileHover={{
                                            scale: 1.2,
                                            rotate: 360,
                                            transition: { duration: 0.6 },
                                        }}
                                    >
                                        <Award className="h-6 w-6 text-primary-foreground" />
                                    </motion.div>
                                    <CardTitle>
                                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_fea_sec_3") }} />
                                    </CardTitle>
                                    <CardDescription>
                                        <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_fea_sec_3") }} />
                                    </CardDescription>
                                </CardHeader>
                            </Card>
                        </motion.div>
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
};

export default FeaturesSection;
