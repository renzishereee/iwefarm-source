export interface SiteContentItem {
  key: string;
  label: string;
  defaultValue: string;
  multiline?: boolean;
  hint?: string;
}

export interface SiteContentGroup {
  id: string;
  title: string;
  items: SiteContentItem[];
}

export const SITE_CONTENT_GROUPS: SiteContentGroup[] = [
  {
    id: "brand",
    title: "Thương hiệu & liên hệ (footer)",
    items: [
      { key: "site_name", label: "Tên hiển thị (footer)", defaultValue: "iWE FARM", hint: "Cho phép HTML" },
      { key: "footer_description", label: "Mô tả ở footer", defaultValue: "", multiline: true, hint: "Cho phép HTML" },
      { key: "footer_company_1", label: "Thông tin công ty (dòng 1)", defaultValue: "", multiline: true, hint: "Cho phép HTML" },
      { key: "footer_company_2", label: "Thông tin công ty (dòng 2)", defaultValue: "", multiline: true, hint: "Cho phép HTML" },
      { key: "footer_contact_phone", label: "Hotline / SĐT", defaultValue: "", hint: "Cho phép HTML" },
      { key: "footer_contact_email", label: "Email liên hệ", defaultValue: "", hint: "Cho phép HTML" },
      { key: "footer_contact_location", label: "Địa chỉ", defaultValue: "", multiline: true, hint: "Cho phép HTML" },
    ],
  },
  {
    id: "home",
    title: "Tiêu đề trang chủ",
    items: [
      { key: "home_hero_title", label: "Tiêu đề chính (dòng 1)", defaultValue: "Sâm Ngọc Linh" },
      { key: "home_hero_title2", label: "Tiêu đề chính (dòng 2)", defaultValue: "Chính gốc, minh bạch" },
      { key: "home_hero_description", label: "Mô tả dưới tiêu đề", defaultValue: "", multiline: true },
    ],
  },
  {
    id: "payment",
    title: "Hướng dẫn thanh toán",
    items: [
      {
        key: "payment_qr_note",
        label: "Ghi chú dưới mã QR chuyển khoản",
        defaultValue:
          "Vui lòng chuyển đúng số tiền và nội dung trong ngày. Đơn sẽ chờ hệ thống tự động hoặc admin xác nhận sau khi bạn chuyển khoản.",
        multiline: true,
      },
    ],
  },
  {
    id: "app_contact",
    title: "Liên hệ trong App",
    items: [
      { key: "contact_phone", label: "Hotline / SĐT (app)", defaultValue: "Hotline: 1900 1234\nMobile: 0901 234567", multiline: true, hint: "Cho phép HTML" },
      { key: "contact_email", label: "Email (app)", defaultValue: "info@samngoclinh.com\nsupport@samngoclinh.com", multiline: true, hint: "Cho phép HTML" },
      { key: "contact_location", label: "Địa chỉ (app)", defaultValue: "Sâm Ngọc Linh, Tây Giang Quảng Nam, Việt Nam", multiline: true, hint: "Cho phép HTML" },
    ],
  },
  {
    id: "vat",
    title: "Thuế VAT (%) — chỉ nhập số",
    items: [
      { key: "vat_service_percent", label: "VAT sản phẩm chế biến (rượu sâm…)", defaultValue: "8", hint: "vd: 8" },
      { key: "vat_plant_percent", label: "VAT cây", defaultValue: "5", hint: "vd: 5" },
      { key: "vat_care_protection_percent", label: "VAT phí chăm sóc / bảo vệ", defaultValue: "10", hint: "vd: 10" },
    ],
  },
  {
    id: "fees",
    title: "Tên các loại phí (hiển thị cho khách)",
    items: [
      { key: "fee_care_label", label: "Nhãn phí chăm sóc", defaultValue: "Phí chăm sóc" },
      { key: "fee_protection_label", label: "Nhãn phí bảo vệ cây", defaultValue: "Phí bảo vệ cây" },
      { key: "fee_care_package_title", label: "Tiêu đề chọn gói chăm sóc (app)", defaultValue: "Chọn gói chăm sóc" },
      { key: "fee_protection_package_title", label: "Tiêu đề chọn gói bảo vệ (app)", defaultValue: "Chọn gói bảo vệ cây" },
      { key: "fee_care_vat_label", label: "Nhãn VAT chăm sóc", defaultValue: "VAT chăm sóc" },
      { key: "fee_protection_vat_label", label: "Nhãn VAT bảo vệ", defaultValue: "VAT bảo vệ" },
    ],
  },
];

export const SITE_CONTENT_KEYS = SITE_CONTENT_GROUPS.flatMap((g) => g.items.map((i) => i.key));
