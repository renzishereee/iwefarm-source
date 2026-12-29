import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:gal/gal.dart';
import 'package:path_provider/path_provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:share_plus/share_plus.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/features/profile/models/user_profile.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/features/settings/models/setting.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class InviteFriendsPage extends StatefulWidget {
  const InviteFriendsPage({Key? key}) : super(key: key);

  @override
  State<InviteFriendsPage> createState() => _InviteFriendsPageState();
}

class _InviteFriendsPageState extends State<InviteFriendsPage> {
  static const String _defaultShareGuide =
      'Quét mã QR dưới đây để liên kết với bạn bè';
  static const String _legacyShareGuide =
      'Sử dụng mã dưới đây quét mã QR để liên kết với quan hệ mình';

  String referralCode = '';
  final String inviteLink = '${ApiEndpoints.mediaBaseUrl}/register';
  String referralLink = '';
  UserProfile? userProfile;
  bool isLoading = true;
  bool hasError = false;
  SettingsResponse? _settings;

  String get _shareUrl {
    if (referralLink.trim().isNotEmpty) return referralLink.trim();
    final code = referralCode.trim().toUpperCase();
    if (code.isEmpty) return '';
    return Uri.parse(
      inviteLink,
    ).replace(queryParameters: {'ref': code}).toString();
  }

  @override
  void initState() {
    super.initState();
    _loadUserProfile();
    _fetchSettings();
  }

  Future<void> _loadUserProfile() async {
    setState(() {
      isLoading = true;
      hasError = false;
    });
    try {
      final referralResponse = await ApiUtils.authenticatedRequest(
        'GET',
        Uri.parse(ApiEndpoints.referralQr),
      );
      if (referralResponse.statusCode == 200) {
        final referralData = ApiResponseUtils.tryDecodeMap(referralResponse);
        final rawData = referralData['data'];
        final data = rawData is Map ? Map<String, dynamic>.from(rawData) : null;
        final code =
            data?['referral_code']?.toString().trim().toUpperCase() ?? '';
        final link = data?['referral_link']?.toString().trim() ?? '';

        if (code.isNotEmpty) {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('referral_code', code);
          if (link.isNotEmpty) {
            await prefs.setString('referral_link', link);
          }
          setState(() {
            referralCode = code;
            referralLink = link;
            isLoading = false;
          });
          return;
        }
      } else {
        log(
          'Failed to load referral QR: ${referralResponse.statusCode} ${referralResponse.body}',
          'warning',
        );
      }

      final profile = await ProfileService.fetchMyProfile();
      if (profile != null && profile.referralCode != null) {
        final normalizedCode = profile.referralCode!.trim().toUpperCase();
        if (normalizedCode.isNotEmpty) {
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString('referral_code', normalizedCode);
          setState(() {
            userProfile = profile;
            referralCode = normalizedCode;
            referralLink = '';
            isLoading = false;
          });
          return;
        }
      }

      final prefs = await SharedPreferences.getInstance();
      final code = prefs.getString('referral_code');
      final cachedLink = prefs.getString('referral_link');
      if (code != null) {
        final normalizedCode = code.trim().toUpperCase();
        if (normalizedCode.isNotEmpty) {
          if (!mounted) return;
          setState(() {
            referralCode = normalizedCode;
            referralLink = cachedLink?.trim() ?? '';
            isLoading = false;
          });
          return;
        }
      }

      if (!mounted) return;
      setState(() {
        referralCode = '';
        hasError = true;
        isLoading = false;
      });
    } catch (e) {
      log('Error loading user profile: $e', 'error');
      try {
        final prefs = await SharedPreferences.getInstance();
        final code = prefs.getString('referral_code');
        final cachedLink = prefs.getString('referral_link');
        if (code != null) {
          final normalizedCode = code.trim().toUpperCase();
          if (normalizedCode.isNotEmpty) {
            if (!mounted) return;
            setState(() {
              referralCode = normalizedCode;
              referralLink = cachedLink?.trim() ?? '';
              isLoading = false;
            });
            return;
          }
        }
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        referralCode = '';
        hasError = true;
        isLoading = false;
      });
    }
  }

  Future<void> _fetchSettings() async {
    try {
      final settings = await SettingsService.fetchPublicSettings();
      if (!mounted) return;
      setState(() {
        _settings = settings;
      });
    } catch (e) {
      log('Failed to fetch settings: $e', 'error');
    }
  }

  void _copyToClipboard(String text, String message) {
    Clipboard.setData(ClipboardData(text: text));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: Colors.green,
        duration: const Duration(seconds: 2),
      ),
    );
  }

  Rect _shareOriginRect() {
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) {
      final size = MediaQuery.of(context).size;
      return Rect.fromLTWH(0, size.height / 2, size.width, 1);
    }
    return box.localToGlobal(Offset.zero) & box.size;
  }

  void _shareInviteLink() {
    if (_shareUrl.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.inviteFriendsPageNoReferralCodeToShare),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    final invitation = (_settings?.localizedValueOf('invitation_text') ??
            _settings?.byKey['invitation_text']?.value ??
            '')
        .replaceAll('\\n', '\n')
        .trim();

    final String shareText = [
      if (invitation.isNotEmpty) invitation,
      '',
      AppLocalizations.of(context)!.inviteFriendsPageShareDownloadWithCode(referralCode),
      AppLocalizations.of(context)!.inviteFriendsPageShareDownloadLink(_shareUrl),
    ].join('\n');

    Share.share(
      shareText,
      subject: AppLocalizations.of(context)!.inviteFriendsPageShareSubject(AppStrings.appName),
      sharePositionOrigin: _shareOriginRect(),
    );
  }

  Future<void> _saveQrCode() async {
    if (_shareUrl.isEmpty) return;
    try {
      final painter = QrPainter(
        data: _shareUrl,
        version: QrVersions.auto,
        gapless: true,
        color: const Color(0xFF000000),
        emptyColor: const Color(0xFFFFFFFF),
      );
      final ui.Image image = await painter.toImage(600);
      final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      if (byteData == null) throw Exception('QR render failed');
      final Uint8List pngBytes = byteData.buffer.asUint8List();

      try {
        await Gal.putImageBytes(pngBytes, name: 'iwefarm-qr-$referralCode');
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppLocalizations.of(context)!.inviteFriendsPageQrSaved),
            backgroundColor: Colors.green,
          ),
        );
      } catch (_) {
        final dir = await getTemporaryDirectory();
        final file = File('${dir.path}/iwefarm-qr-$referralCode.png');
        await file.writeAsBytes(pngBytes);
        if (!mounted) return;
        await Share.shareXFiles(
          [XFile(file.path, mimeType: 'image/png')],
          sharePositionOrigin: _shareOriginRect(),
        );
      }
    } catch (e) {
      log('Save QR error: $e', 'error');
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.inviteFriendsPageQrSaveFailed),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  String _shareGuideText(BuildContext context) {
    final value = _settings?.byKey['share_guide']?.value.trim();
    if (value == null || value.isEmpty || value == _legacyShareGuide) {
      return AppLocalizations.of(context)!.inviteFriendsPageShareGuideDefault;
    }
    return _settings?.localizedValueOf('share_guide') ?? value;
  }

  @override
  Widget build(BuildContext context) {
    String? logoUrl = _settings?.byKey['logo']?.value;
    return Scaffold(
      backgroundColor: const Color.fromARGB(
        120,
        1,
        135,
        135,
      ),
      appBar: AppBar(
        backgroundColor: AppColors.categoryColor,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios, color: Colors.white),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          AppLocalizations.of(context)!.inviteFriendsPageTitle,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 18,
            fontWeight: FontWeight.w600,
          ),
        ),
        centerTitle: true,
      ),
      body:
          isLoading
              ? const Center(
                child: CircularProgressIndicator(
                  valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                ),
              )
              : hasError
              ? Center(
                child: Padding(
                  padding: const EdgeInsets.all(24.0),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(
                        Icons.error_outline,
                        size: 64,
                        color: Colors.white70,
                      ),
                      const SizedBox(height: 16),
                      Text(
                        AppLocalizations.of(context)!.inviteFriendsPageLoadError,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        AppLocalizations.of(context)!.inviteFriendsPagePleaseTryAgainLater,
                        style: const TextStyle(color: Colors.white70, fontSize: 14),
                        textAlign: TextAlign.center,
                      ),
                      const SizedBox(height: 24),
                      ElevatedButton.icon(
                        onPressed: _loadUserProfile,
                        icon: const Icon(Icons.refresh),
                        label: Text(AppLocalizations.of(context)!.inviteFriendsPageRetry),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: AppColors.categoryColor,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 24,
                            vertical: 12,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(30),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              )
              : SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Padding(
                            padding: const EdgeInsets.all(8),
                            child:
                                logoUrl != null
                                    ? Image.network(
                                      logoUrl,
                                      fit: BoxFit.contain,
                                    )
                                    : Image.asset(
                                      'assets/images/logo.png',
                                      fit: BoxFit.contain,
                                    ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppStrings.appName,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Text(
                              _settings?.localizedValueOf('share_title') ??
                                  AppLocalizations.of(context)!.inviteFriendsPageShareTitleDefault,
                              style: const TextStyle(
                                color: Colors.white70,
                                fontSize: 14,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),

                    const SizedBox(height: 32),

                    Text(
                      _shareGuideText(context),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 14,
                        height: 1.4,
                      ),
                    ),

                    const SizedBox(height: 24),

                    Center(
                      child: Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: QrImageView(
                          data: _shareUrl,
                          version: QrVersions.auto,
                          size: 200.0,
                          backgroundColor: Colors.white,
                        ),
                      ),
                    ),

                    const SizedBox(height: 24),

                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _settings?.localizedValueOf('share_description') ??
                            AppLocalizations.of(context)!.inviteFriendsPageShareDescriptionDefault,
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 13,
                          height: 1.4,
                        ),
                      ),
                    ),

                    const SizedBox(height: 24),

                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Text(
                            AppLocalizations.of(context)!.inviteFriendsPageInviteCodeLabel,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 14,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            referralCode.isNotEmpty
                                ? referralCode
                                : AppLocalizations.of(context)!.inviteFriendsPageNoReferralCode,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(width: 8),
                          GestureDetector(
                            onTap:
                                _shareUrl.isEmpty
                                    ? null
                                    : () => _copyToClipboard(
                                      referralCode,
                                      AppLocalizations.of(context)!.inviteFriendsPageCopiedInviteCode,
                                    ),
                            child: const Icon(
                              Icons.copy,
                              color: Colors.white70,
                              size: 20,
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 16),

                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Text(
                            AppLocalizations.of(context)!.inviteFriendsPageInviteLinkLabel,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 14,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const Spacer(),
                          Expanded(
                            flex: 2,
                            child: Text(
                              _shareUrl.isNotEmpty ? _shareUrl : inviteLink,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 14,
                              ),
                              textAlign: TextAlign.right,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 8),
                          GestureDetector(
                            onTap:
                                _shareUrl.isEmpty
                                    ? null
                                    : () => _copyToClipboard(
                                      _shareUrl,
                                      AppLocalizations.of(context)!.inviteFriendsPageCopiedInviteLink,
                                    ),
                            child: const Icon(
                              Icons.copy,
                              color: Colors.white70,
                              size: 20,
                            ),
                          ),
                        ],
                      ),
                    ),

                    const SizedBox(height: 32),

                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            height: 48,
                            decoration: BoxDecoration(
                              color: Colors.orange,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: TextButton(
                              onPressed:
                                  _shareUrl.isEmpty ? null : _saveQrCode,
                              child: Text(
                                AppLocalizations.of(context)!.inviteFriendsPageSaveQr,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Container(
                            height: 48,
                            decoration: BoxDecoration(
                              color: Colors.red,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: TextButton(
                              onPressed:
                                  _shareUrl.isEmpty ? null : _shareInviteLink,
                              child: Text(
                                AppLocalizations.of(context)!.inviteFriendsPageTitle,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 20),
                  ],
                ),
              ),
    );
  }
}
