class BankInfo {
  final int id;
  final String name;
  final String code;
  final String bin;
  final String shortName;
  final String logo;
  final int transferSupported;
  final int lookupSupported;
  final String shortNameAlt;
  final int support;
  final int isTransfer;
  final String? swiftCode;

  BankInfo({
    required this.id,
    required this.name,
    required this.code,
    required this.bin,
    required this.shortName,
    required this.logo,
    required this.transferSupported,
    required this.lookupSupported,
    required this.shortNameAlt,
    required this.support,
    required this.isTransfer,
    this.swiftCode,
  });

  factory BankInfo.fromJson(Map<String, dynamic> json) {
    return BankInfo(
      id: json['id'] ?? 0,
      name: json['name'] ?? '',
      code: json['code'] ?? '',
      bin: json['bin'] ?? '',
      shortName: json['shortName'] ?? '',
      logo: json['logo'] ?? '',
      transferSupported: json['transferSupported'] ?? 0,
      lookupSupported: json['lookupSupported'] ?? 0,
      shortNameAlt: json['short_name'] ?? '',
      support: json['support'] ?? 0,
      isTransfer: json['isTransfer'] ?? 0,
      swiftCode: json['swift_code'],
    );
  }

  String get displayName {
    return shortName.isNotEmpty ? shortName : name;
  }

  String get fullName {
    return name;
  }

  bool get supportsTransfer {
    return transferSupported == 1 || isTransfer == 1;
  }

  bool get supportsLookup {
    return lookupSupported == 1;
  }
}