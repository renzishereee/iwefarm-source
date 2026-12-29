import GardenCard from "@/components/garden/GardenCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import InfiniteScrollList from "@/components/ui/infinite-scroll-list";
import { apiClient } from "@/lib/api";
import { MapPin, Search } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useDebounce } from "@/hooks/use-debounce";

interface Garden {
    id: number;
    name: string;
    location: string;
    description?: string;
    image_url?: string;
    created_at: string;
}

export default function Gardens() {
    const { t } = useTranslation();
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 400);

    async function getProductsInfiniteQueryFn({ pageParam }) {
        const params: { page: number; limit: number; search?: string } = {
            page: pageParam,
            limit: 12,
        };
        if (debouncedSearch) params.search = debouncedSearch;
        const response = await apiClient.getGardens(params);
        return {
            data: response.data.gardens,
            pagination: response.data.pagination,
        };
    }

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <section className="relative py-12 px-4">
                <div className="absolute inset-0 bg-gradient-primary opacity-10"></div>
                <div className="container mx-auto text-center relative">
                    <div className="flex items-center justify-center gap-4 mb-6">
                        <div className="p-4 bg-gradient-primary rounded-full">
                            <MapPin className="h-8 w-8 text-primary-foreground" />
                        </div>
                        <h1 className="text-2xl md:text-4xl font-bold text-gradient m-0">{t("products.heroTitle")}</h1>
                    </div>
                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">{t("gardens.heroDesc")}</p>
                </div>
            </section>

            <div className="container mx-auto px-4 pb-20 mt-8">
                <div className="flex gap-6">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                        className="hidden lg:block w-72 flex-shrink-0"
                    >
                        <Card className="sticky top-20">
                            <CardContent className="space-y-4 p-4">
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 }}
                                    className="space-y-2"
                                >
                                    <label className="text-lg font-bold">{t("gardens.searchTitle")}</label>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder={t("gardens.searchPlaceholder")}
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            className="pl-10"
                                        />
                                    </div>
                                </motion.div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex-1">
                        <div className="lg:hidden mb-6">
                            <Card>
                                <CardContent className="p-4">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder={t("gardens.searchPlaceholder")}
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            className="pl-10"
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <InfiniteScrollList
                            queryKey={["gardens", debouncedSearch]}
                            queryFn={getProductsInfiniteQueryFn}
                            renderItem={(garden: Garden) => <GardenCard garden={garden} />}
                            getItemKey={(garden: Garden) => garden.id.toString()}
                            gridClassName="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8"
                        />
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
