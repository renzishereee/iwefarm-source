import 'package:iwefarm/core/theme/language_cubit.dart';

int _asInt(dynamic value, {int fallback = 0}) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? fallback;
  return fallback;
}

double _asDouble(dynamic value) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? 0;
  return 0;
}

bool _asBool(dynamic value) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  if (value is String) return value == 'true' || value == '1';
  return false;
}

DateTime _asDateTime(dynamic value) {
  if (value is String && value.isNotEmpty) {
    var parsed = DateTime.tryParse(value);
    if (parsed == null) return DateTime.now();
    final hasTz = value.contains('Z') ||
        RegExp(r'[+-]\d{2}:?\d{2}$').hasMatch(value);
    if (!hasTz && !parsed.isUtc) {
      parsed = DateTime.utc(
        parsed.year,
        parsed.month,
        parsed.day,
        parsed.hour,
        parsed.minute,
        parsed.second,
        parsed.millisecond,
      );
    }
    return parsed.toUtc();
  }
  return DateTime.now();
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

List<Map<String, dynamic>> _asMapList(dynamic value) {
  if (value is! List) return const [];
  return value
      .whereType<Map>()
      .map((item) => Map<String, dynamic>.from(item))
      .toList();
}

class SellOrder {
  final int id;
  final double price;
  final int quantity;
  final int remainingQuantity;
  final int? groupTreeCount;
  final int tradingTime;
  final String status;
  final DateTime createdAt;
  final int userId;
  final int productId;
  final List<PaymentMethod> paymentMethods;
  final int? sellerSuccessRate;
  final OrderUser user;
  final OrderProduct product;

  SellOrder({
    required this.id,
    required this.price,
    required this.quantity,
    required this.remainingQuantity,
    this.groupTreeCount,
    required this.tradingTime,
    required this.status,
    required this.createdAt,
    required this.userId,
    this.sellerSuccessRate,
    required this.productId,
    required this.paymentMethods,
    required this.user,
    required this.product,
  });

  factory SellOrder.fromJson(Map<String, dynamic> json) {
    return SellOrder(
      id: _asInt(json['id']),
      price: _asDouble(json['price']),
      quantity: _asInt(json['quantity']),
      remainingQuantity: _asInt(json['remaining_quantity']),
      groupTreeCount: json['group_tree_count'] == null ? null : _asInt(json['group_tree_count']),
      tradingTime: _asInt(json['trading_time']),
      status: '${json['status'] ?? ''}',
      createdAt: _asDateTime(json['created_at']),
      userId: _asInt(json['user_id'] ?? json['UserId']),
      productId: _asInt(json['product_id']),
      paymentMethods:
          _asMapList(
            json['SellOrderPaymentMethods'],
          ).map(PaymentMethod.fromJson).toList(),
      sellerSuccessRate: json['seller_success_rate'] == null
          ? null
          : _asInt(json['seller_success_rate']),
      user: OrderUser.fromJson(_asMap(json['User'])),
      product: OrderProduct.fromJson(_asMap(json['Product'])),
    );
  }

  String get formattedPrice {
    final formatted = price.toStringAsFixed(0).replaceAllMapped(
      RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
      (Match m) => '${m[1]},',
    );
    return LanguageCubit.currentLanguageCode == 'en'
        ? '$formatted VND'
        : '$formatted đ';
  }

  int get displayQuantity => (groupTreeCount != null && groupTreeCount! > 0)
      ? groupTreeCount!
      : remainingQuantity;

  bool get hasMultiple => displayQuantity > 1;

  String get unitTimesQuantityText {
    return LanguageCubit.currentLanguageCode == 'en'
        ? '$formattedPrice × $displayQuantity plants'
        : '$formattedPrice × $displayQuantity cây';
  }

  String get availabilityText {
    return LanguageCubit.currentLanguageCode == 'en'
        ? 'Remaining: $remainingQuantity/$quantity plants'
        : 'Còn lại: $remainingQuantity/$quantity cây';
  }

  bool get isActive => status == 'active';
}

class PaymentMethod {
  final int id;
  final String paymentMethod;

  PaymentMethod({required this.id, required this.paymentMethod});

  factory PaymentMethod.fromJson(Map<String, dynamic> json) {
    return PaymentMethod(
      id: _asInt(json['id']),
      paymentMethod: '${json['payment_method'] ?? ''}',
    );
  }

  String get displayName {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    switch (paymentMethod.toLowerCase()) {
      case 'point':
        return isEn ? 'Point Wallet' : 'Ví Điểm';
      case 'banking':
        return isEn ? 'Bank Transfer' : 'Chuyển khoản';
      case 'cash':
        return isEn ? 'Cash' : 'Tiền mặt';
      default:
        return paymentMethod;
    }
  }

  String get iconName {
    switch (paymentMethod.toLowerCase()) {
      case 'point':
        return 'wallet';
      case 'banking':
        return 'account_balance';
      case 'cash':
        return 'payments';
      default:
        return 'payment';
    }
  }
}

class OrderUser {
  final int id;
  final String fullName;
  final double? ratingAvg;
  final int ratingCount;
  final int completedTrades;

  OrderUser({
    required this.id,
    required this.fullName,
    this.ratingAvg,
    this.ratingCount = 0,
    this.completedTrades = 0,
  });

  factory OrderUser.fromJson(Map<String, dynamic> json) {
    final rawRating = json['rating_avg'];
    return OrderUser(
      id: _asInt(json['id']),
      fullName:
          json['full_name'] != null
              ? '${json['full_name']}'
              : (LanguageCubit.currentLanguageCode == 'en'
                  ? 'Unknown User'
                  : 'Người dùng ẩn danh'),
      ratingAvg: rawRating == null
          ? null
          : (rawRating is num ? rawRating.toDouble() : double.tryParse(rawRating.toString())),
      ratingCount: _asInt(json['rating_count']),
      completedTrades: _asInt(json['completed_trades_count']),
    );
  }
}

class OrderProduct {
  final int id;
  final String name;
  final String? nameEn;
  final int age;
  final String status;
  final String code;
  final DateTime birthDate;
  final List<String> images;
  final Cell? cell;
  final List<ProductService> productServices;

  OrderProduct({
    required this.id,
    required this.name,
    this.nameEn,
    required this.age,
    required this.status,
    this.code = '',
    required this.birthDate,
    required this.images,
    this.cell,
    required this.productServices,
  });

  factory OrderProduct.fromJson(Map<String, dynamic> json) {
    final services =
        _asMapList(
          json['ProductServices'],
        ).map(ProductService.fromJson).toList();
    final rawImages = json['images'];

    return OrderProduct(
      id: _asInt(json['id']),
      name: '${json['name'] ?? ''}',
      nameEn: json['name_en']?.toString(),
      age: _asInt(json['age']),
      status: '${json['status'] ?? ''}',
      code: '${json['code'] ?? ''}',
      birthDate: _asDateTime(json['birth_date']),
      images:
          rawImages is List ? rawImages.map((e) => e.toString()).toList() : [],
      cell: json['Cell'] != null ? Cell.fromJson(_asMap(json['Cell'])) : null,
      productServices: services,
    );
  }

  String get primaryImage => images.isNotEmpty ? images.first : '';

  String get displayName =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              nameEn != null &&
              nameEn!.trim().isNotEmpty)
          ? nameEn!
          : name;

  String get ageText =>
      LanguageCubit.currentLanguageCode == 'en'
          ? '$age years old'
          : '$age tuổi';

  String get displayStatus {
    if (LanguageCubit.currentLanguageCode != 'en') return status;
    switch (status.trim().toLowerCase()) {
      case 'cây khỏe':
        return 'Healthy plant';
      case 'cây đang ra hoa':
        return 'Flowering';
      case 'cây đã thu hoạch':
        return 'Harvested';
      default:
        return status;
    }
  }
}

class Cell {
  final int id;
  final int number;
  final Bed? bed;

  Cell({required this.id, required this.number, this.bed});

  factory Cell.fromJson(Map<String, dynamic> json) {
    return Cell(
      id: _asInt(json['id']),
      number: _asInt(json['number']),
      bed: json['Bed'] != null ? Bed.fromJson(_asMap(json['Bed'])) : null,
    );
  }

  String get cellNumber =>
      LanguageCubit.currentLanguageCode == 'en' ? 'Cell $number' : 'Ô $number';
}

class Bed {
  final int id;
  final String name;
  final Garden? garden;

  Bed({required this.id, required this.name, this.garden});

  factory Bed.fromJson(Map<String, dynamic> json) {
    return Bed(
      id: _asInt(json['id']),
      name: '${json['name'] ?? ''}',
      garden:
          json['Garden'] != null
              ? Garden.fromJson(_asMap(json['Garden']))
              : null,
    );
  }
}

class Garden {
  final int id;
  final String name;
  final String location;

  Garden({required this.id, required this.name, required this.location});

  factory Garden.fromJson(Map<String, dynamic> json) {
    return Garden(
      id: _asInt(json['id']),
      name: '${json['name'] ?? ''}',
      location: '${json['location'] ?? ''}',
    );
  }

  String get fullLocation => '$name - $location';
}

class ProductService {
  final String serviceType;
  final DateTime startDate;
  final DateTime endDate;
  final String status;

  ProductService({
    required this.serviceType,
    required this.startDate,
    required this.endDate,
    required this.status,
  });

  factory ProductService.fromJson(Map<String, dynamic> json) {
    return ProductService(
      serviceType: '${json['service_type'] ?? ''}',
      startDate: _asDateTime(json['start_date']),
      endDate: _asDateTime(json['end_date']),
      status: '${json['status'] ?? ''}',
    );
  }

  String get displayName {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    switch (serviceType) {
      case 'care':
        return isEn ? 'Care' : 'Chăm sóc';
      case 'insurance':
        return isEn ? 'Insurance' : 'Đảm bảo';
      default:
        return serviceType;
    }
  }

  int get daysRemaining {
    return endDate.difference(DateTime.now()).inDays;
  }

  bool get isExpired => status == 'expired' || daysRemaining <= 0;
  bool get isCancelled => status == 'cancelled';
  bool get isWarning => daysRemaining > 0 && daysRemaining <= 30;

  String get remainingText {
    final isEn = LanguageCubit.currentLanguageCode == 'en';
    if (isExpired) return isEn ? 'Expired' : 'Đã hết hạn';
    final now = DateTime.now();
    final e = endDate;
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
    return isEn ? 'Remaining: ${parts.join(' ')}' : 'Còn ${parts.join(' ')}';
  }

  String get formattedEndDate {
    final d = endDate;
    return '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';
  }
}

class SellOrdersResponse {
  final bool success;
  final List<SellOrder> data;
  final Pagination pagination;

  SellOrdersResponse({
    required this.success,
    required this.data,
    required this.pagination,
  });

  factory SellOrdersResponse.fromJson(Map<String, dynamic> json) {
    return SellOrdersResponse(
      success: _asBool(json['success']),
      data: _asMapList(json['data']).map(SellOrder.fromJson).toList(),
      pagination: Pagination.fromJson(_asMap(json['pagination'])),
    );
  }
}

class Pagination {
  final int currentPage;
  final int totalPages;
  final int totalItems;
  final int itemsPerPage;

  Pagination({
    required this.currentPage,
    required this.totalPages,
    required this.totalItems,
    required this.itemsPerPage,
  });

  factory Pagination.fromJson(Map<String, dynamic> json) {
    return Pagination(
      currentPage: _asInt(json['currentPage'], fallback: 1),
      totalPages: _asInt(json['totalPages'], fallback: 1),
      totalItems: _asInt(json['totalItems']),
      itemsPerPage: _asInt(json['itemsPerPage'], fallback: 15),
    );
  }

  bool get hasNextPage => currentPage < totalPages;
  bool get hasPreviousPage => currentPage > 1;
}
