export const PLANT_TYPES = [
  { code: 'ginseng', label: 'Sâm Ngọc Linh', label_en: 'Ngoc Linh Ginseng', is_active: true },
];

export const DEFAULT_PLANT_TYPE = 'ginseng';

export const getActivePlantTypes = () => PLANT_TYPES.filter((t) => t.is_active);

export const normalizePlantType = (value) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { code: DEFAULT_PLANT_TYPE };
  }
  const code = String(value).trim().toLowerCase();
  const found = PLANT_TYPES.find((t) => t.code === code);
  if (!found || !found.is_active) {
    return {
      error: `Loại cây không hợp lệ hoặc chưa mở giao dịch. Hiện hỗ trợ: ${getActivePlantTypes()
        .map((t) => t.label)
        .join(', ')}`,
    };
  }
  return { code: found.code };
};
