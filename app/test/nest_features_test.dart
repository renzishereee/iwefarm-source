import 'package:flutter_test/flutter_test.dart';
import 'package:iwefarm/core/services/force_update_service.dart';
import 'package:iwefarm/features/dashboard/services/notification_navigation_service.dart';

void main() {
  test('force update blocks only builds below an enabled positive minimum', () {
    expect(
      ForceUpdateService.isUpdateRequired(
        enabled: true,
        currentBuild: 24,
        minBuild: 25,
      ),
      isTrue,
    );
    expect(
      ForceUpdateService.isUpdateRequired(
        enabled: true,
        currentBuild: 25,
        minBuild: 25,
      ),
      isFalse,
    );
    expect(
      ForceUpdateService.isUpdateRequired(
        enabled: false,
        currentBuild: 1,
        minBuild: 25,
      ),
      isFalse,
    );
  });

  test('booking and referral notifications open booking section', () {
    for (final type in [
      'BOOKING_CREATED',
      'BOOKING_RESCHEDULED',
      'BOOKING_CONFIRMED',
      'BOOKING_CANCELLED',
      'BOOKING_COMPLETED',
      'REFERRAL_BONUS',
    ]) {
      expect(
        NotificationNavigationService.sectionForData({'type': type}),
        NotificationSection.bookings,
      );
    }
    expect(
      NotificationNavigationService.sectionForData({
        'type': 'OTHER',
        'subtype': 'REFERRAL_TIME_REWARD',
      }),
      NotificationSection.bookings,
    );
  });

  test('chat and campaign notification sections are normalized', () {
    expect(
      NotificationNavigationService.sectionForData({'type': 'CHAT_MESSAGE'}),
      NotificationSection.messages,
    );
    expect(
      NotificationNavigationService.sectionForData({'type': 'BOOKING_CHAT'}),
      NotificationSection.messages,
    );
    for (final type in ['VOUCHER', 'PROMOTION', 'SYSTEM_ANNOUNCEMENT']) {
      expect(
        NotificationNavigationService.sectionForData({'type': type}),
        NotificationSection.home,
      );
    }
  });
}
