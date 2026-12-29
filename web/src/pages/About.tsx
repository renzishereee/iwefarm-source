import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { TreePine, Leaf, Shield, Award, Users, MapPin, Phone, Mail, CheckCircle, Star, Truck, Heart } from "lucide-react";
import heroImage from "@/assets/hero-farm.jpg";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/contexts/SettingsContext";
import ContactSection from "@/components/home/ContactSection";

export default function AboutPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { getSettingValue, getSettingDescription } = useSettings();
    const features = [
        {
            icon: <TreePine className="h-8 w-8 text-green-600" />,
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_fea1") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_fea1") }} />,
        },
        {
            icon: <Shield className="h-8 w-8 text-blue-600" />,
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_fea2") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_fea2") }} />,
        },
        {
            icon: <Users className="h-8 w-8 text-purple-600" />,
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_fea3") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_fea3") }} />,
        },
        {
            icon: <Truck className="h-8 w-8 text-orange-600" />,
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_fea4") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_fea4") }} />,
        },
    ];

    const stats = [
        {
            label: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("stat1") }} />,
            value: <span dangerouslySetInnerHTML={{ __html: getSettingValue("stat1") }} />,
            icon: <Award className="h-5 w-5" />,
        },
        {
            label: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("stat2") }} />,
            value: <span dangerouslySetInnerHTML={{ __html: getSettingValue("stat2") }} />,
            icon: <TreePine className="h-5 w-5" />,
        },
        {
            label: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("stat3") }} />,
            value: <span dangerouslySetInnerHTML={{ __html: getSettingValue("stat3") }} />,
            icon: <Users className="h-5 w-5" />,
        },
        {
            label: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("stat4") }} />,
            value: <span dangerouslySetInnerHTML={{ __html: getSettingValue("stat4") }} />,
            icon: <Leaf className="h-5 w-5" />,
        },
    ];

    const values = [
        {
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_val1") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_val1") }} />,
            icon: <Star className="h-6 w-6 text-yellow-500" />,
        },
        {
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_val2") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_val2") }} />,
            icon: <Leaf className="h-6 w-6 text-green-500" />,
        },
        {
            title: <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_val3") }} />,
            description: <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_val3") }} />,
            icon: <Heart className="h-6 w-6 text-red-500" />,
        },
    ];

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <section className="relative py-20 px-4 overflow-hidden">
                <div className="absolute inset-0">
                    <img src={heroImage} alt="img" className="w-full h-full object-cover opacity-20" />
                    <div className="absolute inset-0 bg-gradient-primary opacity-30"></div>
                </div>
                <div className="container mx-auto text-center relative">
                    <h1 className="text-4xl md:text-6xl font-bold mb-6 text-gradient">{t("about.title")}</h1>
                    <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_us_desciption") }} />
                    </p>
                </div>
            </section>
            <div className="container mx-auto px-4 pb-20">
                <section className="py-16">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {stats.map((stat, index) => (
                            <Card key={`stat-${index}`} className="text-center hover:shadow-nature-md transition-smooth">
                                <CardContent className="p-6">
                                    <div className="flex justify-center mb-4 text-primary">{stat.icon}</div>
                                    <div className="text-3xl font-bold text-primary mb-2">{stat.value}</div>
                                    <div className="text-sm text-muted-foreground">{stat.label}</div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section className="py-16">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_why") }} />
                        </h2>
                        <p className="text-muted-foreground max-w-2xl mx-auto">
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_why") }} />
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {features.map((feature, index) => (
                            <Card key={`feature-${index}`} className="hover:shadow-nature-lg transition-smooth">
                                <CardHeader>
                                    <div className="flex items-center space-x-4">
                                        <div className="p-3 bg-gradient-subtle rounded-lg">{feature.icon}</div>
                                        <CardTitle className="text-xl">{feature.title}</CardTitle>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <CardDescription className="text-base leading-relaxed">{feature.description}</CardDescription>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section className="py-16">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_value") }} />
                        </h2>
                        <p className="text-muted-foreground max-w-2xl mx-auto">
                            <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_value") }} />
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {values.map((value, index) => (
                            <Card key={`value-${index}`} className="text-center hover:shadow-nature-md transition-smooth">
                                <CardHeader>
                                    <div className="flex justify-center mb-4">{value.icon}</div>
                                    <CardTitle className="text-xl">{value.title}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <CardDescription className="text-base leading-relaxed">{value.description}</CardDescription>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section className="py-16">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                        <Card className="hover:shadow-nature-lg transition-smooth">
                            <CardHeader>
                                <div className="flex items-center space-x-3 mb-4">
                                    <div className="p-2 bg-gradient-primary rounded-lg">
                                        <CheckCircle className="h-6 w-6 text-primary-foreground" />
                                    </div>
                                    <CardTitle className="text-2xl">
                                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_sec1") }} />
                                    </CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-muted-foreground leading-relaxed">
                                    <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_sec1") }} />
                                </p>
                            </CardContent>
                        </Card>

                        <Card className="hover:shadow-nature-lg transition-smooth">
                            <CardHeader>
                                <div className="flex items-center space-x-3 mb-4">
                                    <div className="p-2 bg-gradient-primary rounded-lg">
                                        <Star className="h-6 w-6 text-primary-foreground" />
                                    </div>
                                    <CardTitle className="text-2xl">
                                        <span dangerouslySetInnerHTML={{ __html: getSettingValue("about_page_sec2") }} />
                                    </CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-muted-foreground leading-relaxed">
                                    <span dangerouslySetInnerHTML={{ __html: getSettingDescription("about_page_sec2") }} />
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                <ContactSection />
            </div>
        </div>
    );
}
