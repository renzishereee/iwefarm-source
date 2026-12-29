class PlantAgeGroup {
  final int age;
  final int totalStock;

  PlantAgeGroup({required this.age, required this.totalStock});

  static int _asInt(dynamic value) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? 0;
  }

  factory PlantAgeGroup.fromJson(Map<String, dynamic> json) {
    return PlantAgeGroup(
      age: _asInt(json['age']),
      totalStock: _asInt(json['total_stock']),
    );
  }

  Map<String, dynamic> toJson() {
    return {'age': age, 'total_stock': totalStock};
  }
}

class PlantAgeGroupResponse {
  final List<PlantAgeGroup> ageGroups;
  final String message;

  PlantAgeGroupResponse({required this.ageGroups, required this.message});

  factory PlantAgeGroupResponse.fromJson(Map<String, dynamic> json) {
    final data = json['data'];
    return PlantAgeGroupResponse(
      ageGroups:
          (data is List ? data : const [])
              .whereType<Map>()
              .map(
                (item) =>
                    PlantAgeGroup.fromJson(Map<String, dynamic>.from(item)),
              )
              .toList(),
      message: json['message']?.toString() ?? '',
    );
  }
}
