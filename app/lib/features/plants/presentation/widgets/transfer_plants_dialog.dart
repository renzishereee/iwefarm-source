import 'package:flutter/material.dart';
import 'package:iwefarm/features/plants/services/plant_service.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';
import 'package:iwefarm/core/core.dart';

class TransferPlantsDialog extends StatefulWidget {
  final int selectedCount;

  const TransferPlantsDialog({Key? key, required this.selectedCount})
    : super(key: key);

  @override
  State<TransferPlantsDialog> createState() => _TransferPlantsDialogState();
}

class _TransferPlantsDialogState extends State<TransferPlantsDialog> {
  final _emailController = TextEditingController();
  Map<String, dynamic>? _recipientUser;
  bool _isSearching = false;
  String? _errorMessage;

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _searchUser() async {
    final input = _emailController.text.trim();

    if (input.isEmpty) {
      setState(() => _errorMessage = AppLocalizations.of(context)!.transferPlantsDialogEmailOrPhoneRequired);
      return;
    }

    final isEmail = RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$').hasMatch(input);
    final isPhone = RegExp(r'^[0-9]{10,11}$').hasMatch(input);

    if (!isEmail && !isPhone) {
      setState(() => _errorMessage = AppLocalizations.of(context)!.transferPlantsDialogEmailOrPhoneInvalid);
      return;
    }

    setState(() {
      _isSearching = true;
      _errorMessage = null;
      _recipientUser = null;
    });

    try {
      final userData = await PlantService.findUserByEmail(
        _emailController.text.trim(),
      );
      setState(() {
        _recipientUser = userData;
        _isSearching = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = e.toString().replaceAll('Exception: ', '');
        _isSearching = false;
      });
    }
  }

  Future<void> _handleTransferWithPinVerification() async {
    try {
      final pinStatus = await PinService.getPinStatus();
      if (!mounted) return;

      if (pinStatus.data.pinEnabled) {
        bool pinVerified = false;
        String? verifiedPin;

        while (!pinVerified) {
          if (!mounted) return;
          final pin = await showPinDialog(
            context: context,
            title: AppLocalizations.of(context)!.transferPlantsDialogPinConfirmTitle,
            message:
                AppLocalizations.of(context)!.transferPlantsDialogPinConfirmMessage(widget.selectedCount),
            pinLength: AppStrings.pinLength,
            confirmButtonText: AppLocalizations.of(context)!.transferPlantsDialogPinConfirmButton,
          );

          if (pin == null) return;

          try {
            final isValid = await PinService.verifyPin(pin);
            if (isValid) {
              pinVerified = true;
              verifiedPin = pin;
            } else {
              if (mounted) {
                AppUtils.showErrorSnackBar(
                  context,
                  AppLocalizations.of(context)!.transferPlantsDialogPinIncorrect,
                );
              }
            }
          } catch (e) {
            if (mounted) {
              AppUtils.showErrorSnackBar(
                context,
                AppLocalizations.of(context)!.transferPlantsDialogPinIncorrect,
              );
            }
          }
        }

        if (mounted) {
          Navigator.of(context).pop({
            'confirmed': true,
            'toUserId': _recipientUser!['id'],
            'pin': verifiedPin,
          });
        }
      } else {
        if (!mounted) return;
        Navigator.of(
          context,
        ).pop({'confirmed': true, 'toUserId': _recipientUser!['id']});
      }
    } catch (e) {
      if (!mounted) return;
      Navigator.of(
        context,
      ).pop({'confirmed': true, 'toUserId': _recipientUser!['id']});
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      title: Text(
        AppLocalizations.of(context)!.transferPlantsDialogTitle(widget.selectedCount),
        style: theme.textTheme.headlineSmall?.copyWith(
          fontWeight: FontWeight.bold,
        ),
      ),
      content: SizedBox(
        width: 280,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppLocalizations.of(context)!.transferPlantsDialogRecipientLabel,
              style: theme.textTheme.bodyMedium?.copyWith(
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 8),
            Column(
              children: [
                TextFormField(
                  controller: _emailController,
                  decoration: InputDecoration(
                    hintText: AppLocalizations.of(context)!.transferPlantsDialogEmailOrPhoneHint,
                    filled: true,
                    fillColor: Colors.grey.shade100,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide.none,
                    ),
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(
                      vertical: 14,
                      horizontal: 12,
                    ),
                    errorText: _errorMessage,
                    errorMaxLines: 2,
                  ),
                  keyboardType: TextInputType.text,
                  autofocus: true,
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: _isSearching ? null : _searchUser,
                    style: ElevatedButton.styleFrom(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                      backgroundColor: theme.primaryColor,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                    ),
                    child:
                        _isSearching
                            ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                            : Text(AppLocalizations.of(context)!.transferPlantsDialogSearchUserButton),
                  ),
                ),
              ],
            ),
            if (_recipientUser != null) ...[
              const SizedBox(height: 16),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.green.shade50,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.green.shade200),
                ),
                child: Row(
                  children: [
                    CircleAvatar(
                      backgroundColor: Colors.green.shade100,
                      child: const Icon(Icons.check, color: Colors.green),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _recipientUser!['full_name'] ?? AppLocalizations.of(context)!.transferPlantsDialogUnknownName,
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            _recipientUser!['email'] ??
                                _recipientUser!['phone'] ??
                                '',
                            style: TextStyle(
                              color: Colors.grey.shade700,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(AppLocalizations.of(context)!.transferPlantsDialogCancelButton),
        ),
        ElevatedButton(
          onPressed:
              _recipientUser != null
                  ? _handleTransferWithPinVerification
                  : null,
          style: ElevatedButton.styleFrom(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
          ),
          child: Text(AppLocalizations.of(context)!.transferPlantsDialogTransferButton),
        ),
      ],
    );
  }
}
