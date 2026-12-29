import 'package:iwefarm/core/theme/language_cubit.dart';

class ProductInCart {
  final int id;
  final String name;
  final String? nameEn;
  final String? description;
  final int price;
  final int? stock;
  final int? age;
  final int? careFeePerYear;
  final int? insuranceFeePerYear;
  final List<String> images;
  final String? slug;
  final String? type;
  final bool? isFeatured;
  final bool? isActive;

  ProductInCart({
    required this.id,
    required this.name,
    this.nameEn,
    this.description,
    required this.price,
    this.stock,
    this.age,
    this.careFeePerYear,
    this.insuranceFeePerYear,
    required this.images,
    this.slug,
    this.type,
    this.isFeatured,
    this.isActive,
  });

  static int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? fallback;
  }

  static int? _asNullableInt(dynamic value) {
    if (value == null) return null;
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value.toString());
  }

  static bool? _asNullableBool(dynamic value) {
    if (value == null) return null;
    if (value is bool) return value;
    if (value is num) return value != 0;
    final normalized = value.toString().toLowerCase();
    if (normalized == 'true') return true;
    if (normalized == 'false') return false;
    return null;
  }

  static List<String> _asStringList(dynamic value) {
    if (value is List) {
      return value
          .map((item) => item?.toString() ?? '')
          .where((item) => item.isNotEmpty)
          .toList();
    }
    final stringValue = value?.toString() ?? '';
    return stringValue.isEmpty ? [] : [stringValue];
  }

  factory ProductInCart.fromJson(Map<String, dynamic> json) {
    return ProductInCart(
      id: _asInt(json['id']),
      name: json['name']?.toString() ?? '',
      nameEn: json['name_en']?.toString(),
      description: json['description']?.toString(),
      price: _asInt(json['calculated_price'] ?? json['price']),
      stock: _asNullableInt(json['stock']),
      age: _asNullableInt(json['age']),
      careFeePerYear: _asNullableInt(json['care_fee_per_year']),
      insuranceFeePerYear: _asNullableInt(json['insurance_fee_per_year']),
      images: _asStringList(json['images']),
      slug: json['slug']?.toString(),
      type: json['type']?.toString(),
      isFeatured: _asNullableBool(json['is_featured']),
      isActive: _asNullableBool(json['is_active']),
    );
  }

  factory ProductInCart.fromProduct(dynamic product) {
    if (product is Map<String, dynamic>) {
      return ProductInCart.fromJson(product);
    }

    List<String> imageList = [];
    imageList = _asStringList(product.images);

    return ProductInCart(
      id: product.id,
      name: product.name,
      nameEn: product.nameEn,
      description: product.description,
      price: product.price,
      stock: product.stock ?? 0,
      age: product.age,
      careFeePerYear: product.defaultCareFeePerYear,
      insuranceFeePerYear: product.defaultInsuranceFeePerYear,
      images: imageList,
      slug: product.slug,
      type: product.type,
      isFeatured: product.isFeatured,
      isActive: product.isActive,
    );
  }

  String get displayName =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              nameEn != null &&
              nameEn!.trim().isNotEmpty)
          ? nameEn!
          : name;
}
