import { Helmet } from "react-helmet-async";
import { useSettings } from "@/contexts/SettingsContext";

interface DynamicSEOProps {
    title?: string;
    description?: string;
    keywords?: string;
    image?: string;
    url?: string;
    siteName?: string;
    favicon?: string;
}

export default function DynamicSEO({ title, description, keywords, image, url, siteName, favicon }: DynamicSEOProps) {
    const { getSettingValue } = useSettings();

    const SEO_DEFAULTS = {
        title: "iWE FARM — Sâm Ngọc Linh chuẩn Gen, minh bạch nguồn gốc",
        description:
            "Minh bạch tuyệt đối về nguồn gốc và chuẩn Gen Sâm Ngọc Linh. Mua, trồng, chăm sóc và theo dõi cây sâm thật tại nông trại iWE FARM.",
        image: "https://iwefarm.com.vn/logo_1024.png",
        siteName: "iWE FARM",
    };

    const defaultTitle = title || import.meta.env.VITE_SEO_TITLE || SEO_DEFAULTS.title;
    const defaultDescription = description || import.meta.env.VITE_SEO_DESCRIPTION || SEO_DEFAULTS.description;
    const defaultKeywords = keywords || "Sâm Ngọc Linh, iWE FARM, trồng sâm, chăm sóc cây sâm, sâm chuẩn gen, nông trại sâm";
    const defaultImage = image || import.meta.env.VITE_SEO_IMAGE || SEO_DEFAULTS.image;
    const defaultSiteName = siteName || import.meta.env.VITE_SEO_SITE_NAME || SEO_DEFAULTS.siteName;
    const defaultFavicon = favicon || getSettingValue("favicon") || "/logo_512.png";
    const currentURL =
        url ||
        (typeof window !== "undefined" ? window.location.href : import.meta.env.VITE_URL) ||
        "https://iwefarm.com.vn/";

    return (
        <Helmet>
            <link rel="icon" type="image/png" href={defaultFavicon} />
            <link rel="shortcut icon" href={defaultFavicon} />
            <link rel="apple-touch-icon" href={defaultFavicon} />

            <title>{defaultTitle}</title>
            <meta name="description" content={defaultDescription} />
            <meta name="keywords" content={defaultKeywords} />
            <meta name="robots" content="index, follow, max-snippet:-1, max-video-preview:-1, max-image-preview:large" />

            <meta name="application-name" content={defaultSiteName} />
            <meta property="og:site_name" content={defaultSiteName} />

            <meta property="og:title" content={defaultTitle} />
            <meta property="og:description" content={defaultDescription} />
            <meta property="og:image" content={defaultImage} />
            <meta property="og:type" content="website" />
            <meta property="og:url" content={currentURL} />

            <meta name="twitter:title" content={defaultTitle} />
            <meta name="twitter:description" content={defaultDescription} />
            <meta name="twitter:image" content={defaultImage} />
            <meta name="twitter:card" content="summary_large_image" />

            <link rel="canonical" href={currentURL} />
        </Helmet>
    );
}
