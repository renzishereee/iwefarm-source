import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/settings/models/setting.dart';

const Duration _kTimeout = Duration(seconds: 20);

class SettingsService {
  static Future<SettingsResponse> fetchPublicSettings() async {
    final headers = ApiEndpoints.noAuthHeader;
    final response = await http.get(
      Uri.parse(ApiEndpoints.appSettings),
      headers: headers,
    ).timeout(_kTimeout);

    if (response.statusCode == 200) {
      final jsonData = ApiResponseUtils.tryDecodeMap(response);
      return SettingsResponse.fromJson(jsonData);
    }

    throw Exception(
      ApiResponseUtils.message(response, fallback: 'Không thể tải cài đặt'),
    );
  }
}
