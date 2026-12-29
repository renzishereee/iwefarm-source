import DynamicSEO from "@/components/seo/DynamicSEO";
import { apiClient } from "@/lib/api";
import TradingFloor from "@/pages/TradingFloor";
import { useQuery } from "@tanstack/react-query";

const TradingFloorPage = () => {
    const page = "trading-floor";
    const currentURL = window.location.href;

    const { data: seo } = useQuery({
        queryKey: ["seo-settings", page],
        queryFn: () => apiClient.getSeoSettings({ page_name: page }),
        staleTime: 10 * 60 * 1000,
    });

    const seoData = seo?.data?.[0];

    return (
        <>
            <DynamicSEO
                title={seoData?.title}
                description={seoData?.meta_description}
                keywords={seoData?.meta_keywords}
                image={seoData?.meta_image}
                url={currentURL}
            />
            <TradingFloor />
        </>
    );
};

export default TradingFloorPage;
