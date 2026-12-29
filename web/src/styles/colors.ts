export const colors = {
    primary: "#10B981",
    primaryDark: "#059669",
    primaryLight: "#D1FAE5",
    primaryForeground: "#ffffff",

    success: "#16A34A",
    danger: "#DC2626",
    warning: "#F59E0B",
    info: "#2563EB",

    background: "#FFFFFF",
    muted: "#6B7280",
    border: "#E5E7EB",
    surface: "#F9FAFB",

    gradientPrimary: "linear-gradient(90deg, #34D399 0%, #059669 100%)",
};

export function hexToRgba(hex: string, alpha = 1) {
    const normalized = hex.replace("#", "");
    const bigint = parseInt(normalized, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default colors;
