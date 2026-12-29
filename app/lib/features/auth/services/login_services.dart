import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/core/core.dart';

class LoginService {
  static Future<void> _persistSession(
    Map<String, dynamic> data, {
    String? fcmToken,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    final rawData = data['data'];
    final dataMap =
        rawData is Map ? Map<String, dynamic>.from(rawData) : const {};
    final token = dataMap['token']?.toString() ?? '';
    await prefs.setString('access_token', token);

    final rawUserData = dataMap['user'];
    final userData =
        rawUserData is Map ? Map<String, dynamic>.from(rawUserData) : null;
    if (userData != null && userData['id'] != null) {
      await prefs.setString('user_id', userData['id'].toString());
      await prefs.setString(
        'referral_code',
        userData['referral_code']?.toString() ?? '',
      );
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
        log('Failed to send FCM token after login: $e', 'warn');
      }
    }
  }

  static Future<Map<String, String>> login(
    String email,
    String password, {
    String? fcmToken,
  }) async {
    try {
      final response = await ApiClient.post(
        '/user/login',
        body: {'email': email, 'password': password},
      );

      if (response.statusCode == 200) {
        final data = ApiClient.decodeObject(response);
        await _persistSession(data, fcmToken: fcmToken);
        return {'status': 'success', 'message': 'Login successful'};
      } else {
        log('Login Failed: ${response.statusCode}', 'error');
        if (response.statusCode != 500) {
          return {
            'status': 'error',
            'message': ApiClient.messageFromResponse(
              response,
              fallback: 'Login failed',
            ),
          };
        }
        return {
          'status': 'error',
          'message': 'Login failed due to server error',
        };
      }
    } catch (e) {
      log('Error call API login: $e', 'error');
      throw Exception('Error call API login: $e');
    }
  }

  static Future<Map<String, String>> loginWithSocial({
    required String firebaseToken,
    required String provider,
    String? fullName,
    String? fcmToken,
  }) async {
    try {
      final response = await ApiClient.post(
        '/user/login-social',
        body: {
          'firebase_token': firebaseToken,
          'provider': provider,
          if (fullName != null && fullName.trim().isNotEmpty)
            'full_name': fullName.trim(),
        },
      );

      if (response.statusCode == 200) {
        final data = ApiClient.decodeObject(response);
        await _persistSession(data, fcmToken: fcmToken);
        return {
          'status': 'success',
          'message': data['message']?.toString() ?? 'Đăng nhập thành công',
        };
      }

      return {
        'status': 'error',
        'message': ApiClient.messageFromResponse(
          response,
          fallback: 'Đăng nhập thất bại',
        ),
      };
    } catch (e) {
      log('Error call API social login: $e', 'error');
      throw Exception('Error call API social login: $e');
    }
  }
}
