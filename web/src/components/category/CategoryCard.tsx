import React from "react";
import { useNavigate } from "react-router-dom";
import { categoryName } from "@/lib/productName";

const CategoryCard = ({ category }) => {
    const navigate = useNavigate();
    const handleClick = () => {
        navigate(`/products?category=${category.id}`);
    };
    return (
        <div className="flex flex-col items-center justify-center cursor-pointer" onClick={handleClick}>
            <div className="w-24 h-24 rounded-full bg-gradient-primary flex items-center justify-center shadow-lg mb-2 hover:scale-105 transition overflow-hidden">
                <img src={category.image_url} alt={categoryName(category)} className="w-full h-full object-cover rounded-full" />
            </div>
            <h3 className="text-base font-semibold text-center mt-1">{categoryName(category)}</h3>
        </div>
    );
};

export default CategoryCard;
