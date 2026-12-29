import DynamicSEO from "@/components/seo/DynamicSEO";
import { productsApi } from "@/lib/api";
import ProductGinsengDetails from "@/pages/ProductGinsengDetails";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

const ProductGinsengDetailsPage = () => {
    const { slug } = useParams();
    const currentURL = window.location.href;

    const { data: productData } = useQuery({
        queryKey: ["product", slug],
        queryFn: () => productsApi.getProcessedGinsengProductById(slug!),
        enabled: !!slug,
    });

    const product = productData?.data;

    return (
        <>
            <DynamicSEO
                title={product?.name}
                description={product?.description || product?.short_description}
                keywords={product?.meta_keywords || `${product?.name}, cây trái, iWE FARM`}
                image={product?.images?.[0]?.url || product?.image_url}
                url={currentURL}
            />
            <ProductGinsengDetails />
        </>
    );
};

export default ProductGinsengDetailsPage;
