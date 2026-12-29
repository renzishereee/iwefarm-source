import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/blog.dart';

const Duration _kTimeout = Duration(seconds: 20);

class BlogService {
  static Future<Map<String, dynamic>> fetchBlogs({
    int page = 1,
    int limit = 10,
  }) async {
    try {
      final response = await http.get(
        Uri.parse('${ApiEndpoints.blogs}page=$page'),
        headers: ApiEndpoints.noAuthHeader,
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);

        if (data['success'] == true && data['data'] != null) {
          final responseData = data['data'];
          final rawArticles =
              responseData is Map<String, dynamic>
                  ? responseData['articles']
                  : null;
          final articlesData = rawArticles is List ? rawArticles : const [];
          final pagination =
              responseData is Map<String, dynamic>
                  ? responseData['pagination'] ?? {}
                  : {};

          final blogs =
              articlesData
                  .whereType<Map>()
                  .map((json) => Blog.fromJson(Map<String, dynamic>.from(json)))
                  .toList();

          return {
            'blogs': blogs,
            'pagination': pagination,
            'hasMore': pagination['currentPage'] < pagination['totalPages'],
          };
        }
      }

      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không thể tải bài viết'),
      );
    } catch (e) {
      throw Exception('Error fetching blogs: $e');
    }
  }
}
