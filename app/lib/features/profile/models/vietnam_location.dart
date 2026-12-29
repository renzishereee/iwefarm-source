class Province {
  final String code;
  final String name;
  final String nameEn;
  final String fullName;
  final String codeName;

  Province({
    required this.code,
    required this.name,
    required this.nameEn,
    required this.fullName,
    required this.codeName,
  });

  factory Province.fromJson(Map<String, dynamic> json) {
    return Province(
      code: json['Code']?.toString() ?? '',
      name: json['Name']?.toString() ?? '',
      nameEn: json['NameEn']?.toString() ?? '',
      fullName: json['FullName']?.toString() ?? '',
      codeName: json['CodeName']?.toString() ?? '',
    );
  }
}

class Ward {
  final String code;
  final String name;
  final String nameEn;
  final String fullName;
  final String codeName;
  final String provinceCode;

  Ward({
    required this.code,
    required this.name,
    required this.nameEn,
    required this.fullName,
    required this.codeName,
    required this.provinceCode,
  });

  factory Ward.fromJson(Map<String, dynamic> json) {
    return Ward(
      code: json['Code']?.toString() ?? '',
      name: json['Name']?.toString() ?? '',
      nameEn: json['NameEn']?.toString() ?? '',
      fullName: json['FullName']?.toString() ?? '',
      codeName: json['CodeName']?.toString() ?? '',
      provinceCode: json['ProvinceCode']?.toString() ?? '',
    );
  }
}
