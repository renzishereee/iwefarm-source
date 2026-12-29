import 'package:flutter_test/flutter_test.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';

void main() {
  test('PIN is only required when a point buy request can auto-match', () {
    expect(
      requiresPinForImmediateBuyMatch(
        paymentMethod: 'point',
        matchMode: 'auto',
      ),
      isTrue,
    );
    expect(
      requiresPinForImmediateBuyMatch(
        paymentMethod: 'point',
        matchMode: 'manual',
      ),
      isFalse,
    );
    expect(
      requiresPinForImmediateBuyMatch(
        paymentMethod: 'banking',
        matchMode: 'auto',
      ),
      isFalse,
    );
  });
}
