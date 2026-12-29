import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ReactNode, useRef } from "react";

function ProductSlider({ items, renderItem, autoplay = true }) {
    const swiperRef = useRef<any>(null);

    return (
        <div className="relative">
            <button
                type="button"
                aria-label="Previous"
                className="absolute top-1/2 left-2 -translate-y-1/2 z-10 bg-primary text-primary-foreground rounded-full shadow-lg w-10 h-10 flex items-center justify-center hover:bg-primary-dark transition-all"
                onClick={() => swiperRef.current?.slidePrev()}
            >
                <ChevronLeft size={24} />
            </button>
            <button
                type="button"
                aria-label="Next"
                className="absolute top-1/2 right-2 -translate-y-1/2 z-10 bg-primary text-primary-foreground rounded-full shadow-lg w-10 h-10 flex items-center justify-center hover:bg-primary-dark transition-all"
                onClick={() => swiperRef.current?.slideNext()}
            >
                <ChevronRight size={24} />
            </button>

            <Swiper
                modules={[Pagination, Autoplay]}
                spaceBetween={32}
                slidesPerView={1}
                loop={true}
                pagination={{ clickable: true }}
                autoplay={
                    autoplay
                        ? {
                              delay: 3000,
                              disableOnInteraction: false,
                          }
                        : false
                }
                breakpoints={{
                    640: { slidesPerView: 2, spaceBetween: 24 },
                    768: { slidesPerView: 2, spaceBetween: 24 },
                    1024: { slidesPerView: 3, spaceBetween: 32 },
                    1280: { slidesPerView: 4, spaceBetween: 32 },
                }}
                className="product-swiper pb-12"
                onSwiper={(swiper) => {
                    swiperRef.current = swiper;
                }}
            >
                {Array.isArray(items) && items.map((item, index) => <SwiperSlide key={item?.id ?? `slider-item-${index}`}>{renderItem(item)}</SwiperSlide>)}
            </Swiper>
        </div>
    );
}

export default ProductSlider;
