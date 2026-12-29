import fs from "fs";
import PDFDocument from "pdfkit";

const COMPANY_NAME = "Công ty Cổ phần Dược liệu Trà Linh";
const COMPANY_TAX_CODE = "4001248522";
const COMPANY_ADDRESS = "Thôn 2, xã Trà Linh, thành phố Đà Nẵng";

const getPdfFontPath = () => {
  const candidates = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
};

const formatVnd = (value) =>
  `${new Intl.NumberFormat("vi-VN").format(Number(value) || 0)} đ`;

const formatDate = (value) => {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};

const createPdfBuffer = (buildDocument) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 42, bufferPages: true });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const fontPath = getPdfFontPath();
    if (fontPath) doc.font(fontPath);

    buildDocument(doc);
    doc.end();
  });

const drawInfoRow = (doc, label, value, y) => {
  doc.fontSize(9).fillColor("#4b5563").text(label, 42, y, { width: 120 });
  doc.fontSize(9).fillColor("#111827").text(String(value || "-"), 162, y, {
    width: 390,
  });
  return Math.max(
    doc.heightOfString(String(value || "-"), { width: 390 }),
    13,
  );
};

const drawItemTable = (doc, items, startY) => {
  const columns = [
    { key: "name", label: "Sản phẩm/Dịch vụ", width: 255 },
    { key: "quantity", label: "SL", width: 42, align: "center" },
    { key: "unitPrice", label: "Đơn giá", width: 92, align: "right" },
    { key: "totalPrice", label: "Thành tiền", width: 108, align: "right" },
  ];
  const startX = 42;
  let y = startY;

  const drawRow = (row, isHeader = false) => {
    const padding = 6;
    doc.fontSize(isHeader ? 8.5 : 8);
    const height = Math.max(
      isHeader ? 28 : 26,
      ...columns.map((column) =>
        doc.heightOfString(String(row[column.key] || "-"), {
          width: column.width - padding * 2,
          align: column.align || "left",
        }) + padding * 2
      ),
    );

    if (y + height > doc.page.height - 85) {
      doc.addPage();
      y = 42;
      drawRow(
        Object.fromEntries(columns.map((column) => [column.key, column.label])),
        true,
      );
      return drawRow(row, isHeader);
    }

    let x = startX;
    for (const column of columns) {
      doc
        .rect(x, y, column.width, height)
        .fillAndStroke(isHeader ? "#e8f3ec" : "#ffffff", "#cbd5e1");
      doc
        .fillColor("#111827")
        .text(String(row[column.key] || "-"), x + padding, y + padding, {
          width: column.width - padding * 2,
          align: column.align || "left",
        });
      x += column.width;
    }
    y += height;
  };

  drawRow(
    Object.fromEntries(columns.map((column) => [column.key, column.label])),
    true,
  );
  for (const item of items) drawRow(item);
  return y;
};

export const createCustomerInvoicePdf = async (orderData) =>
  createPdfBuffer((doc) => {
    doc
      .fontSize(14)
      .fillColor("#0d5c2e")
      .text(COMPANY_NAME.toUpperCase(), { align: "center" });
    doc
      .fontSize(8.5)
      .fillColor("#4b5563")
      .text(`Mã số thuế: ${COMPANY_TAX_CODE}`, { align: "center" })
      .text(COMPANY_ADDRESS, { align: "center" });

    doc.moveDown(1.4);
    doc
      .fontSize(18)
      .fillColor("#111827")
      .text("HÓA ĐƠN DỊCH VỤ CHĂM SÓC CÂY", { align: "center" });
    doc
      .fontSize(8)
      .fillColor("#6b7280")
      .text("Chứng từ thông tin giao dịch được phát hành từ hệ thống IWEFARM", {
        align: "center",
      });

    let y = doc.y + 24;
    y += drawInfoRow(doc, "Mã đơn hàng:", orderData.orderNo, y);
    y += drawInfoRow(doc, "Ngày ghi nhận:", formatDate(orderData.createdAt), y);
    y += drawInfoRow(doc, "Khách hàng:", orderData.customerName, y);
    y += drawInfoRow(doc, "Email:", orderData.customerEmail, y);
    y += drawInfoRow(doc, "Số điện thoại:", orderData.customerPhone, y);
    y += drawInfoRow(
      doc,
      "Địa chỉ/Nơi nhận:",
      orderData.shippingAddress || "Nhận trực tiếp tại vườn",
      y,
    );

    y += 14;
    doc.fontSize(10).fillColor("#0d5c2e").text("Chi tiết sản phẩm và dịch vụ", 42, y);
    y = drawItemTable(
      doc,
      (orderData.orderItems || []).map((item) => ({
        name: item.productName || "Sản phẩm",
        quantity: item.quantity || 1,
        unitPrice: item.unitPrice || formatVnd(item.unitPriceValue),
        totalPrice: item.totalPrice || formatVnd(item.totalPriceValue),
      })),
      y + 18,
    );

    y += 14;
    const totals = [
      ["Tạm tính", formatVnd(orderData.subtotalValue)],
      ["Thuế VAT", formatVnd(orderData.vatAmountValue)],
      ["Phí vận chuyển", formatVnd(orderData.shippingFeeValue)],
      ["Tổng thanh toán", orderData.totalAmount || formatVnd(orderData.totalAmountValue)],
    ];
    for (const [label, value] of totals) {
      doc
        .fontSize(label === "Tổng thanh toán" ? 11 : 9)
        .fillColor(label === "Tổng thanh toán" ? "#0d5c2e" : "#4b5563")
        .text(label, 330, y, { width: 105, align: "right" })
        .fillColor(label === "Tổng thanh toán" ? "#0d5c2e" : "#111827")
        .text(value, 445, y, { width: 94, align: "right" });
      y += label === "Tổng thanh toán" ? 20 : 16;
    }

    doc
      .fontSize(8)
      .fillColor("#6b7280")
      .text(
        "Quý khách vui lòng liên hệ Công ty Cổ phần Dược liệu Trà Linh nếu cần đối chiếu hoặc bổ sung chứng từ thuế điện tử.",
        42,
        doc.page.height - 66,
        { width: 497, align: "center" },
      );
  });

export default {
  createCustomerInvoicePdf,
};
