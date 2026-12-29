import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';

class AppContent {
  AppContent._();

  static final Map<String, String> _values = {};
  static const String _cacheKey = 'public_settings_cache_v1';

  static String get(String key, [String fallback = '']) {
    final v = _values[key];
    if (v == null || v.isEmpty) return fallback;
    return v;
  }

  static Future<void> loadFromCache() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(_cacheKey);
      if (raw == null || raw.isEmpty) return;
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        _values
          ..clear()
          ..addAll(decoded.map((k, v) => MapEntry(k.toString(), v?.toString() ?? '')));
      }
    } catch (_) {
    }
  }

  static Future<void> refresh() async {
    try {
      final res = await SettingsService.fetchPublicSettings();
      _values
        ..clear()
        ..addEntries(res.data.map((s) => MapEntry(s.key, s.value)));
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_cacheKey, jsonEncode(_values));
    } catch (_) {
    }
  }
}
