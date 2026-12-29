import 'dart:io' show Platform;

import 'package:package_info_plus/package_info_plus.dart';

import 'package:iwefarm/features/settings/models/setting.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';

class ForceUpdateResult {
  final bool required;
  final String title;
  final String message;
  final String? storeUrl;
  final String currentVersion;
  final String currentBuild;
  final int minBuild;

  const ForceUpdateResult({
    required this.required,
    required this.title,
    required this.message,
    required this.storeUrl,
    required this.currentVersion,
    required this.currentBuild,
    required this.minBuild,
  });
}

class ForceUpdateService {
  static const _enabledKey = 'force_update_enabled';
  static const _androidMinBuildKey = 'android_min_build';
  static const _iosMinBuildKey = 'ios_min_build';
  static const _titleKey = 'force_update_title';
  static const _messageKey = 'force_update_message';
  static const _androidStoreUrlKey = 'android_store_url';
  static const _iosStoreUrlKey = 'ios_store_url';

  static Future<ForceUpdateResult> check() async {
    final settings = await SettingsService.fetchPublicSettings();
    final packageInfo = await PackageInfo.fromPlatform();
    final platform = Platform.isIOS ? _Platform.ios : _Platform.android;
    final currentBuild = int.tryParse(packageInfo.buildNumber) ?? 0;
    final minBuild = _minBuild(settings, platform);
    final enabled = settings.boolValue(_enabledKey, defaultValue: false);

    return ForceUpdateResult(
      required: isUpdateRequired(
        enabled: enabled,
        currentBuild: currentBuild,
        minBuild: minBuild,
      ),
      title:
          settings.valueOf(_titleKey)?.trim().isNotEmpty == true
              ? settings.valueOf(_titleKey)!.trim()
              : 'Phiên bản mới đã sẵn sàng.',
      message:
          settings.valueOf(_messageKey)?.trim().isNotEmpty == true
              ? settings.valueOf(_messageKey)!.trim()
              : 'Vui lòng cập nhật ứng dụng để sử dụng các tiện ích mới nhất.',
      storeUrl: _storeUrl(settings, platform),
      currentVersion: packageInfo.version,
      currentBuild: packageInfo.buildNumber,
      minBuild: minBuild,
    );
  }

  static bool isUpdateRequired({
    required bool enabled,
    required int currentBuild,
    required int minBuild,
  }) {
    return enabled && minBuild > 0 && currentBuild < minBuild;
  }

  static int _minBuild(SettingsResponse settings, _Platform platform) {
    switch (platform) {
      case _Platform.ios:
        return settings.intValue(_iosMinBuildKey) ?? 0;
      case _Platform.android:
        return settings.intValue(_androidMinBuildKey) ?? 0;
    }
  }

  static String? _storeUrl(SettingsResponse settings, _Platform platform) {
    final value = switch (platform) {
      _Platform.ios => settings.valueOf(_iosStoreUrlKey),
      _Platform.android => settings.valueOf(_androidStoreUrlKey),
    };
    final trimmed = value?.trim();
    return trimmed == null || trimmed.isEmpty ? null : trimmed;
  }
}

enum _Platform { ios, android }
