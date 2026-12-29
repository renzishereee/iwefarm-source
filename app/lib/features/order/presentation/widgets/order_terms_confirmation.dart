import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/settings/presentation/pages/terms_of_usage_page.dart';
import 'package:url_launcher/url_launcher.dart';

class OrderTermsConfirmation extends StatelessWidget {
  final bool confirmed;
  final ValueChanged<bool> onChanged;

  const OrderTermsConfirmation({
    super.key,
    required this.confirmed,
    required this.onChanged,
  });

  Future<void> _openTreeContract(BuildContext context) async {
    final uri = Uri.parse(ApiEndpoints.treeContractUrl);
    if (!await launchUrl(uri, mode: LaunchMode.externalApplication) &&
        context.mounted) {
      AppUtils.showErrorSnackBar(
        context,
        AppLocalizations.of(context)!.orderTermsConfirmationCannotOpenContract,
      );
    }
  }

  void _openTermsOfUse(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => const TermsOfUsagePage()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.green.shade50,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: confirmed ? Colors.green : Colors.grey.shade300,
          width: 1.5,
        ),
      ),
      child: Column(
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Checkbox(
                value: confirmed,
                onChanged: (value) => onChanged(value ?? false),
                activeColor: Colors.green,
              ),
              Expanded(
                child: GestureDetector(
                  onTap: () => onChanged(!confirmed),
                  child: Padding(
                    padding: const EdgeInsets.only(top: 12, left: 8),
                    child: Text(
                      AppLocalizations.of(context)!.orderTermsConfirmationAgreement,
                      style: TextStyle(
                        fontSize: 14,
                        color: Colors.grey.shade800,
                        height: 1.4,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const Divider(height: 20),
          ExpansionTile(
            tilePadding: EdgeInsets.zero,
            childrenPadding: EdgeInsets.zero,
            title: Text(
              AppLocalizations.of(context)!.orderTermsConfirmationTermsOfUseTitle,
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            ),
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  AppLocalizations.of(context)!.orderTermsConfirmationTermsOfUseBody,
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
                ),
              ),
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton(
                  onPressed: () => _openTermsOfUse(context),
                  child: Text(
                    AppLocalizations.of(context)!.orderTermsConfirmationOpenTermsOfUse,
                  ),
                ),
              ),
            ],
          ),
          ExpansionTile(
            tilePadding: EdgeInsets.zero,
            childrenPadding: EdgeInsets.zero,
            title: Text(
              AppLocalizations.of(context)!.orderTermsConfirmationContractTitle,
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            ),
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  AppLocalizations.of(context)!.orderTermsConfirmationContractBody,
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
                ),
              ),
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton(
                  onPressed: () => _openTreeContract(context),
                  child: Text(
                    AppLocalizations.of(context)!.orderTermsConfirmationOpenContract,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
