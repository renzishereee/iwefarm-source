import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/models/fee_option.dart';

class CartFeeSelectionDialog extends StatefulWidget {
  final FeeOptions? feeOptions;
  final int? currentCareFeeOptionId;
  final int? currentInsuranceFeeOptionId;
  final Function(int? careFeeOptionId, int? insuranceFeeOptionId) onUpdated;

  const CartFeeSelectionDialog({
    super.key,
    required this.feeOptions,
    this.currentCareFeeOptionId,
    this.currentInsuranceFeeOptionId,
    required this.onUpdated,
  });

  @override
  State<CartFeeSelectionDialog> createState() => _CartFeeSelectionDialogState();
}

class _CartFeeSelectionDialogState extends State<CartFeeSelectionDialog> {
  int? _selectedCareFeeOptionId;
  int? _selectedInsuranceFeeOptionId;
  final numberFormat = NumberFormat('#,###', 'vi_VN');

  @override
  void initState() {
    super.initState();
    _selectedCareFeeOptionId = widget.currentCareFeeOptionId;
    _selectedInsuranceFeeOptionId = widget.currentInsuranceFeeOptionId;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.feeOptions == null ||
        (widget.feeOptions!.careFees.isEmpty &&
            widget.feeOptions!.insuranceFees.isEmpty)) {
      return AlertDialog(
        insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        title: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogNoFeeTitle),
        content: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogNoFeeContent),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogCloseButton),
          ),
        ],
      );
    }

    return AlertDialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      title: Text(
        AppLocalizations.of(context)!.cartFeeSelectionDialogTitle,
        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
      ),
      content: ConstrainedBox(
        constraints: BoxConstraints(
          maxHeight: MediaQuery.sizeOf(context).height * 0.68,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (widget.feeOptions!.careFees.isNotEmpty) ...[
                Text(
                  AppLocalizations.of(context)!.cartFeeSelectionDialogCareFeeLabel,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Colors.orange,
                  ),
                ),
                const SizedBox(height: 8),
                ...widget.feeOptions!.careFees
                    .where((fee) => fee.isActive)
                    .map(
                      (fee) => RadioListTile<int?>(
                        contentPadding: EdgeInsets.zero,
                        value: fee.id,
                        groupValue: _selectedCareFeeOptionId,
                        onChanged: (value) {
                          setState(() {
                            _selectedCareFeeOptionId = value;
                          });
                        },
                        title: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogYears(fee.years)),
                        subtitle: _buildFeeSubtitle(
                          fee.price,
                          fee.discountPercent,
                        ),
                        dense: true,
                      ),
                    ),
                const SizedBox(height: 16),
              ],
              if (widget.feeOptions!.insuranceFees.isNotEmpty) ...[
                Text(
                  AppLocalizations.of(context)!.cartFeeSelectionDialogInsuranceFeeLabel,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Colors.blue,
                  ),
                ),
                const SizedBox(height: 8),
                ...widget.feeOptions!.insuranceFees
                    .where((fee) => fee.isActive)
                    .map(
                      (fee) => RadioListTile<int?>(
                        contentPadding: EdgeInsets.zero,
                        value: fee.id,
                        groupValue: _selectedInsuranceFeeOptionId,
                        onChanged: (value) {
                          setState(() {
                            _selectedInsuranceFeeOptionId = value;
                          });
                        },
                        title: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogYears(fee.years)),
                        subtitle: _buildFeeSubtitle(
                          fee.price,
                          fee.discountPercent,
                        ),
                        dense: true,
                      ),
                    ),
              ],
            ],
          ),
        ),
      ),
      actions: [
        OverflowBar(
          spacing: 8,
          overflowSpacing: 8,
          children: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogCancelButton),
            ),
            ElevatedButton(
              onPressed: () {
                widget.onUpdated(
                  _selectedCareFeeOptionId,
                  _selectedInsuranceFeeOptionId,
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green[600],
                foregroundColor: Colors.white,
              ),
              child: Text(AppLocalizations.of(context)!.cartFeeSelectionDialogUpdateButton),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildFeeSubtitle(num price, String discountPercent) {
    return Wrap(
      crossAxisAlignment: WrapCrossAlignment.center,
      spacing: 8,
      runSpacing: 4,
      children: [
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 160),
          child: Text(
            '${numberFormat.format(price)}đ',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
        if (discountPercent != '0.00')
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
            decoration: BoxDecoration(
              color: Colors.red.shade600,
              borderRadius: BorderRadius.circular(3),
            ),
            child: Text(
              '-$discountPercent%',
              style: const TextStyle(
                color: Colors.white,
                fontSize: 10,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
      ],
    );
  }
}
