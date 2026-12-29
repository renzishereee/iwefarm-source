import 'package:iwefarm/core/theme/language_cubit.dart';

class SettingItem {
  final String key;
  final String value;
  final String? description;
  final bool isPublic;
  final String? type;

  SettingItem({
    required this.key,
    required this.value,
    this.description,
    required this.isPublic,
    this.type,
  });

  factory SettingItem.fromJson(Map<String, dynamic> json) {
    final rawIsPublic = json['is_public'];
    return SettingItem(
      key: json['key']?.toString() ?? '',
      value: json['value']?.toString() ?? '',
      description: json['description']?.toString() ?? json['desc']?.toString(),
      isPublic:
          rawIsPublic == null
              ? true
              : rawIsPublic is bool
              ? rawIsPublic
              : rawIsPublic.toString().toLowerCase() == 'true',
      type: json['type']?.toString(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'key': key,
      'value': value,
      'description': description,
      'is_public': isPublic,
      'type': type,
    };
  }
}

class SettingsResponse {
  final bool success;
  final List<SettingItem> data;

  SettingsResponse({required this.success, required this.data});

  factory SettingsResponse.fromJson(Map<String, dynamic> json) {
    final rawData = json['data'];
    final items = <SettingItem>[];
    if (rawData is List) {
      for (final e in rawData) {
        if (e is Map<String, dynamic>) {
          items.add(SettingItem.fromJson(e));
        } else if (e is Map) {
          items.add(SettingItem.fromJson(Map<String, dynamic>.from(e)));
        }
      }
    }

    return SettingsResponse(success: json['success'] == true, data: items);
  }

  Map<String, SettingItem> get byKey {
    return {for (final s in data) s.key: s};
  }

  String? valueOf(String key) => byKey[key]?.value;

  String? localizedValueOf(String key) {
    if (LanguageCubit.currentLanguageCode == 'en') {
      final en = byKey['${key}_en']?.value.trim();
      if (en != null && en.isNotEmpty) return en;
    }
    return valueOf(key);
  }

  String? localizedDescriptionOf(String key) {
    if (LanguageCubit.currentLanguageCode == 'en') {
      final en = byKey['${key}_en']?.description?.trim();
      if (en != null && en.isNotEmpty) return en;
    }
    return byKey[key]?.description;
  }

  bool boolValue(String key, {bool defaultValue = false}) {
    final v = valueOf(key);
    if (v == null) return defaultValue;
    final low = v.toLowerCase();
    if (low == '1' || low == 'true' || low == 'yes') return true;
    if (low == '0' || low == 'false' || low == 'no') return false;
    return defaultValue;
  }

  int? intValue(String key) {
    final v = valueOf(key);
    if (v == null) return null;
    return int.tryParse(v);
  }
}
