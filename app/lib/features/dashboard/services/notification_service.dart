import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/notification.dart';

const Duration _kTimeout = Duration(seconds: 20);

class NotificationService {
  static Future<List<Notification>> fetchNotifications({
    int page = 1,
    int limit = 15,
  }) async {
    final headers = await ApiEndpoints.authHeaders();
    final url = Uri.parse(
      '${ApiEndpoints.baseUrl}/notifications?limit=$limit&page=$page',
    );

    final response = await http.get(url, headers: headers).timeout(_kTimeout);

    if (response.statusCode == 200) {
      final data = ApiResponseUtils.tryDecodeMap(response);
      if (data['success'] == true) {
        final responseData = data['data'];
        final notificationsJson =
            responseData is Map<String, dynamic>
                ? responseData['notifications']
                : null;
        if (notificationsJson is! List) return [];
        return notificationsJson
            .map((json) => Notification.fromJson(json))
            .toList();
      } else {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể tải thông báo',
          ),
        );
      }
    } else {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không thể tải thông báo'),
      );
    }
  }

  static Future<int> getUnreadCount() async {
    final headers = await ApiEndpoints.authHeaders();
    final url = Uri.parse(ApiEndpoints.unreadNotificationsCount);

    final response = await http.get(url, headers: headers).timeout(_kTimeout);

    if (response.statusCode == 200) {
      final data = ApiResponseUtils.tryDecodeMap(response);
      if (data['success'] == true) {
        final responseData = data['data'];
        final notificationsCount =
            responseData is Map<String, dynamic>
                ? responseData['unreadCount']
                : null;
        return notificationsCount is int ? notificationsCount : 0;
      } else {
        return 0;
      }
    } else {
      return 0;
    }
  }

  static Future<void> markNotificationsAsRead() async {
    final headers = await ApiEndpoints.authHeaders();
    final url = Uri.parse(ApiEndpoints.markNotificationAsRead);

    final response = await http.put(url, headers: headers).timeout(_kTimeout);

    if (response.statusCode == 200) {
      final data = ApiResponseUtils.tryDecodeMap(response);
      if (data['success'] != true) {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể đánh dấu thông báo đã đọc',
          ),
        );
      }
    } else {
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không thể đánh dấu thông báo đã đọc',
        ),
      );
    }
  }
}
