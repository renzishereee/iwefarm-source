import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/core/core.dart';

class PhoneLoginService {
  static Future<Map<String, dynamic>> sendLoginOtp(String phone) async {
    try {
      final response = await ApiClient.post(
        '/user/send-login-otp',
        body: {'phone': phone},
      );
      if (response.statusCode == 200) {
        return {
          'status': 'success',
          'message': ApiClient.messageFromResponse(response, fallback: 'Đã gửi mã OTP'),
        };
      }
      return {
        'status': 'error',
        'message': ApiClient.messageFromResponse(response, fallback: 'Không gửi được mã OTP'),
      };
    } catch (e) {
      log('Error sendLoginOtp: $e', 'error');
      return {'status': 'error', 'message': 'Lỗi khi gửi mã OTP: $e'};
    }
  }

  static Future<Map<String, dynamic>> loginWithPhone({
    required String phone,
    required String otp,
    String? fcmToken,
  }) async {
    try {
      final response = await ApiClient.post(
        '/user/login-phone',
        body: {'phone': phone, 'otp': otp},
      );

      if (response.statusCode == 200) {
        final data = ApiClient.decodeObject(response);
        final rawData = data['data'];
        final dataMap =
            rawData is Map ? Map<String, dynamic>.from(rawData) : const {};

        final prefs = await SharedPreferences.getInstance();
        final token = dataMap['token']?.toString();
        if (token != null) {
          await prefs.setString('access_token', token);
        }

        final rawUserData = dataMap['user'];
        final userData =
            rawUserData is Map ? Map<String, dynamic>.from(rawUserData) : null;
        if (userData != null) {
          if (userData['id'] != null) {
            await prefs.setString('user_id', userData['id'].toString());
          }
          if (userData['referral_code'] != null) {
            await prefs.setString(
              'referral_code',
              userData['referral_code'].toString(),
            );
          }
        }

        if (fcmToken != null && fcmToken.isNotEmpty) {
          try {
            await ApiClient.post(
              '/notifications/fcm-token',
              authenticated: true,
              body: {
                'fcm_token': fcmToken,
                'language': LanguageCubit.currentLanguageCode,
              },
            );
          } catch (e) {
            log('Failed to send FCM token after phone login: $e', 'warn');
          }
        }

        return {
          'status': 'success',
          'message': data['message'] ?? 'Đăng nhập thành công',
          'data': data['data'],
        };
      } else if (response.statusCode == 400 ||
          response.statusCode == 401 ||
          response.statusCode == 403 ||
          response.statusCode == 404 ||
          response.statusCode == 429) {
        return {
          'status': 'error',
          'message': ApiClient.messageFromResponse(
            response,
            fallback: 'Đăng nhập thất bại',
          ),
        };
      } else {
        log('Failed to login with phone: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'error');
        return {
          'status': 'error',
          'message': 'Đăng nhập thất bại do lỗi máy chủ',
        };
      }
    } catch (e) {
      log('Error logging in with phone: $e', 'error');
      return {'status': 'error', 'message': 'Đã xảy ra lỗi khi đăng nhập: $e'};
    }
  }

  static Future<Map<String, dynamic>> loginWithPhonePassword({
    required String phone,
    required String password,
    String? fcmToken,
  }) async {
    try {
      final response = await ApiClient.post(
        '/user/login-phone-password',
        body: {'phone': phone, 'password': password},
      );

      if (response.statusCode == 200) {
        final data = ApiClient.decodeObject(response);
        final rawData = data['data'];
        final dataMap =
            rawData is Map ? Map<String, dynamic>.from(rawData) : const {};

        final prefs = await SharedPreferences.getInstance();
        final token = dataMap['token']?.toString();
        if (token != null) {
          await prefs.setString('access_token', token);
        }

        final rawUserData = dataMap['user'];
        final userData =
            rawUserData is Map ? Map<String, dynamic>.from(rawUserData) : null;
        if (userData != null) {
          if (userData['id'] != null) {
            await prefs.setString('user_id', userData['id'].toString());
          }
          if (userData['referral_code'] != null) {
            await prefs.setString(
              'referral_code',
              userData['referral_code'].toString(),
            );
          }
        }

        if (fcmToken != null && fcmToken.isNotEmpty) {
          try {
            await ApiClient.post(
              '/notifications/fcm-token',
              authenticated: true,
              body: {
                'fcm_token': fcmToken,
                'language': LanguageCubit.currentLanguageCode,
              },
            );
          } catch (e) {
            log('Failed to send FCM token after phone-password login: $e', 'warn');
          }
        }

        return {
          'status': 'success',
          'message': data['message'] ?? 'Đăng nhập thành công',
          'data': data['data'],
        };
      } else if (response.statusCode == 400 ||
          response.statusCode == 401 ||
          response.statusCode == 403 ||
          response.statusCode == 404 ||
          response.statusCode == 429) {
        return {
          'status': 'error',
          'message': ApiClient.messageFromResponse(
            response,
            fallback: 'Đăng nhập thất bại',
          ),
        };
      } else {
        log('Failed to login with phone password: ${response.statusCode}', 'error');
        return {
          'status': 'error',
          'message': 'Đăng nhập thất bại do lỗi máy chủ',
        };
      }
    } catch (e) {
      log('Error logging in with phone password: $e', 'error');
      return {'status': 'error', 'message': 'Đã xảy ra lỗi khi đăng nhập: $e'};
    }
  }
}
