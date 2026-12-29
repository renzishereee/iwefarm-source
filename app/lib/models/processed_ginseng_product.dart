import 'abstract_product.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';

int _asInt(dynamic value, {int fallback = 0}) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? fallback;
}

bool _asBool(dynamic value) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  return value?.toString().toLowerCase() == 'true';
}

class ProcessedGinsengProduct implements AbstractProduct {
  @override
  final int id;
  @override
  final String name;
  final String? nameEn;
  @override
  final String? description;
  final String? descriptionEn;
  @override
  final String? slug;
  @override
  final int price;
  final int stock;
  final bool isFeatured;
  final int featuredOrder;
  final int soldQuantity;
  @override
  final dynamic images;
  final double percentDiscount;
  final int initSellingPrice;
  final String? tag;
  final String? tagEn;
  final String? color;

  ProcessedGinsengProduct({
    required this.id,
    required this.name,
    this.nameEn,
    this.description = '',
    this.descriptionEn,
    this.slug,
    required this.price,
    required this.stock,
    required this.isFeatured,
    required this.featuredOrder,
    required this.images,
    this.soldQuantity = 0,
    required this.percentDiscount,
    required this.initSellingPrice,
    this.tag,
    this.tagEn,
    this.color,
  });

  factory ProcessedGinsengProduct.fromJson(Map<String, dynamic> json) {
    return ProcessedGinsengProduct(
      id: _asInt(json['id']),
      name: json['name']?.toString() ?? '',
      nameEn: json['name_en']?.toString(),
      description: json['description']?.toString(),
      descriptionEn: json['description_en']?.toString(),
      slug: json['slug']?.toString(),
      price: _asInt(json['price']),
      stock: _asInt(json['stock']),
      isFeatured: _asBool(json['is_featured']),
      featuredOrder: _asInt(json['featured_order']),
      images: json['images'] as dynamic,
      soldQuantity: _asInt(json['sold_quantity']),
      percentDiscount:
          json['percent_discount'] != null
              ? double.tryParse(json['percent_discount'].toString()) ?? 0.0
              : 0.0,
      initSellingPrice: _asInt(json['init_selling_price']),
      tag: json['tag']?.toString(),
      tagEn: json['tag_en']?.toString(),
      color: json['color']?.toString(),
    );
  }

  String get displayName =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              nameEn != null &&
              nameEn!.trim().isNotEmpty)
          ? nameEn!
          : name;

  String? get displayDescription =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              descriptionEn != null &&
              descriptionEn!.trim().isNotEmpty)
          ? descriptionEn
          : description;

  String? get displayTag =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              tagEn != null &&
              tagEn!.trim().isNotEmpty)
          ? tagEn
          : tag;
}
