import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:iwefarm/core/global_keys.dart';
import 'package:iwefarm/models/notification.dart' as model;
import 'package:iwefarm/features/order/presentation/pages/order_success_page.dart';
import 'package:iwefarm/features/plants/presentation/pages/plant_detail_screen.dart';
import 'package:iwefarm/features/profile/presentation/pages/asset_page.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_shell_page.dart';
import 'package:iwefarm/features/bookings/presentation/pages/bookings_page.dart';

enum NotificationSection { bookings, messages, home, other }

class NotificationNavigationService {
  static NotificationSection sectionForData(Map<String, dynamic>? data) {
    final type = data?['type']?.toString() ?? '';
    final subtype = data?['subtype']?.toString() ?? '';
    if (type == 'REFERRAL_BONUS' ||
        subtype == 'REFERRAL_TIME_REWARD' ||
        type == 'BOOKING_CREATED' ||
        type == 'BOOKING_RESCHEDULED' ||
        type == 'BOOKING_CONFIRMED' ||
        type == 'BOOKING_CANCELLED' ||
        type == 'BOOKING_COMPLETED') {
      return NotificationSection.bookings;
    }
    if (type == 'CHAT_MESSAGE' || type == 'BOOKING_CHAT') {
      return NotificationSection.messages;
    }
    if (type == 'VOUCHER' ||
        type == 'PROMOTION' ||
        type == 'SYSTEM_ANNOUNCEMENT') {
      return NotificationSection.home;
    }
    return NotificationSection.other;
  }

  static Future<bool> openFromNotification(model.Notification notification) {
    return openFromData(notification.data, actionUrl: notification.actionUrl);
  }

  static Future<bool> openFromData(
    Map<String, dynamic>? data, {
    String? actionUrl,
  }) async {
    final navigator = rootNavigatorKey.currentState;
    final type = data?['type']?.toString() ?? '';
    final subtype = data?['subtype']?.toString() ?? '';

    final section = sectionForData(data);
    if (section == NotificationSection.bookings && navigator != null) {
      navigator.push(MaterialPageRoute(builder: (_) => const BookingsPage()));
      return true;
    }

    if (section == NotificationSection.messages && navigator != null) {
      navigator.pushNamed('/messages');
      return true;
    }

    if (section == NotificationSection.home && navigator != null) {
      navigator.pushNamed('/home');
      return true;
    }

    if (subtype == 'TRADING_POINT_SETTLED' && navigator != null) {
      final slug = data?['product_slug']?.toString();
      if (slug != null && slug.isNotEmpty) {
        navigator.push(
          MaterialPageRoute(
            builder:
                (_) => PlantDetailScreen(
                  slug: slug,
                  plantName: data?['product_name']?.toString() ?? '',
                ),
          ),
        );
        return true;
      }
    }

    if (type == 'TRADING_AUTOMATCH' && navigator != null) {
      navigator.push(
        MaterialPageRoute(builder: (_) => const TradingShellPage()),
      );
      return true;
    }

    if ((type == 'COMMISSION_RECEIVED' ||
            type == 'TRANSFER_SENT' ||
            type == 'TRANSFER_RECEIVED') &&
        navigator != null) {
      navigator.push(MaterialPageRoute(builder: (_) => const AssetScreen()));
      return true;
    }

    final orderId = _extractOrderId(data, actionUrl: actionUrl);
    if (orderId != null) {
      final navigator = rootNavigatorKey.currentState;
      if (navigator == null) return false;

      navigator.push(
        MaterialPageRoute(
          builder:
              (_) => OrderSuccessPage(
                orderId: orderId.toString(),
                autoPayOnPending: false,
              ),
        ),
      );
      return true;
    }

    final resolvedActionUrl = _extractActionUrl(data, actionUrl: actionUrl);
    if (resolvedActionUrl == null) return false;

    final uri = Uri.tryParse(resolvedActionUrl);
    if (uri == null) return false;
    if (uri.scheme != 'https' && uri.scheme != 'http') return false;

    return launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  static int? _extractOrderId(Map<String, dynamic>? data, {String? actionUrl}) {
    final fromData = _asPositiveInt(
      data?['orderId'] ?? data?['order_id'] ?? data?['related_order_id'],
    );
    if (fromData != null) return fromData;

    final resolvedActionUrl = _extractActionUrl(data, actionUrl: actionUrl);
    if (resolvedActionUrl == null) return null;

    final match = RegExp(r'/orders/(\d+)').firstMatch(resolvedActionUrl);
    return _asPositiveInt(match?.group(1));
  }

  static String? _extractActionUrl(
    Map<String, dynamic>? data, {
    String? actionUrl,
  }) {
    final resolved =
        actionUrl ??
        data?['actionUrl']?.toString() ??
        data?['action_url']?.toString() ??
        data?['url']?.toString() ??
        data?['redirectUrl']?.toString();

    if (resolved == null) return null;
    final trimmed = resolved.trim();
    return trimmed.isEmpty ? null : trimmed;
  }

  static int? _asPositiveInt(dynamic value) {
    if (value == null) return null;
    final parsed = int.tryParse(value.toString());
    return parsed != null && parsed > 0 ? parsed : null;
  }
}
