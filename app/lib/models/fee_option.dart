int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? 0;
  return 0;
}

bool _asBool(dynamic value) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  if (value is String) return value == 'true' || value == '1';
  return false;
}

DateTime? _asDateTime(dynamic value) {
  if (value is! String || value.isEmpty) return null;
  return DateTime.tryParse(value);
}

class FeeOption {
  final int id;
  final int age;
  final String feeType;
  final int years;
  final int price;
  final String discountPercent;
  final bool isActive;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  FeeOption({
    required this.id,
    required this.age,
    required this.feeType,
    required this.years,
    required this.price,
    required this.discountPercent,
    required this.isActive,
    this.createdAt,
    this.updatedAt,
  });

  factory FeeOption.fromJson(Map<String, dynamic> json) {
    return FeeOption(
      id: _asInt(json['id']),
      age: _asInt(json['age']),
      feeType: '${json['fee_type'] ?? ''}',
      years: _asInt(json['years']),
      price: _asInt(json['price']),
      discountPercent: '${json['discount_percent'] ?? '0'}',
      isActive: _asBool(json['is_active']),
      createdAt: _asDateTime(json['created_at']),
      updatedAt: _asDateTime(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'age': age,
      'fee_type': feeType,
      'years': years,
      'price': price,
      'discount_percent': discountPercent,
      'is_active': isActive,
      'created_at': createdAt?.toIso8601String(),
      'updated_at': updatedAt?.toIso8601String(),
    };
  }
}

class FeeOptions {
  final List<FeeOption> careFees;
  final List<FeeOption> insuranceFees;

  FeeOptions({required this.careFees, required this.insuranceFees});

  factory FeeOptions.fromJson(Map<String, dynamic> json) {
    final careFees = json['care_fees'];
    final insuranceFees = json['insurance_fees'];
    return FeeOptions(
      careFees:
          (careFees is List ? careFees : const [])
              .whereType<Map>()
              .map(
                (item) => FeeOption.fromJson(Map<String, dynamic>.from(item)),
              )
              .toList(),
      insuranceFees:
          (insuranceFees is List ? insuranceFees : const [])
              .whereType<Map>()
              .map(
                (item) => FeeOption.fromJson(Map<String, dynamic>.from(item)),
              )
              .toList(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'care_fees': careFees.map((fee) => fee.toJson()).toList(),
      'insurance_fees': insuranceFees.map((fee) => fee.toJson()).toList(),
    };
  }
}
