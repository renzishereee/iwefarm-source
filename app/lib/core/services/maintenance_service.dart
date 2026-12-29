import 'package:iwefarm/features/settings/services/settings_service.dart';

class MaintenanceResult {
  final bool active;
  final String title;
  final String message;
  final String? webUrl;

  const MaintenanceResult({
    required this.active,
    required this.title,
    required this.message,
    this.webUrl,
  });
}

class MaintenanceService {
  static const _enabledKey = 'app_maintenance_enabled';
  static const _titleKey = 'app_maintenance_title';
  static const _messageKey = 'app_maintenance_message';
  static const _webUrlKey = 'app_maintenance_web_url';

  static Future<MaintenanceResult> check() async {
    final settings = await SettingsService.fetchPublicSettings();
    final enabled = settings.boolValue(_enabledKey, defaultValue: false);

    String pick(String key, String fallback) {
      final v = settings.valueOf(key)?.trim();
      return (v != null && v.isNotEmpty) ? v : fallback;
    }

    final webUrl = settings.valueOf(_webUrlKey)?.trim();

    return MaintenanceResult(
      active: enabled,
      title: pick(_titleKey, 'iWE FARM đang cập nhật hệ thống'),
      message: pick(
        _messageKey,
        'Trong thời gian cập nhật, Quý khách vui lòng sử dụng phiên bản Web tại iwefarm.vn.\nXin cảm ơn Quý khách!',
      ),
      webUrl: (webUrl != null && webUrl.isNotEmpty) ? webUrl : null,
    );
  }
}
