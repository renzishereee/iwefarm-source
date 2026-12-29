import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canPayWithPoints,
  isPointPaymentCode,
} from '../src/helpers/paymentMethodCodes.js';

test('point code is matched case-insensitively', () => {
  assert.equal(isPointPaymentCode('point'), true);
  assert.equal(isPointPaymentCode(' POINT '), true);
  assert.equal(isPointPaymentCode('vnpay'), false);
  assert.equal(isPointPaymentCode(null), false);
});

test('processed-only cart can pay with points', () => {
  const items = [
    { item_type: 'processed_ginseng_product' },
    { item_type: 'processed_ginseng_product' },
  ];
  assert.equal(canPayWithPoints({ items }), true);
});

test('plant cart cannot pay with points', () => {
  assert.equal(canPayWithPoints({ items: [{ item_type: 'product' }] }), false);
});

test('mixed plant + processed cart cannot pay with points', () => {
  const items = [{ item_type: 'processed_ginseng_product' }, { item_type: 'product' }];
  assert.equal(canPayWithPoints({ items }), false);
});

test('order lines are classified by product ids', () => {
  assert.equal(
    canPayWithPoints({ items: [{ product_id: null, processed_ginseng_product_id: 7 }] }),
    true,
  );
  assert.equal(
    canPayWithPoints({ items: [{ product_id: 12, processed_ginseng_product_id: null }] }),
    false,
  );
  assert.equal(
    canPayWithPoints({
      items: [
        { product_id: null, processed_ginseng_product_id: 7 },
        { product_id: 12, processed_ginseng_product_id: null },
      ],
    }),
    false,
  );
});

test('empty order cannot pay with points', () => {
  assert.equal(canPayWithPoints({ items: [] }), false);
  assert.equal(canPayWithPoints(), false);
});

test('existing promo-tree exception is kept', () => {
  assert.equal(canPayWithPoints({ items: [{ item_type: 'product' }], isPromo: true }), true);
});
