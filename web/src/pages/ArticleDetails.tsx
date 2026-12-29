import { AnimatedEventCard } from "@/components/article/AnimatedEventCard";
import ArticleGallery from "@/components/article/ArticleGallery";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { articlesApi } from "@/lib/api";
import purify from "../lib/sanitize";
import { formatDateTime } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, Calendar, FileText, Share2, User } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";

const ArticleDetails = () => {
    const { slug } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const refTitle = useRef(null);

    const {
        data: articleData,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["article", slug],
        queryFn: () => articlesApi.getArticleBySlug(slug!),
        enabled: !!slug,
    });

    const article = articleData?.data;

    const { data: eventsData, isLoading: eventsLoading } = useQuery({
        queryKey: ["articles", { page: 1, limit: 4 }],
        queryFn: () => articlesApi.getArticles({ page: 1, limit: 4 }),
    });

    const events = eventsData?.data?.articles || [];

    const handleShare = async () => {
        if (navigator.share && article) {
            try {
                await navigator.share({
                    title: article.title,
                    text: article.excerpt,
                    url: window.location.href,
                });
            } catch (error) {
                console.log("Error sharing:", error);
            }
        } else {
            navigator.clipboard.writeText(window.location.href);
            alert(t("articleDetails.shareSuccess"));
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gradient-secondary">
                <div className="container mx-auto px-4 py-8">
                    <div className="mx-auto">
                        <Skeleton className="h-10 w-32 mb-6" />
                        <Card className="card-nature">
                            <div className="aspect-video bg-muted rounded-t-lg"></div>
                            <CardHeader>
                                <Skeleton className="h-6 w-20 mb-4" />
                                <Skeleton className="h-8 w-full mb-2" />
                                <Skeleton className="h-8 w-3/4 mb-4" />
                                <div className="flex gap-4">
                                    <Skeleton className="h-5 w-32" />
                                    <Skeleton className="h-5 w-24" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-4 w-full mb-2" />
                                <Skeleton className="h-4 w-full mb-2" />
                                <Skeleton className="h-4 w-3/4 mb-4" />
                                <Skeleton className="h-32 w-full" />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !article) {
        return (
            <div className="min-h-screen bg-gradient-secondary">
                <div className="container mx-auto px-4 py-8">
                    <div className="mx-auto">
                        <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            {t("articleDetails.backButton")}
                        </Button>

                        <Alert variant="destructive">
                            <FileText className="h-4 w-4" />
                            <AlertDescription>{t("articleDetails.errorTitle")}</AlertDescription>
                        </Alert>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-secondary">
            <div className="container mx-auto px-4 py-8">
                <div className="mx-auto">
                    <Button variant="outline" onClick={() => navigate(-1)} className="mb-6">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        {t("articleDetails.backButton")}
                    </Button>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                        <Card className="card-nature overflow-hidden ">
                            {article.image_url && (
                                <div className="w-full relative overflow-hidden rounded-b-[50%]">
                                    <img
                                        src={article.image_url}
                                        alt={article.title}
                                        className="w-full h-80 object-cover rounded-t-lg rounded-b-[50%] shadow-lg"
                                    />
                                    <div className="absolute inset-0 bg-black/40 rounded-t-lg rounded-b-[50%]"></div>
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none rounded-b-[50%]">
                                        <CardTitle className="text-2xl lg:text-3xl font-bold text-white text-center px-6 drop-shadow-lg">
                                            {article.title}
                                        </CardTitle>
                                    </div>
                                </div>
                            )}

                            <CardHeader className="pb-6">
                                <div className="flex flex-col items-end gap-2 text-sm text-right">
                                    <p className="text-lg font-bold w-full text-center mx-auto">{article.excerpt}</p>
                                    <div className="flex items-center justify-end text-muted-foreground">
                                        <Calendar className="h-4 w-4 mr-2" />
                                        {formatDateTime(article.published_at)}
                                    </div>
                                    <div className="flex items-center text-muted-foreground justify-end">
                                        <User className="h-4 w-4 mr-2" />
                                        {t("articleDetails.author", { author: article.author_name })}
                                    </div>
                                </div>

                                <div className="flex gap-2 mt-4">
                                    <Button variant="outline" size="sm" onClick={handleShare}>
                                        <Share2 className="h-4 w-4 mr-2" />
                                        {t("articleDetails.share")}
                                    </Button>
                                </div>
                            </CardHeader>

                            <CardContent className="prose prose-lg max-w-none">
                                <div className="article-content" dangerouslySetInnerHTML={{ __html: purify(article.content) }} />
                                <ArticleGallery media={article.media || []} />
                            </CardContent>
                        </Card>

                        <div className="mt-8 text-center">
                            <Button asChild variant="outline" size="lg">
                                <a href="/articles">{t("articleDetails.viewMoreArticles")}</a>
                            </Button>
                        </div>
                    </motion.div>
                </div>
            </div>
            <section className="py-20 bg-background">
                <div className="container mx-auto px-4">
                    {eventsLoading ? (
                        <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-6">
                            {[1, 2].map((i) => (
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
                </div>
            </section>
        </div>
    );
};

export default ArticleDetails;
