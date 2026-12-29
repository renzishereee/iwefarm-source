import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Article } from "@/types/api";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Calendar, Clock, FileText, User } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export const AnimatedEventCard = ({ article, index }: { article: Article; index: number }) => {
    const { t } = useTranslation();
    const cardRef = useRef(null);
    const cardInView = useInView(cardRef, { margin: "-50px" });

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("vi-VN", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    return (
        <motion.div
            ref={cardRef}
            initial={{ opacity: 0, y: 80, rotateX: 20 }}
            animate={
                cardInView
                    ? {
                          opacity: 1,
                          y: 0,
                          rotateX: 0,
                          transition: {
                              duration: 0.8,
                              delay: index * 0.2,
                              ease: [0.25, 0.46, 0.45, 0.94],
                          },
                      }
                    : {}
            }
            style={{ height: "100%", perspective: 1000 }}
        >
            <motion.div
                whileHover={{
                    y: -10,
                    rotateY: 3,
                    scale: 1.02,
                    transition: { duration: 0.3 },
                }}
                style={{ transformStyle: "preserve-3d" }}
                className="h-full"
            >
                <Card className="card-nature hover:shadow-nature-lg transition-smooth overflow-hidden h-full group">
                    <div className="flex h-full">
                        <div className="w-1/3 relative overflow-hidden">
                            {article.image_url ? (
                                <motion.img
                                    src={article.image_url}
                                    alt={article.title}
                                    className="w-full h-full object-cover"
                                    whileHover={{ scale: 1.15 }}
                                    transition={{ duration: 0.6 }}
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-muted">
                                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }}>
                                        <FileText className="h-12 w-12 text-muted-foreground" />
                                    </motion.div>
                                </div>
                            )}
                            <motion.div
                                className="absolute top-3 left-3"
                                initial={{ x: -50, opacity: 0 }}
                                animate={cardInView ? { x: 0, opacity: 1 } : {}}
                                transition={{ delay: index * 0.2 + 0.3, duration: 0.5 }}
                            >
                                <Badge variant="secondary" className="bg-white/90 text-xs backdrop-blur-sm">
                                    <Calendar className="h-2.5 w-2.5 mr-1" />
                                    {t("home.eventsSection.eventBadge")}
                                </Badge>
                            </motion.div>

                            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-green-50/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        </div>

                        <div className="w-2/3 flex flex-col bg-green-50/50 group-hover:bg-green-50/70 transition-colors">
                            <CardHeader className="pb-3 flex-1">
                                <motion.div
                                    className="flex items-center mb-2"
                                    initial={{ x: 50, opacity: 0 }}
                                    animate={cardInView ? { x: 0, opacity: 1 } : {}}
                                    transition={{ delay: index * 0.2 + 0.4, duration: 0.5 }}
                                >
                                    <div className="flex items-center text-xs text-muted-foreground">
                                        <Clock className="h-2.5 w-2.5 mr-1" />
                                        {formatDate(article.published_at)}
                                    </div>
                                </motion.div>
                                <motion.div
                                    initial={{ x: 50, opacity: 0 }}
                                    animate={cardInView ? { x: 0, opacity: 1 } : {}}
                                    transition={{ delay: index * 0.2 + 0.5, duration: 0.5 }}
                                >
                                    <CardTitle className="line-clamp-2 text-base font-semibold group-hover:text-primary transition-smooth leading-tight">
                                        {article.title}
                                    </CardTitle>
                                </motion.div>
                                <motion.div
                                    initial={{ x: 50, opacity: 0 }}
                                    animate={cardInView ? { x: 0, opacity: 1 } : {}}
                                    transition={{ delay: index * 0.2 + 0.6, duration: 0.5 }}
                                >
                                    <CardDescription className="line-clamp-2 text-sm leading-relaxed">{article.excerpt}</CardDescription>
                                </motion.div>
                            </CardHeader>

                            <CardContent className="pt-0 pb-4">
                                <motion.div
                                    className="flex items-center justify-between"
                                    initial={{ x: 50, opacity: 0 }}
                                    animate={cardInView ? { x: 0, opacity: 1 } : {}}
                                    transition={{ delay: index * 0.2 + 0.7, duration: 0.5 }}
                                >
                                    <div className="flex items-center text-xs text-muted-foreground">
                                        <User className="h-2.5 w-2.5 mr-1" />
                                        {article.author_name}
                                    </div>
                                    <motion.div whileHover={{ x: 5 }} whileTap={{ scale: 0.95 }}>
                                        <Link to={`/articles/${article.slug}`} className="flex items-center">
                                            <Button variant="ghost" size="sm" className="p-1 h-auto text-primary">
                                                {t("articles.readMore")}
                                                <motion.div animate={{ x: [0, 3, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
                                                    <ArrowRight className="ml-1 h-2.5 w-2.5" />
                                                </motion.div>
                                            </Button>
                                        </Link>
                                    </motion.div>
                                </motion.div>
                            </CardContent>
                        </div>
                    </div>
                </Card>
            </motion.div>
        </motion.div>
    );
};
