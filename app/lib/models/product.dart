import 'abstract_product.dart';
import 'fee_option.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';

extension ListFirstOrNull<T> on List<T> {
  T? get firstOrNull => isEmpty ? null : first;
}

class ProductCareHistory {
  final int id;
  final String scope;
  final String title;
  final String? description;
  final String? careDate;
  final String? status;
  final String? note;
  final List<String> images;
  final String? creatorName;

  ProductCareHistory({
    required this.id,
    required this.scope,
    required this.title,
    this.description,
    this.careDate,
    this.status,
    this.note,
    this.images = const [],
    this.creatorName,
  });

  factory ProductCareHistory.fromJson(Map<String, dynamic> json) {
    final rawImages = json['images'];
    final images =
        rawImages is List
            ? rawImages
                .map((image) => image.toString())
                .where((image) => image.isNotEmpty)
                .toList()
            : <String>[];

    return ProductCareHistory(
      id: _parseInt(json['id']),
      scope: (json['scope'] ?? 'bed').toString(),
      title: (json['title'] ?? 'Cập nhật chăm sóc').toString(),
      description: json['description']?.toString(),
      careDate: json['care_date']?.toString(),
      status: json['status']?.toString(),
      note: json['note']?.toString(),
      images: images,
      creatorName: json['creator_name']?.toString(),
    );
  }

  String get scopeName => scope == 'product' ? 'Riêng cây' : 'Chung luống';

  String get formattedCareDate {
    if (careDate == null) return '';
    final date = DateTime.tryParse(careDate!);
    if (date == null) return careDate!;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }
}

int _parseInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? 0;
}

int? _parseNullableInt(dynamic value) {
  if (value == null) return null;
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value.toString());
}

bool? _parseNullableBool(dynamic value) {
  if (value == null) return null;
  if (value is bool) return value;
  if (value is num) return value != 0;
  final normalized = value.toString().toLowerCase();
  if (normalized == 'true') return true;
  if (normalized == 'false') return false;
  return null;
}

DateTime? _parseDate(dynamic value) {
  final raw = value?.toString();
  if (raw == null || raw.isEmpty) return null;
  return DateTime.tryParse(raw);
}

Map<String, dynamic> _parseMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

class Product implements AbstractProduct {
  @override
  final int id;
  @override
  final String name;
  final String? nameEn;
  @override
  final String slug;
  @override
  final String? description;
  final String? descriptionEn;
  @override
  final int price;
  final int? basePrice;
  final int? dynamicCareFee;
  final int? dynamicGuaranteeFee;
  final int stock;
  final int? age;
  final String?
  type;
  @override
  final dynamic images;
  final int? categoryId;
  final int? userId;
  final int? gardenId;
  final int? bedId;
  final int? cellId;
  final bool? isActive;
  final String? status;
  final DateTime? birthDate;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final String? gardenName;
  final String? bedName;
  final int? cellNumber;
  final FeeOptions? feeOptions;
  final String? qrCodeBase64;
  final List<ProductCareHistory> careHistories;

  Product({
    required this.id,
    required this.name,
    this.nameEn,
    required this.slug,
    this.description = '',
    this.descriptionEn,
    required this.price,
    this.basePrice,
    this.dynamicCareFee,
    this.dynamicGuaranteeFee,
    required this.stock,
    this.age,
    this.type,
    required this.images,
    this.categoryId,
    this.userId,
    this.gardenId,
    this.bedId,
    this.cellId,
    this.isActive,
    this.status,
    this.birthDate,
    this.createdAt,
    this.updatedAt,
    this.gardenName,
    this.bedName,
    this.cellNumber,
    this.feeOptions,
    this.qrCodeBase64,
    this.careHistories = const [],
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    final feeOptionsMap = _parseMap(json['fee_options']);
    final rawCareHistories = json['care_histories'];
    return Product(
      id: _parseInt(json['id']),
      name: json['name']?.toString() ?? '',
      nameEn: json['name_en']?.toString(),
      slug: json['slug']?.toString() ?? '',
      description: json['description']?.toString(),
      descriptionEn: json['description_en']?.toString(),
      price: _parseInt(json['price']),
      basePrice: _parseNullableInt(json['base_price']),
      dynamicCareFee: _parseNullableInt(json['dynamic_care_fee']),
      dynamicGuaranteeFee: _parseNullableInt(json['dynamic_guarantee_fee']),
      stock: _parseInt(json['stock']),
      age: _parseNullableInt(json['age']),
      type: json['type']?.toString(),
      images: json['images'] as dynamic,
      categoryId: _parseNullableInt(json['category_id']),
      userId: _parseNullableInt(json['user_id']),
      gardenId: _parseNullableInt(json['garden_id']),
      bedId: _parseNullableInt(json['bed_id']),
      cellId: _parseNullableInt(json['cell_id']),
      isActive: _parseNullableBool(json['is_active']),
      status: json['status']?.toString(),
      birthDate: _parseDate(json['birth_date']),
      createdAt: _parseDate(json['created_at']),
      updatedAt: _parseDate(json['updated_at']),
      gardenName: json['garden_name']?.toString(),
      bedName: json['bed_name']?.toString(),
      cellNumber: _parseNullableInt(json['cell_number']),
      feeOptions:
          feeOptionsMap.isEmpty ? null : FeeOptions.fromJson(feeOptionsMap),
      qrCodeBase64: json['qr_code_base64']?.toString(),
      careHistories:
          (rawCareHistories is List ? rawCareHistories : const [])
              .whereType<Map>()
              .map(
                (history) => ProductCareHistory.fromJson(
                  Map<String, dynamic>.from(history),
                ),
              )
              .toList(),
    );
  }

  bool get hasDynamicPricing => birthDate != null && (basePrice ?? 0) > 0;

  int get effectivePrice => hasDynamicPricing ? basePrice! : price;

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
}
