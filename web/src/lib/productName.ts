import i18n from "@/i18n";

type Nameable = {
  name?: string | null;
  name_en?: string | null;
  description?: string | null;
  description_en?: string | null;
  tag?: string | null;
  tag_en?: string | null;
} | null | undefined;

const isEn = () => i18n.language?.toLowerCase().startsWith("en");

export const productName = (p: Nameable): string => {
  const en = p?.name_en?.trim();
  if (en && isEn()) return en;
  return p?.name ?? "";
};

export const productDescription = (p: Nameable): string => {
  const en = p?.description_en?.trim();
  if (en && isEn()) return en;
  return p?.description ?? "";
};

export const productTag = (p: Nameable): string => {
  const en = p?.tag_en?.trim();
  if (en && isEn()) return en;
  return p?.tag ?? "";
};

export const categoryName = (c: Nameable): string => {
  const en = c?.name_en?.trim();
  if (en && isEn()) return en;
  return c?.name ?? "";
};

export const localizedName = (o: Nameable): string => {
  const en = o?.name_en?.trim();
  if (en && isEn()) return en;
  return o?.name ?? "";
};

const PLANT_STATUS_KEYS: Record<string, string> = {
  "cây khỏe": "healthy",
  "cây đang ra hoa": "flowering",
  "cây đã thu hoạch": "harvested",
};

export const plantStatusLabel = (status?: string | null): string => {
  const raw = (status ?? "").trim();
  if (!raw || !isEn()) return raw;
  const key = PLANT_STATUS_KEYS[raw.toLowerCase()];
  return key ? i18n.t(`plantStatus.${key}`) : raw;
};

const RANK_NAMES_EN: Record<string, string> = {
  "đồng": "Bronze",
  "bạc": "Silver",
  "vàng": "Gold",
  "bạch kim": "Platinum",
  "kim cương": "Diamond",
  "hồng ngọc": "Ruby",
  "lam ngọc": "Sapphire",
  "ngọc lục bảo": "Emerald",
  "onyx": "Onyx",
  "hoàng ngọc": "Topaz",
  "thạch anh tím": "Amethyst",
  "ngọc trai": "Pearl",
  "ngọc mắt mèo": "Cat's Eye",
  "alexandrite": "Alexandrite",
  "titan": "Titanium",
};

export const rankName = (name?: string | null): string => {
  const raw = (name ?? "").trim();
  if (!raw || !isEn()) return raw;
  return RANK_NAMES_EN[raw.toLowerCase()] ?? raw;
};

const SALES_NOTES_EN: Record<string, string> = {
  "tổng chi tiêu mua hàng": "Total purchase spending",
};

export const salesNoteLabel = (note?: string | null): string => {
  const raw = (note ?? "").trim();
  if (!raw || !isEn()) return raw;
  return SALES_NOTES_EN[raw.toLowerCase()] ?? raw;
};
