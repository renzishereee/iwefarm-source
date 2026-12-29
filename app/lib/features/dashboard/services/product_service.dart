import 'dart:async';
import 'package:iwefarm/models/models.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';

const Duration _kTimeout = Duration(seconds: 20);

class ProductService {
  static Future<List<Product>> fetchProducts({
    int page = 1,
    int limit = 10,
    String? age,
    int? categoryId,
    int? ageMin,
    int? ageMax,
  }) async {
    final baseUri = Uri.parse(ApiEndpoints.products);
    final queryParameters = <String, String>{
      ...baseUri.queryParameters,
      'page': page.toString(),
      'limit': limit.toString(),
      if (age != null) 'age': age.toString(),
      if (categoryId != null && categoryId > 0)
        'category_id': categoryId.toString(),
      if (ageMin != null) 'age_min': ageMin.toString(),
      if (ageMax != null) 'age_max': ageMax.toString(),
    }..removeWhere((key, value) => key.isEmpty);

    final uri = baseUri.replace(queryParameters: queryParameters);
    final headers = ApiEndpoints.noAuthHeader;

    try {
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);

        if (data['data'] != null && data['data']['products'] != null) {
          final productResponse = ProductResponse.fromJson(data);
          return productResponse.products;
        }

        final List<Map<String, dynamic>> products =
            List<Map<String, dynamic>>.from(data['data']['products'] ?? []);
        return products.map((product) => Product.fromJson(product)).toList();
      } else {
        log('Failed to load products: ${response.statusCode}', 'error');
        log('Response body: ${response.reasonPhrase}', 'debug');
        return [];
      }
    } catch (e) {
      log('Error fetching products: $e', 'error');
      throw Exception('Error fetching products: $e');
    }
  }

  static Future<ProductResponse?> fetchProductsWithPagination({
    int page = 1,
    int limit = 10,
    int? age,
    int? categoryId,
    int? ageMin,
    int? ageMax,
  }) async {
    final baseUri = Uri.parse(ApiEndpoints.products);
    final queryParameters = <String, String>{
      ...baseUri.queryParameters,
      'page': page.toString(),
      'limit': limit.toString(),
      if (age != null) 'age': age.toString(),
      if (categoryId != null && categoryId > 0)
        'category_id': categoryId.toString(),
      if (ageMin != null) 'age_min': ageMin.toString(),
      if (ageMax != null) 'age_max': ageMax.toString(),
    }..removeWhere((key, value) => key.isEmpty);

    final uri = baseUri.replace(queryParameters: queryParameters);
    final headers = ApiEndpoints.noAuthHeader;

    try {
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          return ProductResponse.fromJson(data);
        }
      } else {
        log('Failed to load products: ${response.statusCode}', 'error');
        log('Response body: ${response.reasonPhrase}', 'debug');
      }
    } catch (e) {
      log('Error fetching products: $e', 'error');
    }
    return null;
  }

  static Future<Product?> fetchProductDetail(String slug) async {
    try {
      log('Fetching product detail for slug: $slug', 'debug');
      final headers = ApiEndpoints.noAuthHeader;
      final url = ApiEndpoints.productDetails(slug);

      log('Fetching product detail from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Product detail response status: ${response.statusCode}', 'debug');

      if (response.statusCode == 200) {
        final jsonData = ApiResponseUtils.tryDecodeMap(response);
        if (jsonData['success'] == true && jsonData['data'] != null) {
          return Product.fromJson(jsonData['data']);
        } else {
          throw Exception(
            jsonData['message'] ?? 'Failed to fetch product detail',
          );
        }
      } else {
        log('Fetch product detail failed: ${response.statusCode}', 'error');
        throw Exception(
          'Failed to fetch product detail: ${response.statusCode}',
        );
      }
    } catch (e) {
      log('Error fetching product detail: $e', 'error');
      rethrow;
    }
  }
}
