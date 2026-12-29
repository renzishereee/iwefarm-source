import 'dart:async';
import 'package:iwefarm/models/category.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';

const Duration _kTimeout = Duration(seconds: 20);

class CategoryService {
  static Future<List<Category>> fetchCategories({int page = 1}) async {
    final url = Uri.parse('${ApiEndpoints.categories}page=$page');
    final headers = ApiEndpoints.noAuthHeader;
    try {
      final response = await http.get(url, headers: headers).timeout(_kTimeout);
      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        final responseData = data['data'];
        final List<Map<String, dynamic>> categories =
            List<Map<String, dynamic>>.from(
              responseData is Map<String, dynamic>
                  ? responseData['categories'] ?? []
                  : [],
            );
        return categories
            .map((category) => Category.fromJson(category))
            .toList();
      } else {
        log('Failed to load categories: ${response.statusCode}', 'error');
        log('Response body: ${response.reasonPhrase}', 'debug');
        return [];
      }
    } catch (e) {
      log('Error fetching categories: $e', 'error');
      throw Exception('Error fetching categories: $e');
    }
  }
}
