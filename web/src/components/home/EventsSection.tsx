import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { articlesApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Calendar } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { AnimatedEventCard } from "../article/AnimatedEventCard";
import { useSettings } from "@/contexts/SettingsContext";

const EventsSection = () => {
    const { t } = useTranslation();
    const refTitle = useRef(null);
    const inViewTitle = useInView(refTitle, { margin: "-50px" });
    const { getSettingValue, getSettingDescription } = useSettings();

    const { data: eventsData, isLoading } = useQuery({
        queryKey: ["articles", { page: 1, limit: 4 }],
        queryFn: () => articlesApi.getArticles({ page: 1, limit: 4 }),
    });

    const events = eventsData?.data?.articles || [];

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
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_event") }} />
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_event") }} />
                        </p>
                    </div>
                </motion.div>

                {isLoading ? (
                    <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-6">
                        {[1, 2, 3, 4].map((i) => (
                            <Card key={i} className="card-nature animate-pulse">
                                <div className="flex h-40">
                                    <div className="w-1/3 bg-muted"></div>
                                    <div className="w-2/3 p-4">
                                        <div className="h-3 bg-muted rounded mb-2 w-20"></div>
                                        <div className="h-4 bg-muted rounded mb-2"></div>
                                        <div className="h-4 bg-muted rounded mb-2 w-3/4"></div>
                                        <div className="h-3 bg-muted rounded w-1/2"></div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : events.length > 0 ? (
                    <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-6">
                        {events.map((article, index) => (
                            <AnimatedEventCard key={article.id} article={article} index={index} />
                        ))}
                    </div>
                ) : (
                    <motion.div
                        className="text-center py-16"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.6 }}
                    >
                        <motion.div
                            animate={{
                                rotate: [0, 10, -10, 0],
                                y: [0, -10, 0],
                            }}
                            transition={{
                                duration: 4,
                                repeat: Infinity,
                                ease: "easeInOut",
                            }}
                        >
                            <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        </motion.div>
                        <h3 className="text-xl font-semibold mb-2">{t("home.eventsSection.noEventTitle")}</h3>
                        <p className="text-muted-foreground">{t("home.eventsSection.noEventDesc")}</p>
                    </motion.div>
                )}

                {events.length > 0 && (
                    <motion.div
                        className="text-center mt-12"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{}}
                        transition={{ delay: 0.8, duration: 0.6 }}
                    >
                        <motion.div
                            whileHover={{ scale: 1.05, y: -3 }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 400, damping: 17 }}
                        >
                            <Button asChild size="lg" variant="outline" className="group">
                                <Link to="/articles" className="flex items-center">
                                    {t("home.eventsSection.viewAll")}
                                    <motion.div animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                                        <ArrowRight className="ml-2 h-5 w-5" />
                                    </motion.div>
                                </Link>
                            </Button>
                        </motion.div>
                    </motion.div>
                )}
            </div>
        </section>
    );
};

export default EventsSection;
