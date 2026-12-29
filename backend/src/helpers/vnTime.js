const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const nowVn = () => new Date(Date.now() + VN_OFFSET_MS);

export const vnPlusMinutes = (minutes) => new Date(Date.now() + VN_OFFSET_MS + Number(minutes || 0) * 60000);

export const isPastVn = (storedValue) => {
  if (!storedValue) return false;
  return new Date(storedValue).getTime() < nowVn().getTime();
};

export const vnPlusMs = (ms = 0) => new Date(Date.now() + VN_OFFSET_MS + Number(ms || 0));

export default { nowVn, vnPlusMs, vnPlusMinutes, isPastVn };
