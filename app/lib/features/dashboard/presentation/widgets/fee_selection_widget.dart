import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/models/fee_option.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class FeeSelectionWidget extends StatefulWidget {
  final FeeOptions? feeOptions;
  final int? selectedCareFeeOptionId;
  final int? selectedInsuranceFeeOptionId;
  final Function(int?) onCareFeeSelected;
  final Function(int?) onInsuranceFeeSelected;

  const FeeSelectionWidget({
    Key? key,
    required this.feeOptions,
    required this.selectedCareFeeOptionId,
    required this.selectedInsuranceFeeOptionId,
    required this.onCareFeeSelected,
    required this.onInsuranceFeeSelected,
  }) : super(key: key);

  @override
  State<FeeSelectionWidget> createState() => _FeeSelectionWidgetState();
}

class _FeeSelectionWidgetState extends State<FeeSelectionWidget> {
  int? _selectedCareId;
  int? _selectedInsuranceId;

  @override
  void initState() {
    super.initState();
    _initializeDefaults();
  }

  @override
  void didUpdateWidget(covariant FeeSelectionWidget oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.feeOptions != widget.feeOptions) {
      _initializeDefaults();
    }
  }

  void _initializeDefaults() {
    if (widget.feeOptions == null) return;

    final careList = widget.feeOptions!.careFees.where((f) => f.isActive).toList();
    final insuranceList = widget.feeOptions!.insuranceFees.where((f) => f.isActive).toList();

    if (widget.selectedCareFeeOptionId != null) {
      _selectedCareId = widget.selectedCareFeeOptionId;
    } else if (careList.isNotEmpty) {
      _selectedCareId = careList.first.id;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        widget.onCareFeeSelected(_selectedCareId);
      });
    }

    if (widget.selectedInsuranceFeeOptionId != null) {
      _selectedInsuranceId = widget.selectedInsuranceFeeOptionId;
    } else if (insuranceList.isNotEmpty) {
      _selectedInsuranceId = insuranceList.first.id;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        widget.onInsuranceFeeSelected(_selectedInsuranceId);
      });
    }
  }
  @override
  Widget build(BuildContext context) {
    if (widget.feeOptions == null) {
      return const SizedBox.shrink();
    }

    final numberFormat = NumberFormat('#,###', 'vi_VN');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (widget.feeOptions!.careFees.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(
            AppContent.get('fee_care_package_title',
                AppLocalizations.of(context)!.feeSelectionWidgetCarePackageTitle),
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          ...widget.feeOptions!.careFees.where((fee) => fee.isActive).map((fee) {
            final isSelected = _selectedCareId == fee.id;
            return _buildFeeOptionCard(
              fee,
              AppLocalizations.of(context)!.feeSelectionWidgetYearsCare(fee.years),
              fee.price,
              numberFormat,
              Colors.orange.shade50,
              Colors.orange.shade600,
              Icons.spa_outlined,
              isSelected,
              () {
                setState(() {
                  _selectedCareId = fee.id;
                });
                widget.onCareFeeSelected(fee.id);
              },
            );
          }),
        ],
        if (widget.feeOptions!.insuranceFees.isNotEmpty) ...[
          const SizedBox(height: 16),
          Text(
            AppContent.get('fee_protection_package_title',
                AppLocalizations.of(context)!.feeSelectionWidgetProtectionPackageTitle),
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          ...widget.feeOptions!.insuranceFees.where((fee) => fee.isActive).map((fee) {
            final isSelected = _selectedInsuranceId == fee.id;
            return _buildFeeOptionCard(
              fee,
              AppLocalizations.of(context)!.feeSelectionWidgetYearsProtection(fee.years),
              fee.price,
              numberFormat,
              Colors.blue.shade50,
              Colors.blue.shade600,
              Icons.shield_outlined,
              isSelected,
              () {
                setState(() {
                  _selectedInsuranceId = fee.id;
                });
                widget.onInsuranceFeeSelected(fee.id);
              },
            );
          }),
        ],
      ],
    );
  }

  Widget _buildFeeOptionCard(
    FeeOption? fee,
    String title,
    int price,
    NumberFormat numberFormat,
    Color backgroundColor,
    Color accentColor,
    IconData icon,
    bool isSelected,
    VoidCallback onTap,
  ) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(12),
        margin: const EdgeInsets.only(bottom: 8),
        decoration: BoxDecoration(
          color: isSelected ? accentColor.withOpacity(0.1) : backgroundColor,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected ? accentColor : Colors.transparent,
            width: 2,
          ),
        ),
        child: Row(
          children: [
            Icon(
              icon,
              color: accentColor,
              size: 24,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      color: Colors.grey[800],
                    ),
                  ),
                  if (price > 0) ...[
                    const SizedBox(height: 4),
                    Text(
                      '${numberFormat.format(price)} VND',
                      style: TextStyle(
                        fontSize: 12,
                        color: accentColor,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ],
              ),
            ),
            if (isSelected)
              Icon(
                Icons.check_circle,
                color: accentColor,
                size: 20,
              ),
          ],
        ),
      ),
    );
  }
}