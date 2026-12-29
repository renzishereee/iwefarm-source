import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';

class BookingService {
  static Future<List<Map<String, dynamic>>> branches() async {
    final response = await http.get(
      Uri.parse('${ApiEndpoints.baseUrl}/branches?limit=100'),
      headers: ApiEndpoints.noAuthHeader,
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không tải được chi nhánh',
        ),
      );
    }
    final data = body['data'];
    final rows = data is Map ? data['branches'] : null;
    return List<Map<String, dynamic>>.from(rows ?? const []);
  }

  static Future<List<Map<String, dynamic>>> resources(int branchId) async {
    final response = await http.get(
      Uri.parse('${ApiEndpoints.bookingResources}?branch_id=$branchId'),
      headers: await ApiEndpoints.authHeaders(),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không tải được box'),
      );
    }
    return List<Map<String, dynamic>>.from(body['data'] ?? const []);
  }

  static Future<Map<String, dynamic>> list({int page = 1}) async {
    final response = await http.get(
      Uri.parse('${ApiEndpoints.bookings}?page=$page&limit=20'),
      headers: await ApiEndpoints.authHeaders(),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không tải được booking'),
      );
    }
    return body;
  }

  static Future<Map<String, dynamic>> timeWallet() async {
    final response = await http.get(
      Uri.parse(ApiEndpoints.bookingTimeWallet),
      headers: await ApiEndpoints.authHeaders(),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không tải được ví giờ'),
      );
    }
    return Map<String, dynamic>.from(body['data'] ?? const {});
  }

  static Future<Map<String, dynamic>> create({
    required int resourceId,
    required DateTime startAt,
    required DateTime endAt,
    int creditMinutes = 0,
    String? note,
  }) async {
    final response = await http.post(
      Uri.parse(ApiEndpoints.bookings),
      headers: await ApiEndpoints.authHeaders(),
      body: jsonEncode({
        'resource_id': resourceId,
        'start_at': startAt.toUtc().toIso8601String(),
        'end_at': endAt.toUtc().toIso8601String(),
        'credit_minutes': creditMinutes,
        if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
      }),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không thể tạo booking'),
      );
    }
    return body;
  }

  static Future<Map<String, dynamic>> reschedule({
    required int bookingId,
    required DateTime startAt,
    required DateTime endAt,
    int? resourceId,
    String? reason,
  }) async {
    final response = await http.post(
      Uri.parse('${ApiEndpoints.bookings}/$bookingId/reschedule'),
      headers: await ApiEndpoints.authHeaders(),
      body: jsonEncode({
        'start_at': startAt.toUtc().toIso8601String(),
        'end_at': endAt.toUtc().toIso8601String(),
        if (resourceId != null) 'resource_id': resourceId,
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      }),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không thể chuyển giờ'),
      );
    }
    return body;
  }

  static Future<void> rateBranch({
    required int bookingId,
    required int rating,
    String? comment,
  }) async {
    final response = await http.post(
      Uri.parse('${ApiEndpoints.baseUrl}/branch-ratings'),
      headers: await ApiEndpoints.authHeaders(),
      body: jsonEncode({
        'booking_id': bookingId,
        'rating': rating,
        if (comment != null && comment.trim().isNotEmpty)
          'comment': comment.trim(),
      }),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không thể gửi đánh giá'),
      );
    }
  }
}
