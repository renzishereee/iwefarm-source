import { categoriesApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import CategoryCard from "../category/CategoryCard";
import Carousel from "react-multi-carousel";
import "react-multi-carousel/lib/styles.css";
import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useTranslation } from "react-i18next";
const CategoryList = () => {
    const { t } = useTranslation();

    const refTitle = useRef(null);
    const refCards = useRef(null);
    const inViewTitle = useInView(refTitle, { margin: "-50px" });
    const inViewCards = useInView(refCards, { margin: "-50px" });

    const { data, isLoading } = useQuery({
        queryKey: ["categories"],
        queryFn: () => categoriesApi.getCategories({ limit: 10000000, page: 1 }),
    });

    const responsive = {
        superLargeDesktop: {
            breakpoint: { max: 4000, min: 1600 },
            items: 10,
        },
        desktop: {
            breakpoint: { max: 1600, min: 1024 },
            items: 8,
        },
        tablet: {
            breakpoint: { max: 1024, min: 640 },
            items: 4,
        },
        mobile: {
            breakpoint: { max: 640, min: 0 },
            items: 2,
        },
    };

    return (
        <div className="container mx-auto">
            <div className="text-center w-full py-4">
                <motion.div
                    ref={refTitle}
                    initial={{ opacity: 0, y: 80 }}
                    animate={inViewTitle ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    style={{ height: "100%" }}
                >
                    <h2 className="text-3xl lg:text-4xl font-bold mb-4 py-8">{t("home.categoryList.title")}</h2>
                </motion.div>
                <motion.div
                    ref={refCards}
                    initial={{ opacity: 0, y: 80 }}
                    animate={inViewCards ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    style={{ height: "100%" }}
                >
                    <Carousel
                        responsive={responsive}
                        infinite={true}
                        arrows
                        showDots={false}
                        containerClass="py-2"
                        itemClass="px-2"
                        autoPlay={false}
                        keyBoardControl={true}
                    >
                        {isLoading
                            ? Array?.from({ length: 8 }).map((_, index) => (
                                  <div key={`skeleton-${index}`} className="flex flex-col items-center">
                                      <div className="w-24 h-24 rounded-full bg-gray-300 mb-2 animate-pulse"></div>
                                      <div className="h-4 w-16 bg-gray-300 rounded animate-pulse"></div>
                                  </div>
                              ))
                            : data?.data?.categories.map((category) => <CategoryCard key={category.id} category={category} />)}
                    </Carousel>
                </motion.div>
            </div>
        </div>
    );
};

export default CategoryList;
