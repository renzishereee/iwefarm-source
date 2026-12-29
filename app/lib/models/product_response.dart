import 'product.dart';

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

int _asInt(dynamic value, {int fallback = 0}) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? fallback;
}

class ProductResponse {
  final List<Product> products;
  final PaginationInfo pagination;

  ProductResponse({required this.products, required this.pagination});

  factory ProductResponse.fromJson(Map<String, dynamic> json) {
    final data = _asMap(json['data']);
    final products = data['products'];
    return ProductResponse(
      products:
          (products is List ? products : const [])
              .whereType<Map>()
              .map((item) => Product.fromJson(Map<String, dynamic>.from(item)))
              .toList(),
      pagination: PaginationInfo.fromJson(_asMap(data['pagination'])),
    );
  }
}

class PaginationInfo {
  final int currentPage;
  final int totalPages;
  final int totalItems;
  final int itemsPerPage;

  PaginationInfo({
    required this.currentPage,
    required this.totalPages,
    required this.totalItems,
    required this.itemsPerPage,
  });

  factory PaginationInfo.fromJson(Map<String, dynamic> json) {
    return PaginationInfo(
      currentPage: _asInt(json['currentPage'], fallback: 1),
      totalPages: _asInt(json['totalPages'], fallback: 1),
      totalItems: _asInt(json['totalItems']),
      itemsPerPage: _asInt(json['itemsPerPage']),
    );
  }
}
