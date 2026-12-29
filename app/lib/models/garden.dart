int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? 0;
}

int? _asNullableInt(dynamic value) {
  if (value == null) return null;
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value.toString());
}

bool _asBool(dynamic value) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  return value?.toString().toLowerCase() == 'true';
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

class Garden {
  final int id;
  final String name;
  final String? description;
  final String? location;
  final String? imageUrl;
  final List<Bed>? beds;

  Garden({
    required this.id,
    required this.name,
    this.description,
    this.location,
    this.imageUrl,
    this.beds,
  });

  factory Garden.fromJson(Map<String, dynamic> json) {
    final beds = json['Beds'];
    return Garden(
      id: _asInt(json['id']),
      name: json['name']?.toString() ?? '',
      description: json['description']?.toString(),
      location: json['location']?.toString(),
      imageUrl: json['image_url']?.toString(),
      beds:
          beds is List
              ? beds
                  .whereType<Map>()
                  .map((bed) => Bed.fromJson(Map<String, dynamic>.from(bed)))
                  .toList()
              : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'description': description,
      'location': location,
      'image_url': imageUrl,
      'Beds': beds?.map((bed) => bed.toJson()).toList(),
    };
  }
}

class Bed {
  final int id;
  final String name;
  final int? age;
  final int? column;
  final int? cellCount;
  final Garden? garden;
  final List<String> images;

  Bed({
    required this.id,
    required this.name,
    required this.age,
    this.column,
    this.cellCount,
    this.garden,
    this.images = const [],
  });

  String? get coverImage => images.isNotEmpty ? images.first : null;

  factory Bed.fromJson(Map<String, dynamic> json) {
    final garden = _asMap(json['Garden']);
    return Bed(
      id: _asInt(json['id']),
      name: json['name']?.toString() ?? '',
      age: _asNullableInt(json['age']),
      column: _asNullableInt(json['column']),
      cellCount: _asNullableInt(json['cell_count']),
      garden: garden.isEmpty ? null : Garden.fromJson(garden),
      images: (json['images'] is List)
          ? (json['images'] as List).whereType<String>().where((e) => e.trim().isNotEmpty).toList()
          : const [],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'age': age,
      'column': column,
      'cell_count': cellCount,
      'images': images,
      'Garden': garden?.toJson(),
    };
  }
}

class Cell {
  final int id;
  final int number;
  final int bedId;
  final bool occupied;
  final Bed? bed;
  final Map<String, dynamic>? product;
  final int? userId;

  Cell({
    required this.id,
    required this.number,
    required this.bedId,
    this.occupied = false,
    this.bed,
    this.product,
    this.userId,
  });

  factory Cell.fromJson(Map<String, dynamic> json) {
    final bed = _asMap(json['Bed']);
    final product = _asMap(json['Product']);
    return Cell(
      id: _asInt(json['id']),
      number: _asInt(json['number']),
      bedId: _asInt(json['bed_id']),
      occupied: _asBool(json['occupied']),
      bed: bed.isEmpty ? null : Bed.fromJson(bed),
      product: product.isEmpty ? null : product,
      userId: _asNullableInt(json['user_id']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'number': number,
      'bed_id': bedId,
      'occupied': occupied,
      'Bed': bed?.toJson(),
      'Product': product,
      'user_id': userId,
    };
  }
}

class CellAssignmentResponse {
  final bool success;
  final String message;
  final int? cellId;
  final int? productId;
  final int? productAge;
  final int? bedAge;

  CellAssignmentResponse({
    required this.success,
    required this.message,
    this.cellId,
    this.productId,
    this.productAge,
    this.bedAge,
  });

  factory CellAssignmentResponse.fromJson(Map<String, dynamic> json) {
    return CellAssignmentResponse(
      success: json['success'] ?? false,
      message: json['message'] ?? '',
      cellId: json['cell_id'],
      productId: json['product_id'],
      productAge: json['product_age'],
      bedAge: json['bed_age'],
    );
  }
}
