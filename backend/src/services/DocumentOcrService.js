const DATE_PATTERN = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/;

const normalizeText = (value = "") =>
  String(value)
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();

const normalizeDate = (value) => {
  if (!value) return null;
  const match = String(value).match(DATE_PATTERN);
  if (!match) return null;
  const [, day, month, year] = match;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
};

const getLineAfter = (lines, labels) => {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const lower = line.toLowerCase();
    const label = labels.find((item) => lower.includes(item));
    if (!label) continue;

    const afterLabel = line
      .slice(lower.indexOf(label) + label.length)
      .replace(/^[:\s]+/, "")
      .trim();
    if (afterLabel) return afterLabel;

    const next = lines[index + 1]?.trim();
    if (next) return next;
  }

  return null;
};

const parseVietnameseIdText = (rawText) => {
  const text = normalizeText(rawText);
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const idMatch =
    text.match(/(?:số|no\.?|id(?:\s*number)?)[^\d]*(\d{9,12})/i) ||
    text.match(/\b(\d{12})\b/) ||
    text.match(/\b(\d{9})\b/);

  const fullName = getLineAfter(lines, [
    "họ và tên",
    "ho va ten",
    "full name",
    "name",
  ]);

  const dobSource = getLineAfter(lines, [
    "ngày sinh",
    "ngay sinh",
    "date of birth",
    "dob",
  ]);

  const issueDateSource = getLineAfter(lines, [
    "ngày cấp",
    "ngay cap",
    "date of issue",
  ]);

  const expiryDateSource = getLineAfter(lines, [
    "có giá trị đến",
    "co gia tri den",
    "date of expiry",
    "expiry",
  ]);

  const genderLine = getLineAfter(lines, ["giới tính", "gioi tinh", "sex"]);
  const gender = genderLine
    ? genderLine.match(/nam|male/i)
      ? "male"
      : genderLine.match(/nữ|nu|female/i)
        ? "female"
        : genderLine
    : null;

  const address = getLineAfter(lines, [
    "nơi thường trú",
    "noi thuong tru",
    "place of residence",
    "address",
  ]);

  const issuePlace = getLineAfter(lines, [
    "nơi cấp",
    "noi cap",
    "place of issue",
  ]);

  return {
    id_number: idMatch?.[1] || null,
    full_name: fullName,
    dob: normalizeDate(dobSource),
    gender,
    address,
    issue_date: normalizeDate(issueDateSource),
    expiry_date: normalizeDate(expiryDateSource),
    issue_place: issuePlace,
    raw_text: text,
  };
};

const extractTextFromProviderResponse = (payload) => {
  if (!payload) return "";

  if (typeof payload === "string") return payload;
  if (payload.text) return payload.text;
  if (payload.raw_text) return payload.raw_text;
  if (payload.rawText) return payload.rawText;
  if (payload.fullTextAnnotation?.text) return payload.fullTextAnnotation.text;

  const firstData = Array.isArray(payload.data) ? payload.data[0] : payload.data;
  if (firstData) {
    return (
      firstData.text ||
      firstData.raw_text ||
      firstData.rawText ||
      firstData.ocr ||
      Object.values(firstData).filter((value) => typeof value === "string").join("\n")
    );
  }

  const firstResult = Array.isArray(payload.results) ? payload.results[0] : payload.results;
  if (firstResult) {
    return firstResult.text || firstResult.raw_text || firstResult.rawText || "";
  }

  return "";
};

const normalizeStructuredResponse = (payload, fallbackText) => {
  const firstData = Array.isArray(payload?.data) ? payload.data[0] : payload?.data;
  const source = firstData && typeof firstData === "object" ? firstData : payload || {};
  const parsed = parseVietnameseIdText(fallbackText);

  return {
    ...parsed,
    id_number: source.id || source.id_number || source.idNumber || parsed.id_number,
    full_name: source.name || source.full_name || source.fullName || parsed.full_name,
    dob: normalizeDate(source.dob || source.date_of_birth) || parsed.dob,
    gender: source.sex || source.gender || parsed.gender,
    address:
      source.address ||
      source.home ||
      source.residence ||
      source.place_of_residence ||
      parsed.address,
    issue_date: normalizeDate(source.doi || source.issue_date || source.date_of_issue) || parsed.issue_date,
    expiry_date:
      normalizeDate(source.doe || source.expiry_date || source.date_of_expiry) || parsed.expiry_date,
    issue_place: source.issue_place || source.place_of_issue || source.poi || parsed.issue_place,
  };
};

class DocumentOcrService {
  static async recognize(file, documentType = "cccd") {
    const endpoint = process.env.DOCUMENT_OCR_ENDPOINT;
    const vnptToken = process.env.VNPT_ACCESS_TOKEN;
    const vnptTokenId = process.env.VNPT_TOKEN_ID;
    const vnptTokenKey = process.env.VNPT_TOKEN_KEY;
    const legacyApiKey = process.env.DOCUMENT_OCR_API_KEY;

    if (!endpoint || (!vnptToken && !legacyApiKey)) {
      const error = new Error("OCR chưa được cấu hình");
      error.statusCode = 501;
      throw error;
    }

    const headers = {};
    let body;

    if (vnptToken) {
      headers["Authorization"] = `Bearer ${vnptToken}`;
      if (vnptTokenId) headers["Token-id"] = vnptTokenId;
      if (vnptTokenKey) headers["Token-key"] = vnptTokenKey;

      const base64 = file.buffer.toString("base64");
      headers["Content-Type"] = "application/json";
      body = JSON.stringify({ img: base64 });
    } else {
      const form = new FormData();
      form.append(
        process.env.DOCUMENT_OCR_FILE_FIELD || "image",
        new Blob([file.buffer], { type: file.mimetype }),
        file.originalname || "document.jpg",
      );
      form.append("document_type", documentType);
      headers[process.env.DOCUMENT_OCR_AUTH_HEADER || "api-key"] = legacyApiKey;
      body = form;
    }

    const response = await fetch(endpoint, { method: "POST", headers, body });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(payload?.message || payload?.errorMessage || payload?.error || "OCR thất bại");
      error.statusCode = response.status;
      throw error;
    }

    if (payload?.errorCode && payload.errorCode !== 0) {
      const error = new Error(payload.errorMessage || "OCR thất bại");
      error.statusCode = 422;
      throw error;
    }

    const rawText = extractTextFromProviderResponse(payload);
    return normalizeStructuredResponse(payload, rawText);
  }
}

export default DocumentOcrService;
