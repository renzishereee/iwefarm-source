import { Setting } from '../models/index.js';

export const TAX_TERMS_VERSION = 'pit-self-declare-v1-2026-07-29';

export const isTaxTermsRequired = async (transaction = null) => {
  try {
    const s = await Setting.findOne({ where: { key: 'tax_terms_required' }, transaction });
    if (!s || s.value === undefined || s.value === null || String(s.value).trim() === '') return true;
    return String(s.value).toLowerCase().trim() !== 'false';
  } catch {
    return true;
  }
};

export const validateTaxTerms = async (body, transaction = null) => {
  const accepted = body?.tax_terms_accepted === true || body?.tax_terms_accepted === 'true';
  if (accepted) return { ok: true, acceptedAt: new Date() };
  const required = await isTaxTermsRequired(transaction);
  if (!required) return { ok: true, acceptedAt: null };
  return {
    error:
      'Vui lòng xác nhận điều khoản thuế: người bán tự chịu trách nhiệm kê khai và nộp thuế thu nhập cá nhân (TNCN) đối với khoản thu từ giao dịch này.',
  };
};
