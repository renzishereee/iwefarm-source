import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/core/core.dart';
import 'dart:convert';

const Duration _kTimeout = Duration(seconds: 20);

class PhoneRegisterService {
  static Future<Map<String, dynamic>> registerWithPhone({
    required String phone,
    required String otp,
    required String fullName,
    String? referralCode,
    String? gender,
    String? dob,
    dynamic address,
    String? bio,
  }) async {
    try {
      final url = Uri.parse(ApiEndpoints.registerWithPhone);
      final headers = ApiEndpoints.noAuthHeader;

      final Map<String, dynamic> requestBody = {
        'phone': phone,
        'otp': otp,
        'full_name': fullName,
      };

      if (referralCode != null && referralCode.trim().isNotEmpty) {
        requestBody['referral_code'] = referralCode.trim();
      }

      final body = jsonEncode(requestBody);
      logApiDebug('POST', url.toString(), headers, null);

      final response = await http
          .post(url, headers: headers, body: body)
          .timeout(_kTimeout);

      final data = ApiResponseUtils.tryDecodeMap(response);

      if (response.statusCode == 201) {
        final prefs = await SharedPreferences.getInstance();
        final token = data['data']?['token'];
        if (token != null) {
          await prefs.setString('access_token', token);
        }

        return {
          'status': 'success',
          'message': data['message'] ?? 'Đăng ký thành công',
          'data': data['data'],
        };
      } else if (response.statusCode == 400 ||
          response.statusCode == 401 ||
          response.statusCode == 403 ||
          response.statusCode == 404 ||
          response.statusCode == 429) {
        return {
          'status': 'error',
          'message': ApiResponseUtils.message(
            response,
            fallback: 'Đăng ký thất bại',
          ),
        };
      } else {
        log('Failed to register with phone: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'error');
        return {
          'status': 'error',
          'message': ApiResponseUtils.message(
            response,
            fallback: 'Đăng ký thất bại do lỗi máy chủ',
          ),
        };
      }
    } catch (e) {
      log('Error registering with phone: $e', 'error');
      return {'status': 'error', 'message': 'Đã xảy ra lỗi khi đăng ký: $e'};
    }
  }
}
