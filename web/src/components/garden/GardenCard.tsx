import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useInView, motion } from "framer-motion";
import { Calendar, Eye, MapPin, TreePine } from "lucide-react";
import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const GardenCard = ({ garden }) => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const cardRef = useRef(null);
    const cardInView = useInView(cardRef, { margin: "-50px" });

    return (
        <motion.div
            ref={cardRef}
            initial={{ opacity: 0, y: 80 }}
            animate={cardInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, ease: "easeOut" }}
            style={{ height: "100%" }}
        >
            <Card
                key={garden.id}
                className="garden-card hover:shadow-nature-lg transition-smooth cursor-pointer group overflow-hidden"
                onClick={() => navigate(`/gardens/${garden.id}`)}
            >
                <div className="aspect-square relative overflow-hidden">
                    <div className="w-full h-full bg-gradient-primary flex items-center justify-center group-hover:scale-105 transition-smooth">
                        {garden.image_url ? (
                            <img src={garden.image_url} alt={garden.name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="text-center text-primary-foreground">
                                <TreePine className="h-16 w-16 mx-auto mb-2" />
                                <p className="text-sm font-medium">{t("gardens.imagePlaceholder", { name: garden.name })}</p>
                            </div>
                        )}
                    </div>
                </div>

                <CardContent className="p-2">
                    <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-md group-hover:text-primary leading-snug line-clamp-2 min-h-[2lh]">{garden.name}</h3>
                    </div>
                    {garden.description && <CardDescription className="line-clamp-2 min-h-[2lh] mb-2">{garden.description}</CardDescription>}

                    <Button
                        className="w-full bg-gradient-primary hover:shadow-nature-md"
                        onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/gardens/${garden.id}`);
                        }}
                    >
                        <Eye className="mr-2 h-4 w-4" />
                        {t("gardens.viewDetail")}
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default GardenCard;
