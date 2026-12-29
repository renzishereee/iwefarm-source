import { Package } from "lucide-react";

export const ProductImage = ({ product, size = "md", className = "" }) => {
    const sizeClasses = {
        sm: "w-8 h-8",
        md: "w-16 h-16",
        lg: "w-20 h-20",
    };

    return (
        <div className={`${sizeClasses[size]} bg-gray-200 rounded-lg overflow-hidden ${className}`}>
            {product?.images?.length > 0 ? (
                <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover rounded-lg border" />
            ) : (
                <div className="w-full h-full flex items-center justify-center">
                    <Package className="h-8 w-8 text-gray-400" />
                </div>
            )}
        </div>
    );
};
