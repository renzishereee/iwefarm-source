import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import '../../models/user_profile.dart';

class AddressesCard extends StatelessWidget {
  final UserProfile? userProfile;
  final VoidCallback? onShowAddressDialog;
  final Function(dynamic)? onEditAddressFromCard;

  const AddressesCard({
    super.key,
    required this.userProfile,
    this.onShowAddressDialog,
    this.onEditAddressFromCard,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.1),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                AppLocalizations.of(context)!.editableFieldsAddress,
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF4D785E),
                ),
              ),
              TextButton(
                onPressed: onShowAddressDialog,
                child: Text(
                  AppLocalizations.of(context)!.editableFieldsManage,
                  style: const TextStyle(color: Color(0xFF4D785E)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          ...(userProfile?.addresses!.map((address) {
            return GestureDetector(
              onTap: () => onEditAddressFromCard?.call(address),
              child: Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: address.isDefault ? const Color(0xFF4D785E).withOpacity(0.1) : Colors.grey.shade50,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: address.isDefault ? const Color(0xFF4D785E).withOpacity(0.3) : Colors.grey.shade300,
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      address.isDefault ? Icons.home : Icons.location_on_outlined,
                      color: address.isDefault ? const Color(0xFF4D785E) : Colors.grey,
                      size: 20,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            address.address,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: address.isDefault ? FontWeight.w600 : FontWeight.normal,
                              color: Colors.black87,
                            ),
                          ),
                          if (address.isDefault)
                            Text(
                              AppLocalizations.of(context)!.addAddressPageDefaultBadge,
                              style: const TextStyle(
                                fontSize: 12,
                                color: Color(0xFF4D785E),
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.edit,
                      color: Colors.grey.shade400,
                      size: 16,
                    ),
                  ],
                ),
              ),
            );
          }).toList() ?? []),
        ],
      ),
    );
  }
}