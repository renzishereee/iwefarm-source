import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';

const Duration _kTimeout = Duration(seconds: 20);

class PinService {
  static String _message(http.Response response, {required String fallback}) {
    return ApiResponseUtils.message(response, fallback: fallback);
  }

  static Future<PinStatusResponse> getPinStatus() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      log('Getting PIN status from: ${ApiEndpoints.pinStatus}', 'debug');

      final response = await http.get(
        Uri.parse(ApiEndpoints.pinStatus),
        headers: headers,
      ).timeout(_kTimeout);

      log(
        'PIN status response: status=${response.statusCode}, body=${response.body}',
        'debug',
      );

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return PinStatusResponse.fromJson(jsonResponse);
      } else {
        throw Exception(
          _message(response, fallback: 'Không thể lấy trạng thái PIN'),
        );
      }
    } catch (e) {
      log('Error getting PIN status: $e', 'error');
      throw Exception('Error getting PIN status: $e');
    }
  }

  static Future<bool> createPin(String pin, String confirmPin) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({'pin': pin, 'confirm_pin': confirmPin});

      final response = await http.post(
        Uri.parse(ApiEndpoints.createPin),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return jsonResponse['success'] ?? false;
      } else {
        throw Exception(_message(response, fallback: 'Không thể tạo PIN'));
      }
    } catch (e) {
      throw Exception('Error creating PIN: $e');
    }
  }

  static Future<bool> changePin(
    String currentPin,
    String newPin,
    String confirmNewPin,
  ) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({
        'current_pin': currentPin,
        'new_pin': newPin,
        'confirm_new_pin': confirmNewPin,
      });

      final response = await http.put(
        Uri.parse(ApiEndpoints.changePin),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return jsonResponse['success'] ?? false;
      } else {
        throw Exception(_message(response, fallback: 'Không thể đổi PIN'));
      }
    } catch (e) {
      throw Exception('Error changing PIN: $e');
    }
  }

  static Future<bool> togglePin(bool pinEnabled, String? pin) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({
        'pin_enabled': pinEnabled,
        if (pin != null) 'pin': pin,
      });

      log(
        'Sending toggle PIN request: pinEnabled=$pinEnabled, hasPin=${pin != null}',
        'debug',
      );

      final response = await http.put(
        Uri.parse(ApiEndpoints.togglePin),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      log(
        'Toggle PIN response: status=${response.statusCode}, body=${response.body}',
        'debug',
      );

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        final success = jsonResponse['success'] ?? false;
        log('Toggle PIN success: $success', 'debug');
        return success;
      } else {
        final message = _message(response, fallback: 'Không thể cập nhật PIN');
        log('Toggle PIN failed: $message', 'error');
        throw Exception(message);
      }
    } catch (e) {
      log('Error in togglePin: $e', 'error');
      throw Exception('Error toggling PIN: $e');
    }
  }

  static Future<bool> verifyPin(String pin) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({'pin': pin});

      final response = await http.post(
        Uri.parse(ApiEndpoints.verifyPin),
        headers: headers,
        body: jsonEncode({'pin': pin}),
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return jsonResponse['success'] ?? false;
      } else {
        throw Exception(_message(response, fallback: 'PIN không chính xác'));
      }
    } catch (e) {
      throw Exception('Error verifying PIN: $e');
    }
  }

  static Future<bool> removePin(String pin) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({'pin': pin});

      final response = await http.delete(
        Uri.parse(ApiEndpoints.removePin),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return jsonResponse['success'] ?? false;
      } else {
        throw Exception(_message(response, fallback: 'Không thể xóa PIN'));
      }
    } catch (e) {
      throw Exception('Error removing PIN: $e');
    }
  }

  static Future<Map<String, dynamic>?> requestResetPinOtp({String? phone}) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.post(
        Uri.parse('${ApiEndpoints.baseUrl}/pin/otp/request'),
        headers: headers,
        body: json.encode(phone != null && phone.isNotEmpty ? {'phone': phone} : {}),
      );
      final data = json.decode(response.body);
      return data is Map<String, dynamic> ? data : Map<String, dynamic>.from(data as Map);
    } catch (e) {
      return null;
    }
  }

  static Future<Map<String, dynamic>?> resetPinByOtp({
    required String code,
    required String pin,
    required String confirmPin,
    String? phone,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.post(
        Uri.parse('${ApiEndpoints.baseUrl}/pin/otp/reset'),
        headers: headers,
        body: json.encode({
          'code': code,
          'pin': pin,
          'confirm_pin': confirmPin,
          if (phone != null && phone.isNotEmpty) 'phone': phone,
        }),
      );
      final data = json.decode(response.body);
      return data is Map<String, dynamic> ? data : Map<String, dynamic>.from(data as Map);
    } catch (e) {
      return null;
    }
  }

  static Future<bool> forgotPin(String email) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({'email': email});

      final response = await http.post(
        Uri.parse(ApiEndpoints.forgotPin),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return jsonResponse['success'] ?? false;
      } else {
        throw Exception(
          _message(response, fallback: 'Không thể gửi email đặt lại PIN'),
        );
      }
    } catch (e) {
      throw Exception('Error sending reset email: $e');
    }
  }

  static Future<bool> resetPin(
    String token,
    String pin,
    String confirmPin,
  ) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = json.encode({
        'token': token,
        'pin': pin,
        'confirm_pin': confirmPin,
      });

      final response = await http.post(
        Uri.parse(ApiEndpoints.resetPin),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonResponse = ApiResponseUtils.tryDecodeMap(response);
        return jsonResponse['success'] ?? false;
      } else {
        throw Exception(_message(response, fallback: 'Không thể đặt lại PIN'));
      }
    } catch (e) {
      throw Exception('Error resetting PIN: $e');
    }
  }
}

class PinStatusResponse {
  final bool success;
  final PinStatusData data;

  PinStatusResponse({required this.success, required this.data});

  factory PinStatusResponse.fromJson(Map<String, dynamic> json) {
    return PinStatusResponse(
      success: json['success'] ?? false,
      data: PinStatusData.fromJson(json['data'] ?? {}),
    );
  }
}

class PinStatusData {
  final bool hasPin;
  final bool pinEnabled;
  final bool canEnablePin;
  final String securityLevel;

  PinStatusData({
    required this.hasPin,
    required this.pinEnabled,
    required this.canEnablePin,
    required this.securityLevel,
  });

  factory PinStatusData.fromJson(Map<String, dynamic> json) {
    return PinStatusData(
      hasPin: json['has_pin'] ?? false,
      pinEnabled: json['pin_enabled'] ?? false,
      canEnablePin: json['can_enable_pin'] ?? false,
      securityLevel: json['security_level'] ?? 'low',
    );
  }
}
