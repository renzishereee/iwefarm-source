import 'package:iwefarm/core/core.dart';

class RegisterService {
  static Future<Map<String, String>> register(
    String fullName,
    String email,
    String password,
    String confirmPassword, {
    String? referralCode,
  }) async {
    final Map<String, dynamic> requestBody = {
      'full_name': fullName,
      'email': email,
      'password': password,
      'confirm_password': confirmPassword,
    };

    if (referralCode != null && referralCode.trim().isNotEmpty) {
      requestBody['referral_code'] = referralCode.trim();
    }

    try {
      final response = await ApiClient.post(
        '/user/register',
        body: requestBody,
      );
      if (response.statusCode == 201) {
        return {
          'status': 'success',
          'message': 'Đăng ký thành công, vui lòng kiểm tra email để xác nhận.',
        };
      } else {
        log('Failed to register: ${response.statusCode}', 'error');
        if (response.statusCode != 500) {
          return {
            'status': 'error',
            'message': ApiClient.messageFromResponse(
              response,
              fallback: 'Đăng ký thất bại',
            ),
          };
        }
        return {
          'status': 'error',
          'message': 'Đăng ký thất bại do lỗi máy chủ',
        };
      }
    } catch (e) {
      log('Error registering user: $e', 'error');
      throw Exception('Error registering user: $e');
    }
  }

  static Future<Map<String, String>> resendEmailOtp(String email) async {
    try {
      final response = await ApiClient.post(
        '/user/resend-email-verification',
        body: {'email': email},
      );
      if (response.statusCode == 200) {
        return {
          'status': 'success',
          'message': ApiClient.messageFromResponse(
            response,
            fallback: 'Đã gửi lại mã OTP. Vui lòng kiểm tra email.',
          ),
        };
      }
      log('Failed to resend email OTP: ${response.statusCode}', 'error');
      return {
        'status': 'error',
        'message': ApiClient.messageFromResponse(
          response,
          fallback: 'Gửi lại mã thất bại. Vui lòng thử lại sau.',
        ),
      };
    } catch (e) {
      log('Resend email OTP error: $e', 'error');
      return {
        'status': 'error',
        'message': 'Không thể kết nối máy chủ. Vui lòng thử lại.',
      };
    }
  }

  static Future<Map<String, String>> verifyEmailOtp(
    String email,
    String otp,
  ) async {
    try {
      final response = await ApiClient.post(
        '/user/verify-email-otp',
        body: {'email': email, 'otp': otp},
      );
      if (response.statusCode == 200) {
        return {
          'status': 'success',
          'message': ApiClient.messageFromResponse(
            response,
            fallback: 'Xác thực email thành công.',
          ),
        };
      } else {
        log('Failed to verify email OTP: ${response.statusCode}', 'error');
        if (response.statusCode != 500) {
          return {
            'status': 'error',
            'message': ApiClient.messageFromResponse(
              response,
              fallback: 'Xác thực email thất bại',
            ),
          };
        }
        return {
          'status': 'error',
          'message': 'Xác thực email thất bại do lỗi máy chủ',
        };
      }
    } catch (e) {
      log('Error verifying email OTP: $e', 'error');
      throw Exception('Error verifying email OTP: $e');
    }
  }
}
