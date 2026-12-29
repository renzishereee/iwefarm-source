import 'dart:async';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'dart:convert';

const Duration _kTimeout = Duration(seconds: 30);

class ForgotPasswordService {
  static Future<(bool, String)> sendPasswordResetOtp(String email) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('email', email);
      final headers = ApiEndpoints.noAuthHeader;
      final response = await http.post(
        Uri.parse(ApiEndpoints.sendPasswordResetOtp),
        headers: headers,
        body: jsonEncode({'email': email}),
      ).timeout(_kTimeout);
      log('Response: ${response.body}', 'info');

      final error = ApiResponseUtils.message(
        response,
        fallback: 'Lỗi từ phía server',
      );
      log('Email: $email', 'info');

      if (response.statusCode == 200) {
        return (true, 'Mã OTP đã được gửi đến email của bạn!');
      } else {
        if (response.statusCode != 500) {
          log('Lỗi trả về từ backend: $error', 'error');
          return (false, error);
        }
        return (false, error);
      }
    } on TimeoutException {
      return (false, 'Kết nối quá chậm, vui lòng thử lại sau.');
    } catch (e) {
      log('Send OTP error: $e', 'error');
      return (false, 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
    }
  }

  static Future<Map<String, dynamic>> verifyResetOtp(
    String email,
    String otp,
    String newPassword,
    String confirmPassword,
  ) async {
    final headers = ApiEndpoints.noAuthHeader;
    final response = await http.post(
      Uri.parse(ApiEndpoints.resetPasswordVerifyOtp),
      headers: headers,
      body: jsonEncode({
        'email': email,
        'otp': otp,
        'new_password': newPassword,
        'confirm_password': confirmPassword,
      }),
    ).timeout(_kTimeout);
    log('Response: ${response.body}', 'info');
    final data = ApiResponseUtils.tryDecodeMap(response);

    if (response.statusCode == 200) {
      return {
        'status': 'success',
        'message': data['message'] ?? 'OTP verified successfully',
      };
    } else {
      return {
        'status': 'error',
        'message': ApiResponseUtils.message(
          response,
          fallback: 'Failed to verify OTP',
        ),
      };
    }
  }
}
