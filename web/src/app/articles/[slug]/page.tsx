import DynamicSEO from "@/components/seo/DynamicSEO";
import { articlesApi } from "@/lib/api";
import ArticleDetails from "@/pages/ArticleDetails";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

const Page = () => {
    const { slug } = useParams();
    const currentURL = window.location.href;

    const { data: articleData } = useQuery({
        queryKey: ["article", slug],
        queryFn: () => articlesApi.getArticleBySlug(slug!),
        enabled: !!slug,
    });

    const article = articleData?.data;

    return (
        <>
            <DynamicSEO
                title={article?.title}
                description={article?.excerpt || article?.meta_description}
                keywords={article?.meta_keywords}
                image={article?.image_url || article?.meta_image}
                url={currentURL}
            />
            <ArticleDetails />
        </>
    );
};

export default Page;
