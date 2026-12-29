import 'package:flutter_test/flutter_test.dart';
import 'package:iwefarm/features/order/services/payment_method_service.dart';

PaymentMethod _method(int id, String code, {bool active = true}) =>
    PaymentMethod(id: id, name: code, code: code, active: active);

void main() {
  group('canPayWithPoints', () {
    test('processed-only checkout can pay with points', () {
      expect(
        canPayWithPoints(['processed_ginseng_product', 'processed_ginseng_product']),
        isTrue,
      );
    });

    test('plant or mixed checkout cannot pay with points', () {
      expect(canPayWithPoints(['product']), isFalse);
      expect(canPayWithPoints(['processed_ginseng_product', 'product']), isFalse);
    });

    test('empty checkout cannot pay with points', () {
      expect(canPayWithPoints(const []), isFalse);
    });
  });

  group('checkoutPaymentMethods', () {
    final methods = [
      _method(1, 'vnpay'),
      _method(2, 'point'),
      _method(3, 'cod', active: false),
    ];

    test('hides points by default and drops inactive methods', () {
      expect(checkoutPaymentMethods(methods).map((m) => m.code), ['vnpay']);
    });

    test('shows points when allowed', () {
      expect(
        checkoutPaymentMethods(methods, allowPoints: true).map((m) => m.code),
        ['vnpay', 'point'],
      );
    });
  });
}
