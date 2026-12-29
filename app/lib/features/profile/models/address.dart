bool _asBool(dynamic value) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  if (value is String) return value == 'true' || value == '1';
  return false;
}

class Address {
  final String? id;
  final String? name;
  final String? phone;
  final String address;
  final String? provinceCode;
  final String? provinceName;
  final String? wardCode;
  final String? wardName;
  final String? detailAddress;
  final bool isDefault;

  Address({
    this.id,
    this.name,
    this.phone,
    required this.address,
    this.provinceCode,
    this.provinceName,
    this.wardCode,
    this.wardName,
    this.detailAddress,
    required this.isDefault,
  });

  String get generatedId {
    final uniqueString =
        '${address}_${name ?? ''}_${phone ?? ''}_${provinceCode ?? ''}_${wardCode ?? ''}';
    return uniqueString
        .replaceAll(' ', '_')
        .replaceAll('\n', '_')
        .replaceAll(',', '_');
  }

  factory Address.fromJson(Map<String, dynamic> json) {
    return Address(
      id: json['id']?.toString(),
      name: json['name']?.toString(),
      phone: json['phone']?.toString(),
      address: '${json['address'] ?? ''}',
      provinceCode: json['province_code']?.toString(),
      provinceName: json['province_name']?.toString(),
      wardCode: json['ward_code']?.toString(),
      wardName: json['ward_name']?.toString(),
      detailAddress: json['detail_address']?.toString(),
      isDefault: _asBool(json['is_default']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      if (name != null) 'name': name,
      if (phone != null) 'phone': phone,
      'address': address,
      if (provinceCode != null) 'province_code': provinceCode,
      if (provinceName != null) 'province_name': provinceName,
      if (wardCode != null) 'ward_code': wardCode,
      if (wardName != null) 'ward_name': wardName,
      if (detailAddress != null) 'detail_address': detailAddress,
      'is_default': isDefault,
    };
  }

  Address copyWith({
    String? id,
    String? name,
    String? phone,
    String? address,
    String? provinceCode,
    String? provinceName,
    String? wardCode,
    String? wardName,
    String? detailAddress,
    bool? isDefault,
  }) {
    return Address(
      id: id ?? this.id,
      name: name ?? this.name,
      phone: phone ?? this.phone,
      address: address ?? this.address,
      provinceCode: provinceCode ?? this.provinceCode,
      provinceName: provinceName ?? this.provinceName,
      wardCode: wardCode ?? this.wardCode,
      wardName: wardName ?? this.wardName,
      detailAddress: detailAddress ?? this.detailAddress,
      isDefault: isDefault ?? this.isDefault,
    );
  }

  String get displayAddress {
    List<String> parts = [];
    if (detailAddress?.isNotEmpty == true) parts.add(detailAddress!);
    if (wardName?.isNotEmpty == true) parts.add(wardName!);
    if (provinceName?.isNotEmpty == true) parts.add(provinceName!);
    return parts.join(', ');
  }

  String get fullAddress {
    return '$detailAddress, $wardName, $provinceName';
  }

  String get shortAddress {
    if (detailAddress?.isNotEmpty == true && wardName?.isNotEmpty == true) {
      return '$detailAddress, $wardName';
    }
    return address;
  }
}
