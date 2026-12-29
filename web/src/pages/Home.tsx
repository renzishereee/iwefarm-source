import AboutUsSection from "@/components/home/AboutUsSection";
import ContactSection from "@/components/home/ContactSection";
import CTASection from "@/components/home/CTASection";
import EventsSection from "@/components/home/EventsSection";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import FeaturesSection from "@/components/home/FeaturesSection";
import { FreeTreeCampaignPopup } from "@/components/home/FreeTreeCampaignPopup";
import HeroSection from "@/components/home/HeroSection";

const Home = () => {
    return (
        <div className="min-h-screen">
            <FreeTreeCampaignPopup />
            <HeroSection />

            <AboutUsSection />

            <FeaturesSection />
            <EventsSection />

            <ContactSection />

            <CTASection />
        </div>
    );
};

export default Home;
