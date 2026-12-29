import DynamicSEO from "@/components/seo/DynamicSEO";
import { apiClient } from "@/lib/api";
import PrivacyPolicy from "@/pages/Terms/PrivacyPolicy";
import { useQuery } from "@tanstack/react-query";

const PrivacyPolicyPage = () => {
    const page = "privacy-policy";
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
            <PrivacyPolicy />
        </>
    );
};

export default PrivacyPolicyPage;
