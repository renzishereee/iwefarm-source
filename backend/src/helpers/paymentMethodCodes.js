export const normalizePaymentMethodCode = (code) =>
  String(code || "").trim().toLowerCase();

export const isAreaTransferPaymentCode = (code) =>
  normalizePaymentMethodCode(code) === "vnpay";

export const isPointPaymentCode = (code) =>
  normalizePaymentMethodCode(code) === "point";

const isTreeLine = (item) =>
  item?.item_type ? item.item_type === "product" : Boolean(item?.product_id);
const isProcessedLine = (item) =>
  item?.item_type
    ? item.item_type === "processed_ginseng_product"
    : Boolean(item?.processed_ginseng_product_id);

export const POINT_PAYMENT_TREE_BLOCKED_MESSAGE =
  "Thanh toán bằng điểm chỉ áp dụng cho sản phẩm chế biến, không áp dụng cho sản phẩm cây. Vui lòng chọn phương thức khác.";

export const canPayWithPoints = ({ items = [], isPromo = false } = {}) => {
  if (isPromo) return true;
  if (!Array.isArray(items) || items.length === 0) return false;
  return items.every((item) => isProcessedLine(item) && !isTreeLine(item));
};
