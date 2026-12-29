import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_html/flutter_html.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/features/settings/models/setting.dart';

class ContactInfoSection extends StatelessWidget {
  const ContactInfoSection({Key? key}) : super(key: key);

  static const _defaultLocation = 'Sâm Ngọc Linh, Tây Giang Quảng Nam, Việt Nam';
  static const _defaultPhone = 'Hotline: 1900 1234\nMobile: 0901 234567';
  static const _defaultEmail = 'info@samngoclinh.com\nsupport@samngoclinh.com';

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<SettingsResponse>(
      future: SettingsService.fetchPublicSettings(),
      builder: (context, snapshot) {
        String location = _defaultLocation;
        String phone = _defaultPhone;
        String email = _defaultEmail;

        if (snapshot.hasData) {
          final settings = snapshot.data!;
          location = settings.valueOf('contact_location')?.trim() ?? _defaultLocation;
          phone = settings.valueOf('contact_phone')?.trim() ?? _defaultPhone;
          email = settings.valueOf('contact_email')?.trim() ?? _defaultEmail;
        }

        if (snapshot.hasError) {
          log('Failed to load contact settings: ${snapshot.error}', 'error');
        }

        return Container(
          margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: AppColors.lightBackground,
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.05),
                blurRadius: 10,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                AppLocalizations.of(context)!.contactInfoSectionTitle,
                style: AppTextStyle.kumbhSans(
                  fontWeight: FontWeight.w600,
                  fontSize: 24,
                  height: 1,
                  color: const Color.fromRGBO(36, 36, 36, 1),
                ),
              ),

              const SizedBox(height: 24),

              _buildContactItemHtml(
                context: context,
                icon: Icons.location_on,
                iconColor: AppColors.bgIconColor,
                title: AppLocalizations.of(context)!.readOnlyFieldsAddressTitle,
                htmlContent: location,
              ),

              const SizedBox(height: 20),

              _buildContactItem(
                context: context,
                icon: Icons.phone,
                iconColor: AppColors.bgIconColor,
                title: AppLocalizations.of(context)!.contactInfoSectionPhoneTitle,
                content: phone,
                copyText: phone.split('\n').first.trim(),
              ),

              const SizedBox(height: 20),

              _buildContactItem(
                context: context,
                icon: Icons.email,
                iconColor: AppColors.bgIconColor,
                title: AppLocalizations.of(context)!.plantDetailScreenEmail,
                content: email,
                copyText: email.split('\n').first.trim(),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildContactItem({
    required BuildContext context,
    required IconData icon,
    required Color iconColor,
    required String title,
    required String content,
    required String copyText,
  }) {
    return InkWell(
      onTap: () {
        Clipboard.setData(ClipboardData(text: copyText));
        AppUtils.showSuccessSnackBar(context,
            AppLocalizations.of(context)!.contactInfoSectionCopiedSnackBar(copyText));
      },
      borderRadius: BorderRadius.circular(12),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: iconColor.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: iconColor, size: 24),
            ),

            const SizedBox(width: 16),

            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: Colors.black87,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    content,
                    style: const TextStyle(
                      fontSize: 14,
                      color: Colors.black54,
                      height: 1.5,
                    ),
                  ),
                ],
              ),
            ),

            const Icon(Icons.content_copy, size: 16, color: Colors.black38),
          ],
        ),
      ),
    );
  }

  Widget _buildContactItemHtml({
    required BuildContext context,
    required IconData icon,
    required Color iconColor,
    required String title,
    required String htmlContent,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: iconColor.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: iconColor, size: 24),
          ),

          const SizedBox(width: 16),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Colors.black87,
                  ),
                ),
                const SizedBox(height: 6),
                Html(
                  data: htmlContent,
                  style: {
                    "body": Style(
                      margin: Margins.zero,
                      padding: HtmlPaddings.zero,
                      fontSize: FontSize(14),
                      color: Colors.black54,
                      lineHeight: const LineHeight(1.5),
                    ),
                    "p": Style(
                      margin: Margins.zero,
                      padding: HtmlPaddings.zero,
                    ),
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
