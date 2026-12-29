import 'package:iwefarm/core/core.dart';
import 'dart:convert';
import 'package:iwefarm/features/profile/models/user_profile.dart';
import 'package:iwefarm/features/profile/models/downline_user.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/features/auth/services/auth_service.dart';

class ProfileService {
  static Future<UserProfile?> fetchMyProfile() async {
    try {
      final response = await ApiUtils.authenticatedRequest(
        'GET',
        Uri.parse(ApiEndpoints.profile),
      );

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        log('Raw API response: ${response.body}', 'debug');

        if (data['success'] == true && data['data'] != null) {
          log('Parsing profile data: ${data['data']}', 'debug');
          try {
            final profile = UserProfile.fromJson(data['data']);
            log('Profile parsed successfully', 'success');

            if (profile.id != null) {
              final prefs = await SharedPreferences.getInstance();
              await prefs.setString('user_id', profile.id.toString());
            }

            return profile;
          } catch (parseError) {
            log('Error parsing profile: $parseError', 'error');
            return null;
          }
        } else {
          log('Invalid profile data format', 'error');
          return null;
        }
      } else if (response.statusCode == 401) {
        log('Unauthorized (401) - clearing tokens', 'warning');
        await AuthService.logout();
        return null;
      } else {
        log('Failed to load profile: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return null;
      }
    } catch (e) {
      log('Error fetching profile: $e', 'error');
      return null;
    }
  }

  static Future<bool> deleteAccount() async {
    try {
      final response = await ApiUtils.authenticatedRequest(
        'DELETE',
        Uri.parse(ApiEndpoints.deleteAccount),
      );

      if (response.statusCode == 200 || response.statusCode == 204) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        return data.isEmpty || data['success'] != false;
      } else {
        log('Failed to delete account: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return false;
      }
    } catch (e) {
      log('Error deleting account: $e', 'error');
      return false;
    }
  }

  static Future<Map<String, String>> changePassword(
    String oldPassword,
    String newPassword,
    String confirmPassword,
  ) async {
    try {
      final Map<String, dynamic> reqBody = {
        'new_password': newPassword,
        'confirm_password': confirmPassword,
      };
      if (oldPassword.trim().isNotEmpty) {
        reqBody['old_password'] = oldPassword.trim();
      }
      final response = await ApiUtils.authenticatedRequest(
        'POST',
        Uri.parse(ApiEndpoints.changePassword),
        body: jsonEncode(reqBody),
      );
      final data = ApiResponseUtils.tryDecodeMap(response);

      if (response.statusCode == 200) {
        if (data['success'] == true) {
          return {
            'success': 'true',
            'message': data['message'] ?? 'Thay đổi mật khẩu thành công.',
          };
        }

        return {
          'success': 'false',
          'message': ApiResponseUtils.message(
            response,
            fallback: 'Thay đổi mật khẩu thất bại.',
          ),
        };
      } else {
        return {
          'success': 'false',
          'message': ApiResponseUtils.message(
            response,
            fallback: 'Lỗi server. Vui lòng thử lại sau.',
          ),
        };
      }
    } catch (e) {
      log('Error changing password: $e', 'error');
      return {'success': 'false', 'message': 'Lỗi kết nối. Vui lòng thử lại.'};
    }
  }

  static Future<Map<String, String>> setReferralCode(String referralCode) async {
    try {
      final response = await ApiUtils.authenticatedRequest(
        'POST',
        Uri.parse(ApiEndpoints.setReferralCode),
        body: jsonEncode({'referral_code': referralCode}),
      );
      final data = ApiResponseUtils.tryDecodeMap(response);
      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': 'true',
          'message': data['message'] ?? 'Đã cập nhật người giới thiệu',
        };
      }
      return {
        'success': 'false',
        'message': ApiResponseUtils.message(
          response,
          fallback: 'Cập nhật mã giới thiệu thất bại',
        ),
      };
    } catch (e) {
      log('Error setReferralCode: $e', 'error');
      return {'success': 'false', 'message': 'Lỗi kết nối. Vui lòng thử lại.'};
    }
  }

  static Future<DownlineResponse?> fetchDownlineUsers() async {
    try {
      log('Fetching downline users', 'debug');
      final url = ApiEndpoints.downlineUsers;

      final response = await ApiUtils.authenticatedRequest(
        'GET',
        Uri.parse(url),
      );

      log('Downline users response status: ${response.statusCode}', 'debug');
      log('Downline users response body: ${response.body}', 'debug');

      if (response.statusCode == 200) {
        final jsonData = ApiResponseUtils.tryDecodeMap(response);
        if (jsonData['success'] == true) {
          return DownlineResponse.fromJson(jsonData);
        } else {
          log(
            'Failed to fetch downline users: ${jsonData['message']}',
            'error',
          );
          return null;
        }
      } else {
        log('Failed to fetch downline users: ${response.statusCode}', 'error');
        return null;
      }
    } catch (e) {
      log('Error fetching downline users: $e', 'error');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchInvitedFriends() async {
    try {
      final response = await ApiUtils.authenticatedRequest(
        'GET',
        Uri.parse(ApiEndpoints.invitedFriends),
      );
      if (response.statusCode == 200) {
        final jsonData = ApiResponseUtils.tryDecodeMap(response);
        if (jsonData['success'] == true && jsonData['data'] is Map) {
          return Map<String, dynamic>.from(jsonData['data']);
        }
      }
      log('Failed to fetch invited friends: ${response.statusCode}', 'error');
      return null;
    } catch (e) {
      log('Error fetching invited friends: $e', 'error');
      return null;
    }
  }
}
