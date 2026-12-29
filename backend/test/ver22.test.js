import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBonusTreeReward,
} from '../src/services/BonusTreePromoService.js';
import {
  getTradingHoldMinutes,
  normalizeTradingDurationDays,
} from '../src/helpers/tradingHold.js';
import { isAreaTransferPaymentCode } from '../src/helpers/paymentMethodCodes.js';
import { pinHelpers } from '../src/middlewares/pinVerification.js';

const tiers = [
  { min_total: 20_000_000, percent: 10 },
  { min_total: 50_000_000, percent: 15 },
  { min_total: 100_000_000, percent: 20 },
  { min_total: 200_000_000, percent: 25 },
  { min_total: 500_000_000, percent: 30 },
];

test('Ver 22 PIN accepts four digits and rejects weak PINs', () => {
  assert.equal(pinHelpers.validatePinFormat('4826'), true);
  assert.equal(pinHelpers.validatePinFormat('48261'), false);
  assert.equal(pinHelpers.validatePinStrength('1111').valid, false);
  assert.equal(pinHelpers.validatePinStrength('1234').valid, false);
  assert.equal(pinHelpers.validatePinStrength('4826').valid, true);
});

test('Ver 22 listing duration only accepts configured day choices', async () => {
  assert.equal(normalizeTradingDurationDays(1), 1);
  assert.equal(normalizeTradingDurationDays('30'), 30);
  assert.equal(normalizeTradingDurationDays(2), 7);
  assert.equal(await getTradingHoldMinutes(15), 15 * 1440);
});

test('area orders only accept the stable bank-transfer payment code', () => {
  assert.equal(isAreaTransferPaymentCode('vnpay'), true);
  assert.equal(isAreaTransferPaymentCode('VNPAY'), true);
  assert.equal(isAreaTransferPaymentCode('point'), false);
  assert.equal(isAreaTransferPaymentCode('cod'), false);
  assert.equal(isAreaTransferPaymentCode('momo'), false);
});

test('bonus preview matches the documented 100m / 20-tree example', () => {
  const result = calculateBonusTreeReward({
    total: 100_000_000,
    lines: [{ age: 3, qty: 20, unit_paid: 5_000_000 }],
    config: { enabled: true, tiers },
  });
  assert.equal(result.tier_percent, 20);
  assert.equal(result.gift_trees, 4);
  assert.equal(result.total_trees, 24);
  assert.equal(result.points_refund, 0);
});

test('bonus engine refunds the fractional tree value to points', () => {
  const result = calculateBonusTreeReward({
    total: 20_000_000,
    lines: [{ age: 3, qty: 3, unit_paid: 5_000_000 }],
    config: { enabled: true, tiers },
  });
  assert.equal(result.gift_trees, 0);
  assert.equal(result.points_refund, 1_500_000);
});

test('bonus engine rounds gift trees on total quantity instead of each line', () => {
  const result = calculateBonusTreeReward({
    total: 20_000_000,
    lines: [
      { age: 3, qty: 5, unit_paid: 2_000_000 },
      { age: 3, qty: 5, unit_paid: 2_000_000 },
    ],
    config: { enabled: true, tiers },
  });
  assert.equal(result.gift_trees, 1);
  assert.equal(result.total_trees, 11);
  assert.equal(result.points_refund, 0);
  assert.equal(result.allocations.reduce((sum, line) => sum + line.gift_qty, 0), 1);
});

test('bonus engine is disabled for point payment', () => {
  const result = calculateBonusTreeReward({
    total: 100_000_000,
    lines: [{ age: 3, qty: 20, unit_paid: 5_000_000 }],
    paymentMethodCode: 'point',
    config: { enabled: true, tiers },
  });
  assert.equal(result.enabled, false);
  assert.equal(result.gift_trees, 0);
});
