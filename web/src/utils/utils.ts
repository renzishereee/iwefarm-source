import { formatDistance, formatDistanceToNow, isValid } from "date-fns";
import { vi } from "date-fns/locale";

export const formatPrice = (price: number): string => {
    return new Intl.NumberFormat("vi-VN").format(price) + "\u00A0đ";
};
export const formatPoint = (point: number): string => {
    return new Intl.NumberFormat("vi-VN").format(point) + "\u00A0điểm";
};
export const formatDiscountPrice = (price: number): string => {
    if (price === null || price === undefined || Number.isNaN(price)) return "";
    let percentage = price;
    if (Math.abs(price) > 0 && Math.abs(price) < 1) {
        percentage = price * 100;
    }
    const rounded = Math.round(percentage * 100) / 100;
    const display = Number.isInteger(rounded) ? String(rounded) : String(rounded).replace(/\.0+$/, "");
    return `-${display}%`;
};
export const formatDate = (dateString: string): string => {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "";
    const offsetMs = 7 * 60 * 60 * 1000;
    const adjusted = new Date(d.getTime() - offsetMs);
    return adjusted.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};

export const formatDateTime = (dateString: string): string => {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "";
    const offsetMs = 7 * 60 * 60 * 1000;
    const adjusted = new Date(d.getTime() - offsetMs);
    const pad = (n: number) => n.toString().padStart(2, "0");
    const hour = pad(adjusted.getHours());
    const minute = pad(adjusted.getMinutes());
    const day = pad(adjusted.getDate());
    const month = pad(adjusted.getMonth() + 1);
    const year = adjusted.getFullYear();
    return `${hour}:${minute} ${day}/${month}/${year}`;
};

export const formatNumber = (num: number): string => {
    return num.toLocaleString("vi-VN");
};

export const formatNotificationTime = (dateString: string): string => {
    if (!dateString) return "";
    try {
        const notificationDate = new Date(dateString);
        if (!isValid(notificationDate)) return "";
        const localDate = new Date(notificationDate.getTime() - 7 * 60 * 60 * 1000);
        return formatDistanceToNow(localDate, {
            addSuffix: true,
            locale: vi,
        });
    } catch {
        return "";
    }
};
