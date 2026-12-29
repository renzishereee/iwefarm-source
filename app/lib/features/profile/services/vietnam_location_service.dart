import 'dart:convert';
import 'package:flutter/services.dart';
import '../models/vietnam_location.dart';

class VietnamLocationService {
  static List<Province>? _cachedProvinces;
  static Map<String, List<Ward>>? _cachedWards;

  static Future<List<Province>> getProvinces() async {
    if (_cachedProvinces != null) {
      return _cachedProvinces!;
    }

    final String jsonString = await rootBundle.loadString(
      'assets/datas/datasetVietNam.json',
    );
    final decoded = json.decode(jsonString);
    final jsonData = decoded is List ? decoded : const [];

    _cachedProvinces =
        jsonData
            .whereType<Map>()
            .map((json) => Province.fromJson(Map<String, dynamic>.from(json)))
            .toList();
    _initializeWards(jsonData);

    return _cachedProvinces!;
  }

  static void _initializeWards(List<dynamic> jsonData) {
    _cachedWards = {};

    for (var provinceJson in jsonData) {
      if (provinceJson is! Map) continue;
      final province = Map<String, dynamic>.from(provinceJson);
      final provinceCode = province['Code']?.toString() ?? '';
      if (provinceCode.isEmpty) continue;
      final List<Ward> wards = [];

      final rawWards = province['Wards'];
      if (rawWards is List) {
        for (var wardJson in rawWards) {
          if (wardJson is! Map) continue;
          final wardMap = Map<String, dynamic>.from(wardJson);
          final ward = Ward(
            code: wardMap['Code']?.toString() ?? '',
            name: wardMap['Name']?.toString() ?? '',
            nameEn: wardMap['NameEn']?.toString() ?? '',
            fullName: wardMap['FullName']?.toString() ?? '',
            codeName: wardMap['CodeName']?.toString() ?? '',
            provinceCode: provinceCode,
          );
          wards.add(ward);
        }
      }

      _cachedWards![provinceCode] = wards;
    }
  }

  static List<Ward> getWardsByProvince(String provinceCode) {
    return _cachedWards?[provinceCode] ?? [];
  }

  static Province? getProvinceByCode(String code) {
    try {
      return _cachedProvinces?.firstWhere((province) => province.code == code);
    } catch (e) {
      return null;
    }
  }

  static Ward? getWardByCode(String code, String provinceCode) {
    final wards = _cachedWards?[provinceCode] ?? [];
    try {
      return wards.firstWhere((ward) => ward.code == code);
    } catch (e) {
      return null;
    }
  }
}
