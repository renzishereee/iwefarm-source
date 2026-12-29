import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/contexts/SettingsContext";
import { useDebounce } from "@/hooks/use-debounce";
import { articlesApi, categoriesApi } from "@/lib/api";
import { categoryName } from "@/lib/productName";
import { formatDate } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Calendar, FileText, ImageIcon, Search, Tag, User } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

const ArticleCard = ({ article }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Card
                className="card-nature hover:shadow-nature-lg transition-smooth cursor-pointer h-full flex flex-col overflow-hidden group"
                onClick={() => navigate(`/articles/${article.slug}`)}
            >
                <div className="aspect-[4/3] relative overflow-hidden">
                    {article.image_url ? (
                        <img
                            src={article.image_url}
                            alt={article.title}
                            className="w-full h-full object-contain group-hover:scale-110 transition-smooth"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-muted">
                            <ImageIcon className="h-16 w-16 text-muted-foreground" />
                        </div>
                    )}
                    <div className="absolute top-3 left-3">
                        <Badge variant="secondary" className="bg-white/95 text-primary font-medium">
                            <FileText className="h-3 w-3 mr-1" />
                            {article.category_name}
                        </Badge>
                    </div>
                </div>

                <CardContent className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center text-sm text-muted-foreground mb-2">
                        <Calendar className="h-3 w-3 mr-1" />
                        {formatDate(article.published_at)}
                    </div>

                    <h3 className="font-bold text-md line-clamp-2 mb-2 group-hover:text-primary transition-smooth">{article.title}</h3>

                    <p className="text-muted-foreground text-xs line-clamp-3 mb-4 flex-1">{article.excerpt}</p>

                    <div className="flex items-center justify-between mt-auto">
                        <div className="flex items-center text-xs text-muted-foreground">
                            <User className="h-3 w-3 mr-1" />
                            {article.author_name}
                        </div>
                        <Button variant="ghost" size="sm" className="p-1 h-auto text-primary">
                            {t("articles.readMore")}
                            <ArrowRight className="ml-1 h-3 w-3" />
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

const Articles = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();

    const categoryParam = searchParams.get("category");
    const searchParam = searchParams.get("search");
    const pageParam = searchParams.get("page");

    const selectedCategory = categoryParam ? Number(categoryParam) : null;
    const currentPage = pageParam ? Number(pageParam) : 1;

    const [search, setSearch] = useState(searchParam || "");

    const debouncedSearch = useDebounce(search, 500);
    const { getSettingValue, getSettingDescription } = useSettings();

    const {
        data: categoriesData,
        isLoading: categoriesLoading,
        error: categoriesError,
    } = useQuery({
        queryKey: ["categories"],
        queryFn: () => categoriesApi.getCategories({ page: 1, limit: 100000 }),
    });

    useEffect(() => {
        if (debouncedSearch !== (searchParam || "")) {
            const params = new URLSearchParams(searchParams);
            if (debouncedSearch) {
                params.set("search", debouncedSearch);
            } else {
                params.delete("search");
            }
            params.delete("page");
            setSearchParams(params);
        }
    }, [debouncedSearch, searchParam, searchParams, setSearchParams]);

    const {
        data: articlesData,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["articles", { page: currentPage, search: debouncedSearch, category: selectedCategory, limit: 12 }],
        queryFn: () =>
            articlesApi.getArticles({
                page: currentPage,
                limit: 12,
                search: debouncedSearch || undefined,
                category_id: selectedCategory || undefined,
            }),
        staleTime: 2 * 60 * 1000,
    });

    const articles = articlesData?.data?.articles || [];
    const categories = categoriesData?.data?.categories || [];
    const pagination = articlesData?.data?.pagination;

    const handlePageChange = (page: number) => {
        const params = new URLSearchParams(searchParams);
        if (page > 1) {
            params.set("page", page.toString());
        } else {
            params.delete("page");
        }
        setSearchParams(params);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleCategoryChange = (categoryId: number | null) => {
        const params = new URLSearchParams(searchParams);
        if (categoryId) {
            params.set("category", categoryId.toString());
        } else {
            params.delete("category");
        }
        params.delete("page");
        setSearchParams(params);
    };

    const renderPagination = () => {
        if (!pagination || pagination.totalPages <= 1) return null;

        const pages = [];
        const currentPageNum = pagination.currentPage;
        const totalPages = pagination.totalPages;

        if (currentPageNum > 1) {
            pages.push(
                <Button
                    key="prev"
                    variant="outline"
                    onClick={() => handlePageChange(currentPageNum - 1)}
                    className="mr-2 border-gray-300 text-gray-600 hover:bg-gray-50"
                >
                    Trước
                </Button>
            );
        }

        for (let i = Math.max(1, currentPageNum - 2); i <= Math.min(totalPages, currentPageNum + 2); i++) {
            pages.push(
                <Button
                    key={i}
                    variant={i === currentPageNum ? "default" : "outline"}
                    onClick={() => handlePageChange(i)}
                    className={`mr-2 ${
                        i === currentPageNum
                            ? "bg-green-600 border-green-600 text-white hover:bg-green-700"
                            : "border-gray-300 text-gray-600 hover:bg-gray-50"
                    }`}
                >
                    {i}
                </Button>
            );
        }

        if (currentPageNum < totalPages) {
            pages.push(
                <Button
                    key="next"
                    variant="outline"
                    onClick={() => handlePageChange(currentPageNum + 1)}
                    className="border-gray-300 text-gray-600 hover:bg-gray-50"
                >
                    Tiếp
                </Button>
            );
        }

        return <div className="flex justify-center items-center mt-8">{pages}</div>;
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto px-4 py-8">
                <div className="text-center mb-8">
                    <h1 className="text-3xl lg:text-4xl font-bold mb-4 text-gray-800">
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("home_event") }} />
                    </h1>
                    <p className="text-lg text-gray-600 max-w-4xl mx-auto">
                        <span dangerouslySetInnerHTML={{ __html: getSettingDescription("home_event") }} />
                    </p>
                </div>

                <div className="flex flex-col lg:flex-row gap-8">
                    <div className="flex-1 lg:order-1">
                        {isLoading && (
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {[...Array(9)].map((_, i) => (
                                    <Card key={i} className="overflow-hidden">
                                        <div className="aspect-[4/3] bg-gray-200 animate-pulse"></div>
                                        <CardContent className="p-4">
                                            <Skeleton className="h-4 w-20 mb-2" />
                                            <Skeleton className="h-6 w-full mb-2" />
                                            <Skeleton className="h-4 w-full mb-1" />
                                            <Skeleton className="h-4 w-3/4 mb-4" />
                                            <div className="flex justify-between items-center">
                                                <Skeleton className="h-4 w-1/3" />
                                                <Skeleton className="h-4 w-16" />
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}

                        {error && (
                            <div className="text-center py-16">
                                <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-xl font-semibold mb-2 text-gray-800">{t("articles.errorTitle")}</h3>
                                <p className="text-gray-600">{t("articles.errorMessage")}</p>
                            </div>
                        )}

                        {!isLoading && !error && articles.length === 0 && (
                            <div className="text-center py-16">
                                <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                <h3 className="text-xl font-semibold mb-2 text-gray-800">
                                    {search ? t("articles.noSearchResults") : t("articles.noArticlesTitle")}
                                </h3>
                                <p className="text-gray-600">
                                    {search ? t("articles.noSearchMessage", { search }) : t("articles.noArticlesMessage")}
                                </p>
                            </div>
                        )}

                        {!isLoading && !error && articles.length > 0 && (
                            <>
                                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {articles.map((article) => (
                                        <ArticleCard key={article.id} article={article} />
                                    ))}
                                </div>

                                {renderPagination()}

                                {pagination && (
                                    <div className="text-center text-sm text-gray-500 mt-6">
                                        {t("articles.showingResults", { count: articles.length, total: pagination.totalItems })}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div className="w-full lg:w-80 lg:order-2 space-y-6">
                        <Card className="shadow-sm border-gray-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg font-bold text-gray-800">{t("articles.search")}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                                    <Input
                                        type="search"
                                        placeholder={t("articles.searchPlaceholder")}
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-12 py-3 text-base border-gray-200 rounded-lg shadow-sm"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="shadow-sm border-gray-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                    <Tag className="h-5 w-5 text-green-600" />
                                    {t("articles.categories")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-1">
                                {categoriesLoading && (
                                    <div className="space-y-2">
                                        {[...Array(5)].map((_, i) => (
                                            <Skeleton key={i} className="h-8 w-full" />
                                        ))}
                                    </div>
                                )}

                                {!categoriesLoading && (
                                    <>
                                        <label className="flex items-center space-x-3 p-2 rounded hover:bg-gray-50 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedCategory === null}
                                                onChange={() => handleCategoryChange(null)}
                                                className="rounded border-gray-300"
                                            />
                                            <span className="text-sm font-medium text-gray-700">{t("articles.allCategories")}</span>
                                        </label>

                                        {categories.map((category) => (
                                            <label
                                                key={category.id}
                                                className="flex items-center space-x-3 p-2 rounded hover:bg-gray-50 cursor-pointer"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedCategory === category.id}
                                                    onChange={() => handleCategoryChange(category.id)}
                                                    className="rounded border-gray-300"
                                                />
                                                <span className="text-sm text-gray-700">{categoryName(category)}</span>
                                            </label>
                                        ))}
                                    </>
                                )}

                                {categoriesError && <div className="text-sm text-gray-500 text-center py-4">{t("articles.categoriesError")}</div>}
                            </CardContent>
                        </Card>

                        <Card className="shadow-sm border-gray-200">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg font-bold text-gray-800">{t("articles.recentArticles")}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {articles.slice(0, 3).map((article) => (
                                    <div
                                        key={article.id}
                                        className="flex gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded -m-2 transition-colors"
                                        onClick={() => navigate(`/articles/${article.slug}`)}
                                    >
                                        <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 ">
                                            {article.image_url ? (
                                                <img
                                                    src={article.image_url}
                                                    alt={article.title}
                                                    className="w-full h-full object-contain border rounded-lg"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <ImageIcon className="h-6 w-6 text-gray-400" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs text-gray-500 mb-1">
                                                {new Date(article.published_at).toLocaleDateString("vi-VN")}
                                            </div>
                                            <h4 className="text-xs font-medium text-gray-800 line-clamp-2 leading-tight">{article.title}</h4>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default Articles;
