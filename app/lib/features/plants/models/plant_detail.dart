import 'package:iwefarm/core/theme/language_cubit.dart';

class ProductService {
  final int id;
  final String serviceType;
  final String startDate;
  final String endDate;
  final String status;
  final int? amount;

  ProductService({
    required this.id,
    required this.serviceType,
    required this.startDate,
    required this.endDate,
    required this.status,
    this.amount,
  });

  factory ProductService.fromJson(Map<String, dynamic> json) {
    return ProductService(
      id: _parseInt(json['id']),
      serviceType: json['service_type']?.toString() ?? '',
      startDate: json['start_date']?.toString() ?? '',
      endDate: json['end_date']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      amount: _parseNullableInt(json['amount_paid']),
    );
  }

  String get serviceTypeName {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    switch (serviceType.toLowerCase()) {
      case 'care':
        return isEn ? 'Care' : 'Chăm sóc';
      case 'insurance':
        return isEn ? 'Plant protection' : 'Bảo vệ cây';
      default:
        return serviceType;
    }
  }

  String get statusName {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    switch (status.toLowerCase()) {
      case 'active':
        return isEn ? 'Active' : 'Đang hoạt động';
      case 'expired':
        return isEn ? 'Expired' : 'Đã hết hạn';
      case 'cancelled':
        return isEn ? 'Cancelled' : 'Đã hủy';
      case 'extended':
        return isEn ? 'Extended' : 'Đã gia hạn';
      default:
        return status;
    }
  }

  String get formattedStartDate {
    final date = DateTime.tryParse(startDate);
    if (date == null) return startDate;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }

  String get formattedEndDate {
    final date = DateTime.tryParse(endDate);
    if (date == null) return endDate;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }

  DateTime? get endDateTime => DateTime.tryParse(endDate);

  bool get isExpired {
    final e = endDateTime;
    return e != null && !e.isAfter(DateTime.now());
  }

  int get daysRemaining {
    final e = endDateTime;
    if (e == null) return 0;
    final d = e.difference(DateTime.now()).inDays;
    return d < 0 ? 0 : d;
  }

  bool get isExpiringSoon => !isExpired && endDateTime != null && daysRemaining <= 60;

  String get remainingText {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    final e = endDateTime;
    if (e == null) return '';
    final now = DateTime.now();
    if (!e.isAfter(now)) return isEn ? 'Expired' : 'Đã hết hạn';

    int years = e.year - now.year;
    int months = e.month - now.month;
    int days = e.day - now.day;
    if (days < 0) {
      months -= 1;
      days += DateTime(e.year, e.month, 0).day;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    final parts = <String>[];
    if (years > 0) parts.add(isEn ? '$years yr' : '$years năm');
    if (months > 0) parts.add(isEn ? '$months mo' : '$months tháng');
    if (days > 0 && years == 0) parts.add(isEn ? '$days d' : '$days ngày');
    if (parts.isEmpty) {
      final d = days > 0 ? days : daysRemaining;
      parts.add(isEn ? '$d d' : '$d ngày');
    }
    return isEn ? 'Remaining ${parts.join(' ')}' : 'Còn ${parts.join(' ')}';
  }
}

class PlantCareHistory {
  final int id;
  final String scope;
  final String title;
  final String? description;
  final String? careDate;
  final String? status;
  final String? note;
  final List<String> images;
  final String? creatorName;

  PlantCareHistory({
    required this.id,
    required this.scope,
    required this.title,
    this.description,
    this.careDate,
    this.status,
    this.note,
    required this.images,
    this.creatorName,
  });

  factory PlantCareHistory.fromJson(Map<String, dynamic> json) {
    final rawImages = json['images'];
    final images =
        rawImages is List
            ? rawImages
                .map((image) => image.toString())
                .where((image) => image.isNotEmpty)
                .toList()
            : <String>[];

    return PlantCareHistory(
      id: _parseInt(json['id']),
      scope: (json['scope'] ?? 'bed').toString(),
      title:
          (json['title'] ??
                  (LanguageCubit.currentLanguageCode == 'en'
                      ? 'Care update'
                      : 'Cập nhật chăm sóc'))
              .toString(),
      description: json['description']?.toString(),
      careDate: json['care_date']?.toString(),
      status: json['status']?.toString(),
      note: json['note']?.toString(),
      images: images,
      creatorName: json['creator_name']?.toString(),
    );
  }

  String get scopeName {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    if (scope == 'product') {
      return isEn ? 'This plant' : 'Riêng cây';
    }
    return isEn ? 'Whole bed' : 'Chung luống';
  }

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

bool _parseBool(dynamic value, {bool fallback = false}) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  final normalized = value?.toString().toLowerCase();
  if (normalized == 'true') return true;
  if (normalized == 'false') return false;
  return fallback;
}

Map<String, dynamic> _parseMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

class PlantDetail {
  final int id;
  final String name;
  final String? nameEn;
  final String slug;
  final String? code;
  final String description;
  final String? descriptionEn;
  final int price;
  final int? basePrice;
  final int? serviceFeeTotal;
  final int stock;
  final int age;
  final String type;
  final int? userId;
  final int? categoryId;
  final int? gardenId;
  final String? gardenName;
  final int? bedId;
  final String? bedName;
  final int? cellId;
  final int? cellNumber;
  final String? status;
  final String? birthDate;
  final String? cameraUrl;
  final String? cameraUsername;
  final String? cameraPassword;
  final String? productDetailQr;
  final bool isActive;
  final bool isLocked;
  final String createdAt;
  final String updatedAt;
  final List<String> images;
  final List<ProductService> productServices;
  final List<PlantCareHistory> careHistories;

  PlantDetail({
    required this.id,
    required this.name,
    this.nameEn,
    required this.slug,
    this.code,
    required this.description,
    this.descriptionEn,
    required this.price,
    this.basePrice,
    this.serviceFeeTotal,
    required this.stock,
    required this.age,
    required this.type,
    this.userId,
    this.categoryId,
    this.gardenId,
    this.gardenName,
    this.bedId,
    this.bedName,
    this.cellId,
    this.cellNumber,
    this.status,
    this.birthDate,
    this.cameraUrl,
    this.cameraUsername,
    this.cameraPassword,
    this.productDetailQr,
    required this.isActive,
    required this.isLocked,
    required this.createdAt,
    required this.updatedAt,
    required this.images,
    required this.productServices,
    required this.careHistories,
  });

  factory PlantDetail.fromJson(Map<String, dynamic> json) {
    final rawImages = json['images'];
    final rawServices = json['product_services'];
    final rawCareHistories = json['care_histories'];
    return PlantDetail(
      id: _parseInt(json['id']),
      name: json['name']?.toString() ?? '',
      nameEn: json['name_en']?.toString(),
      slug: json['slug']?.toString() ?? '',
      code: json['code']?.toString(),
      description: json['description']?.toString() ?? '',
      descriptionEn: json['description_en']?.toString(),
      price: _parseInt(
        json['price_with_services'] ?? json['display_price'] ?? json['price'],
      ),
      basePrice: _parseNullableInt(json['base_price']),
      serviceFeeTotal: _parseNullableInt(json['service_fee_total']),
      stock: _parseInt(json['stock']),
      age: _parseInt(json['age']),
      type: json['type']?.toString() ?? '',
      userId: _parseNullableInt(json['user_id']),
      categoryId: _parseNullableInt(json['category_id']),
      gardenId: _parseNullableInt(json['garden_id']),
      gardenName: json['garden_name']?.toString(),
      bedId: _parseNullableInt(json['bed_id']),
      bedName: json['bed_name']?.toString(),
      cellId: _parseNullableInt(json['cell_id']),
      cellNumber: _parseNullableInt(json['cell_number']),
      status: json['status']?.toString(),
      birthDate: json['birth_date']?.toString(),
      cameraUrl: json['camera_url']?.toString(),
      cameraUsername: json['camera_username']?.toString(),
      cameraPassword: json['camera_password']?.toString(),
      productDetailQr: json['product_detail_qr']?.toString(),
      isActive: _parseBool(json['is_active'], fallback: true),
      isLocked: _parseBool(json['is_locked']),
      createdAt: json['created_at']?.toString() ?? '',
      updatedAt: json['updated_at']?.toString() ?? '',
      images:
          rawImages is List
              ? rawImages
                  .map((image) => image?.toString() ?? '')
                  .where((image) => image.isNotEmpty)
                  .toList()
              : [],
      productServices:
          (rawServices is List ? rawServices : const [])
              .whereType<Map>()
              .map(
                (service) =>
                    ProductService.fromJson(Map<String, dynamic>.from(service)),
              )
              .toList(),
      careHistories:
          (rawCareHistories is List ? rawCareHistories : const [])
              .whereType<Map>()
              .map(
                (history) => PlantCareHistory.fromJson(
                  Map<String, dynamic>.from(history),
                ),
              )
              .toList(),
    );
  }

  String get formattedPrice {
    return price.toString().replaceAllMapped(
      RegExp(r'\B(?=(\d{3})+(?!\d))'),
      (match) => '.',
    );
  }

  String get displayName =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              nameEn != null &&
              nameEn!.trim().isNotEmpty)
          ? nameEn!
          : name;

  String get displayDescription =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              descriptionEn != null &&
              descriptionEn!.trim().isNotEmpty)
          ? descriptionEn!
          : description;

  String get ageText {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    return isEn ? '$age years old' : '$age năm tuổi';
  }

  String get locationText {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    List<String> locationParts = [];
    if (gardenName != null) {
      locationParts.add(isEn ? 'Garden: $gardenName' : 'Vườn: $gardenName');
    }
    if (bedName != null) {
      locationParts.add(isEn ? 'Bed: $bedName' : 'Luống: $bedName');
    }
    if (cellNumber != null) {
      locationParts.add(isEn ? 'Cell: $cellNumber' : 'Ô: $cellNumber');
    }

    return locationParts.isEmpty
        ? (isEn ? 'No location information' : 'Chưa có thông tin vị trí')
        : locationParts.join(' • ');
  }

  String get formattedCreatedAt {
    final date = DateTime.tryParse(createdAt);
    if (date == null) return createdAt;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }

  String get formattedUpdatedAt {
    final date = DateTime.tryParse(updatedAt);
    if (date == null) return updatedAt;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }

  String? get formattedBirthDate {
    if (birthDate == null) return null;
    final date = DateTime.tryParse(birthDate!);
    if (date == null) return birthDate;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }
}

class PlantDetailResponse {
  final bool success;
  final PlantDetail data;

  PlantDetailResponse({required this.success, required this.data});

  factory PlantDetailResponse.fromJson(Map<String, dynamic> json) {
    return PlantDetailResponse(
      success: _parseBool(json['success']),
      data: PlantDetail.fromJson(_parseMap(json['data'])),
    );
  }
}
