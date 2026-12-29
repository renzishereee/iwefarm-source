import { apiClient } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { motion, useScroll, useTransform } from "framer-motion";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSettings } from "@/contexts/SettingsContext";
import SwiperCore from "swiper";
import "swiper/css";
import { Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

const HeroSection = () => {
    SwiperCore.use([Autoplay]);
    const { t } = useTranslation();
    const { getSettingValue } = useSettings();
    const navigate = useNavigate();
    const { scrollY } = useScroll();
    const y = useTransform(scrollY, [0, 500], [0, 150]);
    const opacity = useTransform(scrollY, [0, 400], [1, 0]);

    const { data: banner, isLoading } = useQuery({
        queryKey: ["banners"],
        queryFn: () => apiClient.getBanners({ page: 1, limit: 6, is_active: true }),
    });
    const banners = banner?.data?.filter((b) => b.is_active) || [];
    const [current, setCurrent] = useState(0);

    return (
        <section className="relative overflow-hidden container mx-auto w-full">
            <motion.div className="w-full" style={{ y, opacity }}>
                {isLoading || banners.length === 0 ? (
                    <motion.div
                        className="w-full h-full flex items-center justify-center bg-gray-200"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                    />
                ) : (
                    <Swiper
                        slidesPerView={1}
                        loop={true}
                        autoplay={{ delay: 3600, disableOnInteraction: true }}
                        onSlideChange={(swiper) => setCurrent(swiper.realIndex)}
                        className="w-full h-full"
                    >
                        {banners.map((banner, idx) => (
                            <SwiperSlide key={banner.id || idx}>
                                <div className="relative w-full flex items-center justify-center">
                                    <motion.img
                                        src={banner.image_url}
                                        alt={banner.title || "Banner"}
                                        className="w-full object-contain object-center rounded-lg"
                                        initial={{ scale: 1.02, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ duration: 1.2, ease: "easeOut" }}
                                    />

                                    <motion.div
                                        className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent rounded-lg"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.8 }}
                                    />
                                </div>
                            </SwiperSlide>
                        ))}
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                            {banners.map((_, idx) => (
                                <motion.button
                                    key={idx}
                                    className={`w-3 h-3 rounded-full transition-all duration-300`}
                                    animate={{
                                        scale: idx === current ? 1.5 : 1,
                                        backgroundColor: idx === current ? "#ffffff" : "rgba(255,255,255,0.4)",
                                    }}
                                    whileHover={{ scale: 1.3 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={() => setCurrent(idx)}
                                    aria-label={`Go to slide ${idx + 1}`}
                                />
                            ))}
                        </div>
                    </Swiper>
                )}
            </motion.div>
        </section>
    );
};

export default HeroSection;
