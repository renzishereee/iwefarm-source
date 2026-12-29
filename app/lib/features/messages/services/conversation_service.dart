import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'dart:convert';

class ConversationService {
  static Future<List<Map<String, dynamic>>> branches() async {
    final response = await http.get(
      Uri.parse('${ApiEndpoints.baseUrl}/branches?limit=100'),
      headers: ApiEndpoints.noAuthHeader,
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) return [];
    final data = body['data'];
    final rows = data is Map ? data['branches'] : null;
    return List<Map<String, dynamic>>.from(rows ?? const []);
  }

  static Future<List<Map<String, dynamic>>> list() async {
    final response = await http.get(
      Uri.parse('${ApiEndpoints.baseUrl}/conversations'),
      headers: await ApiEndpoints.authHeaders(),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 || body['success'] != true) return [];
    return List<Map<String, dynamic>>.from(body['data'] ?? const []);
  }

  static Future<void> markRead(int conversationId) async {
    await http.post(
      Uri.parse('${ApiEndpoints.baseUrl}/conversations/$conversationId/read'),
      headers: await ApiEndpoints.authHeaders(),
    );
  }

  static Future<Map<String, dynamic>?> createSupport() async {
    final response = await http.post(
      Uri.parse('${ApiEndpoints.baseUrl}/conversations'),
      headers: await ApiEndpoints.authHeaders(),
      body: jsonEncode({'type': 'support', 'title': 'Hỗ trợ khách hàng'}),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 ||
        body['success'] != true ||
        body['data'] is! Map) {
      return null;
    }
    return Map<String, dynamic>.from(body['data']);
  }

  static Future<Map<String, dynamic>?> createBranchDirect({
    required int branchId,
    required String branchName,
  }) async {
    final response = await http.post(
      Uri.parse('${ApiEndpoints.baseUrl}/conversations'),
      headers: await ApiEndpoints.authHeaders(),
      body: jsonEncode({
        'type': 'branch_direct',
        'branch_id': branchId,
        'title': 'Hỗ trợ tại $branchName',
      }),
    );
    final body = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode >= 400 ||
        body['success'] != true ||
        body['data'] is! Map) {
      return null;
    }
    return Map<String, dynamic>.from(body['data']);
  }
}
