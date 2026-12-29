import DynamicSEO from "@/components/seo/DynamicSEO";
import { gardensApi } from "@/lib/api";
import GardenDetails from "@/pages/GardenDetails";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

const GardenDetailsPage = () => {
    const { id } = useParams();
    const currentURL = window.location.href;

    const { data: gardenData } = useQuery({
        queryKey: ["garden", id],
        queryFn: () => gardensApi.getGarden(Number(id!)),
        enabled: !!id,
    });

    const garden = gardenData?.data;

    return (
        <>
            <DynamicSEO
                title={garden?.name}
                description={garden?.description || `Vườn cây ${garden?.name} tại ${garden?.location}`}
                keywords={`${garden?.name}, vườn cây, ${garden?.location}, iWE FARM`}
                image={garden?.images?.[0]?.url || garden?.image_url}
                url={currentURL}
            />
            <GardenDetails />
        </>
    );
};

export default GardenDetailsPage;
