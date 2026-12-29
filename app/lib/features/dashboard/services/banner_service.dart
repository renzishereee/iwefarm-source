import 'dart:async';
import 'package:iwefarm/features/dashboard/data_models/banner.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';

const Duration _kTimeout = Duration(seconds: 20);

class BannerService {
  static Future<List<Banner>> fetchBanners() async {
    final url = Uri.parse('${ApiEndpoints.banners}?limit=100');
    final headers = ApiEndpoints.noAuthHeader;
    try {
      final response = await http.get(url, headers: headers).timeout(_kTimeout);
      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        final List<Map<String, dynamic>> banners =
            List<Map<String, dynamic>>.from(data['data'] ?? []);
        return banners.map((banner) => Banner.fromJson(banner)).toList();
      } else {
        log('Failed to load banners: ${response.statusCode}', 'error');
        log('Response body: ${response.reasonPhrase}', 'debug');
        return [];
      }
    } catch (e) {
      log('Error fetching banners: $e', 'error');
      throw Exception('Error fetching banners: $e');
    }
  }
}
