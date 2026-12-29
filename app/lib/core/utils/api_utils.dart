import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'dart:convert';
import 'package:iwefarm/features/auth/services/auth_service.dart';

class ApiUtils {
  static Future<http.Response> authenticatedRequest(
    String method,
    Uri url, {
    Map<String, String>? headers,
    Object? body,
  }) async {
    final authHeaders = await ApiEndpoints.authHeaders();
    final allHeaders = {...authHeaders, ...?headers};

    http.Response response;
    switch (method.toUpperCase()) {
      case 'GET':
        response = await http.get(url, headers: allHeaders);
        break;
      case 'POST':
        response = await http.post(url, headers: allHeaders, body: body);
        break;
      case 'PUT':
        response = await http.put(url, headers: allHeaders, body: body);
        break;
      case 'DELETE':
        response = await http.delete(url, headers: allHeaders);
        break;
      case 'PATCH':
        response = await http.patch(url, headers: allHeaders, body: body);
        break;
      default:
        throw UnsupportedError('HTTP method $method not supported');
    }

    Map<String, dynamic>? logBody;
    if (body is String) {
      try {
        final decoded = jsonDecode(body);
        logBody = decoded is Map ? Map<String, dynamic>.from(decoded) : null;
      } catch (_) {
        logBody = null;
      }
    } else if (body is Map<String, dynamic>) {
      logBody = body;
    }
    logApiDebug(method, url.toString(), allHeaders, logBody);

    if (response.statusCode == 401) {
      final responseBody = response.body;
      log('Unauthorized (401) - Response body: $responseBody', 'warn');

      final data = ApiResponseUtils.tryDecodeMap(response);
      final message = data['message']?.toString();
      if (message != null &&
          (message.contains('Token không hợp lệ') ||
              message.contains('đã hết hạn'))) {
        log('Token invalid or expired - performing automatic logout', 'warn');
        try {
          await AuthService.logout();
          log('Local auth cleared due to invalid/expired token', 'debug');
        } catch (e) {
          log('Error during auto logout: $e', 'error');
        }
      }
    }

    return response;
  }
}
