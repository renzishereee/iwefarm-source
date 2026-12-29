import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Home, Mail, ArrowLeftCircle } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";

const NotFound = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const { getSettingValue } = useSettings();

    useEffect(() => {
        console.warn("404 - route not found:", location.pathname);
    }, [location.pathname]);

    return (
        <div className="min-h-screen bg-gradient-subtle flex items-center">
            <div className="container mx-auto px-4 py-16">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                    <div>
                        <h1 className="text-6xl font-extrabold text-gradient mb-4">404</h1>
                        <h2 className="text-2xl font-semibold mb-3">Trang bạn tìm kiếm không tồn tại</h2>
                        <p className="text-muted-foreground mb-6">
                            Có thể đường dẫn đã thay đổi hoặc trang đã bị xóa. Bạn có thể tìm kiếm nội dung hoặc quay về trang chủ.
                        </p>

                        <div className="flex gap-3">
                            <Button variant="outline" onClick={() => navigate(-1)}>
                                <ArrowLeftCircle className="h-4 w-4 mr-2" /> Quay lại
                            </Button>
                            <Button onClick={() => navigate("/")}>
                                <Home className="h-4 w-4 mr-2" /> Về trang chủ
                            </Button>
                        </div>

                        <div className="mt-8 text-sm text-muted-foreground">
                            <p>
                                Nếu bạn nghĩ đây là lỗi, vui lòng liên hệ với bộ phận hỗ trợ hoặc kiểm tra <strong>{location.pathname}</strong> để đảm
                                bảo đường dẫn đúng.
                            </p>
                        </div>
                    </div>

                    <div className="hidden lg:block">
                        <img src={getSettingValue("logo")} alt="Not found" className="max-w-screen max-h-screen object-contain" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NotFound;
