import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bookingDurationMinutes,
  calculateBookingAmount,
  calculateBookingPricing,
  calculatePlatformFee,
  calculatePlatformFeeBreakdown,
  intervalsOverlap,
  isAllowedBookingTransition,
  isBannerVisibleAt,
} from '../src/helpers/nestBusinessRules.js';

test('booking overlap uses half-open intervals', () => {
  assert.equal(intervalsOverlap('2026-09-10T08:00:00Z', '2026-09-10T09:00:00Z', '2026-09-10T08:30:00Z', '2026-09-10T09:30:00Z'), true);
  assert.equal(intervalsOverlap('2026-09-10T08:00:00Z', '2026-09-10T09:00:00Z', '2026-09-10T09:00:00Z', '2026-09-10T10:00:00Z'), false);
});

test('booking amount and duration support partial hours', () => {
  assert.equal(bookingDurationMinutes('2026-09-10T08:00:00Z', '2026-09-10T09:30:00Z'), 90);
  assert.equal(calculateBookingAmount(120_000, 90), 180_000);
  assert.equal(calculateBookingAmount(120_000, 60), 120_000);
});

test('booking pricing caps time credit at booking duration', () => {
  assert.deepEqual(calculateBookingPricing(120_000, 90, 60), {
    baseAmount: 180_000,
    appliedCreditMinutes: 60,
    payableAmount: 60_000,
  });
  assert.deepEqual(calculateBookingPricing(120_000, 45, 60), {
    baseAmount: 90_000,
    appliedCreditMinutes: 45,
    payableAmount: 0,
  });
});

test('booking status transition cannot skip confirmation or reopen terminal state', () => {
  assert.equal(isAllowedBookingTransition('pending', 'confirmed'), true);
  assert.equal(isAllowedBookingTransition('pending', 'completed'), false);
  assert.equal(isAllowedBookingTransition('confirmed', 'completed'), true);
  assert.equal(isAllowedBookingTransition('completed', 'confirmed'), false);
  assert.equal(isAllowedBookingTransition('cancelled', 'confirmed'), false);
});

test('platform fee rounds to integer VND', () => {
  assert.equal(calculatePlatformFee(10_000_000, 7.5), 750_000);
  assert.equal(calculatePlatformFee(101, 2.5), 3);
});

test('platform fee breakdown supports multiple effective percentages', () => {
  assert.deepEqual(calculatePlatformFeeBreakdown([
    { grossRevenue: 10_000_000, percent: 5 },
    { grossRevenue: 20_000_000, percent: 7.5 },
  ]), {
    grossRevenue: 30_000_000,
    feeAmount: 2_000_000,
    effectivePercent: 6.67,
    segments: [
      { grossRevenue: 10_000_000, percent: 5, feeAmount: 500_000 },
      { grossRevenue: 20_000_000, percent: 7.5, feeAmount: 1_500_000 },
    ],
  });
});

test('banner visibility respects active flag and half-open schedule', () => {
  const at = new Date('2026-09-10T09:00:00Z');
  assert.equal(isBannerVisibleAt({ is_active: true, start_at: null, end_at: null }, at), true);
  assert.equal(isBannerVisibleAt({ is_active: false }, at), false);
  assert.equal(isBannerVisibleAt({ is_active: true, start_at: '2026-09-10T09:00:00Z', end_at: '2026-09-10T10:00:00Z' }, at), true);
  assert.equal(isBannerVisibleAt({ is_active: true, start_at: '2026-09-10T08:00:00Z', end_at: '2026-09-10T09:00:00Z' }, at), false);
});
