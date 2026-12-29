class Plant {
  final int id;
  final String name;
  final String slug;
  final String description;
  final int price;
  final int? basePrice;
  final int? serviceFeeTotal;
  final int stock;
  final int age;
  final String type;
  final String? status;
  final bool isLocked;
  final String? birthDate;
  final int? userId;
  final int? gardenId;
  final String? gardenName;
  final int? bedId;
  final String? bedName;
  final int? cellId;
  final int? cellNumber;
  final bool isActive;
  final List<String> images;

  Plant({
    required this.id,
    required this.name,
    required this.slug,
    required this.description,
    required this.price,
    this.basePrice,
    this.serviceFeeTotal,
    required this.stock,
    required this.isLocked,
    required this.age,
    required this.type,
    this.status,
    this.birthDate,
    this.userId,
    this.gardenId,
    this.gardenName,
    this.bedId,
    this.bedName,
    this.cellId,
    this.cellNumber,
    required this.isActive,
    required this.images,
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

  static bool _asBool(dynamic value, {bool fallback = false}) {
    if (value is bool) return value;
    if (value is num) return value != 0;
    final normalized = value?.toString().toLowerCase();
    if (normalized == 'true') return true;
    if (normalized == 'false') return false;
    return fallback;
  }

  static Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  factory Plant.fromJson(Map<String, dynamic> json) {
    final rawImages = json['images'];
    return Plant(
      id: _asInt(json['id']),
      name: json['name']?.toString() ?? '',
      slug: json['slug']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      price: _asInt(
        json['price_with_services'] ?? json['display_price'] ?? json['price'],
      ),
      basePrice: json['base_price'] == null ? null : _asInt(json['base_price']),
      serviceFeeTotal:
          json['service_fee_total'] == null
              ? null
              : _asInt(json['service_fee_total']),
      stock: _asInt(json['stock']),
      age: _asInt(json['age']),
      type: json['type']?.toString() ?? '',
      status: json['status']?.toString(),
      isLocked: _asBool(json['is_locked']),
      birthDate: json['birth_date']?.toString(),
      userId: _asNullableInt(json['user_id']),
      gardenId: _asNullableInt(json['garden_id']),
      gardenName: json['garden_name']?.toString(),
      bedName: json['bed_name']?.toString(),
      bedId: _asNullableInt(json['bed_id']),
      cellId: _asNullableInt(json['cell_id']),
      cellNumber: _asNullableInt(json['cell_number']),
      isActive: _asBool(json['is_active'], fallback: true),
      images:
          rawImages is List
              ? rawImages
                  .map((image) => image?.toString() ?? '')
                  .where((image) => image.isNotEmpty)
                  .toList()
              : [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'slug': slug,
      'description': description,
      'price': price,
      'base_price': basePrice,
      'service_fee_total': serviceFeeTotal,
      'stock': stock,
      'age': age,
      'type': type,
      'status': status,
      'birth_date': birthDate,
      'user_id': userId,
      'garden_id': gardenId,
      'bed_id': bedId,
      'cell_id': cellId,
      'is_active': isActive,
      'images': images,
    };
  }

  bool get canHarvest {
    return age >= 4 &&
        (status?.toLowerCase() != 'harvested') &&
        !isLocked;
  }
}

class PlantsResponse {
  final List<Plant> products;
  final int totalPrice;
  final PaginationInfo pagination;

  PlantsResponse({
    required this.products,
    required this.totalPrice,
    required this.pagination,
  });

  factory PlantsResponse.fromJson(Map<String, dynamic> json) {
    final data = Plant._asMap(json['data']);
    final products = data['products'];
    return PlantsResponse(
      products:
          (products is List ? products : const [])
              .whereType<Map>()
              .map((item) => Plant.fromJson(Map<String, dynamic>.from(item)))
              .toList(),
      totalPrice: Plant._asInt(
        data['total_price_with_services'] ?? data['total_price'],
      ),
      pagination: PaginationInfo.fromJson(Plant._asMap(data['pagination'])),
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
      currentPage: Plant._asInt(json['currentPage'], fallback: 1),
      totalPages: Plant._asInt(json['totalPages'], fallback: 1),
      totalItems: Plant._asInt(json['totalItems']),
      itemsPerPage: Plant._asInt(json['itemsPerPage']),
    );
  }
}
