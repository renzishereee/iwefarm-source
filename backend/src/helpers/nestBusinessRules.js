export const intervalsOverlap = (startA, endA, startB, endB) =>
  new Date(startA).getTime() < new Date(endB).getTime()
  && new Date(endA).getTime() > new Date(startB).getTime();

export const bookingDurationMinutes = (startAt, endAt) =>
  Math.ceil((new Date(endAt).getTime() - new Date(startAt).getTime()) / 60000);

export const calculateBookingAmount = (hourlyRate, minutes) =>
  Math.round((Number(hourlyRate) * Number(minutes)) / 60);

export const calculateBookingPricing = (hourlyRate, durationMinutes, requestedCreditMinutes = 0) => {
  const appliedCreditMinutes = Math.min(
    Math.max(0, Number(requestedCreditMinutes) || 0),
    Math.max(0, Number(durationMinutes) || 0)
  );
  const baseAmount = calculateBookingAmount(hourlyRate, durationMinutes);
  return {
    baseAmount,
    appliedCreditMinutes,
    payableAmount: Math.max(
      0,
      baseAmount - calculateBookingAmount(hourlyRate, appliedCreditMinutes)
    ),
  };
};

export const calculatePlatformFee = (grossRevenue, percent) =>
  Math.round(Number(grossRevenue) * Number(percent) / 100);

export const calculatePlatformFeeBreakdown = (segments) => {
  const normalized = (Array.isArray(segments) ? segments : []).map((segment) => {
    const grossRevenue = Math.max(0, Number(segment.grossRevenue) || 0);
    const percent = Math.max(0, Number(segment.percent) || 0);
    return {
      ...segment,
      grossRevenue,
      percent,
      feeAmount: calculatePlatformFee(grossRevenue, percent),
    };
  });
  const grossRevenue = normalized.reduce((total, segment) => total + segment.grossRevenue, 0);
  const feeAmount = normalized.reduce((total, segment) => total + segment.feeAmount, 0);
  const effectivePercent = grossRevenue > 0
    ? Number(((feeAmount / grossRevenue) * 100).toFixed(2))
    : Number(normalized.at(-1)?.percent || 0);
  return { grossRevenue, feeAmount, effectivePercent, segments: normalized };
};

export const isAllowedBookingTransition = (currentStatus, nextStatus) => {
  const transitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };
  return Boolean(transitions[currentStatus]?.includes(nextStatus));
};

export const isBannerVisibleAt = (banner, at = new Date()) => {
  if (!banner?.is_active) return false;
  const timestamp = new Date(at).getTime();
  const startsBefore = !banner.start_at || new Date(banner.start_at).getTime() <= timestamp;
  const endsAfter = !banner.end_at || new Date(banner.end_at).getTime() > timestamp;
  return startsBefore && endsAfter;
};
