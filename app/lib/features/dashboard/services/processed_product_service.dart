import 'dart:async';
import 'package:iwefarm/models/models.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:flutter/foundation.dart';

const Duration _kTimeout = Duration(seconds: 20);

class ProcessedProductService {
  static Future<List<ProcessedGinsengProduct>> fetchFeaturedProducts({
    int page = 1,
    int limit = 10,
  }) async {
    String url = '${ApiEndpoints.featuredProduct}limit=$limit&page=$page';

    final uri = Uri.parse(url);
    final headers = ApiEndpoints.noAuthHeader;

    try {
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        final productData = data['data'];
        if (listEquals(productData, [])) {
          return [];
        }

        final List<Map<String, dynamic>> products =
            List<Map<String, dynamic>>.from(productData ?? []);
        return products
            .map((product) => ProcessedGinsengProduct.fromJson(product))
            .toList();
      } else {
        log(
          'Failed to load featured products: ${response.statusCode}',
          'error',
        );
        log('Response body: ${response.reasonPhrase}', 'debug');
        return [];
      }
    } catch (e) {
      log('Error fetching featured products: $e', 'error');
      throw Exception('Error fetching featured products: $e');
    }
  }

  static Future<List<ProcessedGinsengProduct>> fetchProcessedProducts({
    int page = 1,
    int limit = 10,
  }) async {
    String url = '${ApiEndpoints.processedProducts}limit=$limit&page=$page';

    final uri = Uri.parse(url);
    final headers = ApiEndpoints.noAuthHeader;

    try {
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);

        if (data['success'] == true && data['data'] != null) {
          final List<dynamic> productsJson = data['data']['products'] ?? [];
          return productsJson
              .map((json) => ProcessedGinsengProduct.fromJson(json))
              .toList();
        } else {
          log('Invalid response format', 'error');
          return [];
        }
      } else {
        log(
          'Failed to load processed products: ${response.statusCode}',
          'error',
        );
        log('Response body: ${response.reasonPhrase}', 'debug');
        return [];
      }
    } catch (e) {
      log('Error fetching processed products: $e', 'error');
      throw Exception('Error fetching processed products: $e');
    }
  }
}
