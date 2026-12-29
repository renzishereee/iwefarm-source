import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import '../../models/user_profile.dart';
import 'addresses_card.dart';
import 'info_card.dart';

class ReadOnlyFields extends StatelessWidget {
  final UserProfile? userProfile;
  final VoidCallback? onShowAddressDialog;
  final Function(dynamic)? onEditAddressFromCard;

  const ReadOnlyFields({
    super.key,
    required this.userProfile,
    this.onShowAddressDialog,
    this.onEditAddressFromCard,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        const SizedBox(height: 20),

        InfoCard(
          title: AppLocalizations.of(context)!.readOnlyFieldsPersonalInfoTitle,
          children: [
            _buildInfoRow(AppLocalizations.of(context)!.readOnlyFieldsEmailLabel, userProfile?.email, Icons.email_outlined),
            _buildInfoRow(
              AppLocalizations.of(context)!.readOnlyFieldsPhoneLabel,
              userProfile?.phone,
              Icons.phone_outlined,
            ),
            _buildInfoRow(
              AppLocalizations.of(context)!.readOnlyFieldsGenderLabel,
              _getGenderText(context, userProfile?.gender),
              Icons.person_outline,
            ),
            _buildInfoRow(
              AppLocalizations.of(context)!.readOnlyFieldsDateOfBirthLabel,
              _formatDate(context, userProfile?.dateOfBirth),
              Icons.calendar_today_outlined,
            ),
            if (userProfile?.bio != null && userProfile!.bio!.isNotEmpty)
              _buildInfoRow(AppLocalizations.of(context)!.readOnlyFieldsBioLabel, userProfile?.bio, Icons.info_outline),
          ],
        ),
        const SizedBox(height: 20),
        if (userProfile?.addresses?.isEmpty == true)
          InfoCard(
            title: AppLocalizations.of(context)!.readOnlyFieldsAddressTitle,
            children: [
              Center(
                child: Column(
                  children: [
                    Icon(Icons.location_off, size: 48, color: Colors.grey[400]),
                    const SizedBox(height: 12),
                    Text(
                      AppLocalizations.of(context)!.readOnlyFieldsNoAddress,
                      style: TextStyle(
                        fontSize: 14,
                        color: Colors.grey[600],
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton.icon(
                      onPressed: onShowAddressDialog,
                      icon: const Icon(Icons.add, size: 20),
                      label: Text(AppLocalizations.of(context)!.readOnlyFieldsAddAddress),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4D785E),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 24,
                          vertical: 12,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          )
        else if (userProfile?.addresses?.isNotEmpty == true)
          AddressesCard(
            userProfile: userProfile,
            onShowAddressDialog: onShowAddressDialog,
            onEditAddressFromCard: onEditAddressFromCard,
          ),
        const SizedBox(height: 20),
        InfoCard(
          title: AppLocalizations.of(context)!.readOnlyFieldsAccountInfoTitle,
          children: [
            _buildInfoRow(
              AppLocalizations.of(context)!.readOnlyFieldsReferralCodeLabel,
              userProfile?.referralCode,
              Icons.qr_code,
            ),
            _buildInfoRow(
              AppLocalizations.of(context)!.readOnlyFieldsRoleLabel,
              _getRoleText(context, userProfile?.role),
              Icons.admin_panel_settings_outlined,
            ),
            _buildInfoRow(
              AppLocalizations.of(context)!.readOnlyFieldsCreatedAtLabel,
              _formatDate(context, userProfile?.createdAt),
              Icons.schedule_outlined,
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildInfoRow(String label, String? value, IconData icon) {
    if (value == null || value.isEmpty) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 20, color: const Color(0xFF4D785E)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                    color: Colors.grey[600],
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w400,
                    color: Colors.black87,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _getGenderText(BuildContext context, String? gender) {
    switch (gender?.toLowerCase()) {
      case 'male':
        return AppLocalizations.of(context)!.editableFieldsGenderMale;
      case 'female':
        return AppLocalizations.of(context)!.editableFieldsGenderFemale;
      case 'other':
        return AppLocalizations.of(context)!.editableFieldsGenderOther;
      default:
        return AppLocalizations.of(context)!.ordersScreenDeliveryNotUpdated;
    }
  }

  String _getRoleText(BuildContext context, String? role) {
    switch (role?.toLowerCase()) {
      case 'admin':
        return AppLocalizations.of(context)!.readOnlyFieldsRoleAdmin;
      case 'user':
        return AppLocalizations.of(context)!.readOnlyFieldsRoleUser;
      case 'moderator':
        return AppLocalizations.of(context)!.readOnlyFieldsRoleModerator;
      default:
        return AppLocalizations.of(context)!.readOnlyFieldsRoleUnknown;
    }
  }

  String _formatDate(BuildContext context, String? dateString) {
    if (dateString == null || dateString.isEmpty) {
      return AppLocalizations.of(context)!.ordersScreenDeliveryNotUpdated;
    }

    final date = DateTime.tryParse(dateString);
    if (date == null) return AppLocalizations.of(context)!.readOnlyFieldsInvalidDate;
    return DateFormat('dd/MM/yyyy').format(date);
  }
}
