import 'package:flutter/material.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';

class PinSetupPage extends StatefulWidget {
  const PinSetupPage({super.key});

  @override
  State<PinSetupPage> createState() => _PinSetupPageState();
}

class _PinSetupPageState extends State<PinSetupPage> {
  bool _isLoading = true;
  PinStatusData? _pinStatus;
  String? _errorMessage;
  bool _isCreatingPin = false;

  @override
  void initState() {
    super.initState();
    _checkPinStatus();
  }

  Future<void> _checkPinStatus() async {
    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      print('🔍 Checking PIN status...');
      final response = await PinService.getPinStatus();
      print(
        '📊 PIN status response: hasPin=${response.data.hasPin}, pinEnabled=${response.data.pinEnabled}',
      );
      setState(() {
        _pinStatus = response.data;
        _isLoading = false;
      });
      print('✅ PIN status updated in UI');
    } catch (e) {
      print('❌ Error checking PIN status: $e');
      setState(() {
        _errorMessage = e.toString().replaceAll('Exception: ', '');
        _isLoading = false;
      });
    }
  }

  Future<void> _createPinWithDialog() async {
    final pin = await showPinDialog(
      context: context,
      title: AppLocalizations.of(context)!.pinPageCreateTitle,
      message: AppLocalizations.of(context)!.pinPageEnterPinDigits(AppStrings.pinLength),
      pinLength: AppStrings.pinLength,
      confirmButtonText: AppLocalizations.of(context)!.pinPageContinueButton,
    );

    if (pin == null) return;

    if (!mounted) return;
    final confirmPin = await showPinDialog(
      context: context,
      title: AppLocalizations.of(context)!.pinPageConfirmTitle,
      message: AppLocalizations.of(context)!.pinPageReenterPin,
      pinLength: AppStrings.pinLength,
      confirmButtonText: AppLocalizations.of(context)!.pinPageCreatePinButton,
    );

    if (confirmPin == null) return;

    if (pin != confirmPin) {
      if (!mounted) return;
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageConfirmMismatch);
      return;
    }

    setState(() => _isCreatingPin = true);

    try {
      final success = await PinService.createPin(pin, confirmPin);

      if (success && mounted) {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.pinPageCreateSuccess);

        await _checkPinStatus();
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.pinPageErrorPrefix(e.toString().replaceAll('Exception: ', '')),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isCreatingPin = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[100],
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.pinPageAppBarTitle,
        showBackButton: true,
      ),
      body:
          _isLoading
              ? const Center(child: CircularProgressIndicator())
              : _errorMessage != null
              ? _buildErrorState()
              : _buildContent(),
    );
  }

  Widget _buildErrorState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.error_outline, size: 64, color: Colors.red[400]),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context)!.pinPageLoadError,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Colors.grey[800],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            _errorMessage!,
            style: TextStyle(fontSize: 14, color: Colors.grey[600]),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: _checkPinStatus,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF4CAF50),
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            ),
            child: Text(AppLocalizations.of(context)!.pinPageRetryButton),
          ),
        ],
      ),
    );
  }

  Widget _buildContent() {
    if (_pinStatus == null) return const SizedBox.shrink();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(height: 32),

          if (!_pinStatus!.hasPin) ...[
            _buildSetupForm(),
          ] else ...[
            _buildHasPinState(),
          ],
        ],
      ),
    );
  }

  Future<void> _showChangePinDialog() async {
    bool pinVerified = false;
    String? currentPin;
    int pinAttempts = 0;
    const int maxPinAttempts = 5;

    while (!pinVerified && pinAttempts < maxPinAttempts) {
      if (!mounted) return;
      final remaining = maxPinAttempts - pinAttempts;
      final pin = await showPinDialog(
        context: context,
        title: AppLocalizations.of(context)!.pinPageChangeTitle,
        message: AppLocalizations.of(context)!.pinPageEnterCurrentPinRemaining(remaining),
        pinLength: AppStrings.pinLength,
        confirmButtonText: AppLocalizations.of(context)!.pinPageContinueButton,
      );

      if (pin == null) return;

      pinAttempts++;
      try {
        final isValid = await PinService.verifyPin(pin);
        if (isValid) {
          pinVerified = true;
          currentPin = pin;
        } else if (pinAttempts >= maxPinAttempts) {
          if (mounted) {
            AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageTooManyAttempts);
          }
        } else if (mounted) {
          AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageCurrentPinIncorrectRemaining(maxPinAttempts - pinAttempts));
        }
      } catch (e) {
        if (pinAttempts >= maxPinAttempts) {
          if (mounted) {
            AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageTooManyAttempts);
          }
        } else if (mounted) {
          AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPagePinIncorrectRemaining(maxPinAttempts - pinAttempts));
        }
      }
    }

    if (!pinVerified) return;

    if (!mounted) return;
    final newPin = await showPinDialog(
      context: context,
      title: AppLocalizations.of(context)!.pinPageNewPinTitle,
      message: AppLocalizations.of(context)!.pinPageEnterNewPinDigits(AppStrings.pinLength),
      pinLength: AppStrings.pinLength,
      confirmButtonText: AppLocalizations.of(context)!.pinPageContinueButton,
    );

    if (newPin == null) return;

    if (!mounted) return;
    final confirmNewPin = await showPinDialog(
      context: context,
      title: AppLocalizations.of(context)!.pinPageConfirmNewPinTitle,
      message: AppLocalizations.of(context)!.pinPageReenterNewPin,
      pinLength: AppStrings.pinLength,
      confirmButtonText: AppLocalizations.of(context)!.pinPageConfirmButton,
    );

    if (confirmNewPin == null) return;

    if (newPin != confirmNewPin) {
      if (!mounted) return;
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageNewPinMismatch);
      return;
    }

    try {
      final success = await PinService.changePin(
        currentPin!,
        newPin,
        confirmNewPin,
      );
      if (success && mounted) {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.pinPageChangeSuccess);
        _checkPinStatus();
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.pinPageErrorPrefix(e.toString().replaceAll('Exception: ', '')),
        );
      }
    }
  }

  Future<void> _showRemovePinDialog() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            title: Text(AppLocalizations.of(context)!.pinPageRemoveTitle),
            content: Text(
              AppLocalizations.of(context)!.pinPageRemoveConfirmContent,
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: Text(AppLocalizations.of(context)!.pinPageCancelButton),
              ),
              ElevatedButton(
                onPressed: () => Navigator.pop(context, true),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.red,
                  foregroundColor: Colors.white,
                ),
                child: Text(AppLocalizations.of(context)!.pinPageConfirmButton),
              ),
            ],
          ),
    );

    if (confirmed != true) return;

    bool pinVerified = false;
    String? verifiedPin;
    int pinAttempts = 0;
    const int maxPinAttempts = 5;

    while (!pinVerified && pinAttempts < maxPinAttempts) {
      if (!mounted) return;
      final remaining = maxPinAttempts - pinAttempts;
      final pin = await showPinDialog(
        context: context,
        title: AppLocalizations.of(context)!.pinPageRemoveConfirmTitle,
        message: AppLocalizations.of(context)!.pinPageEnterCurrentPinToRemoveRemaining(remaining),
        pinLength: AppStrings.pinLength,
        confirmButtonText: AppLocalizations.of(context)!.pinPageConfirmButton,
      );

      if (pin == null) return;

      pinAttempts++;
      try {
        final isValid = await PinService.verifyPin(pin);
        if (isValid) {
          pinVerified = true;
          verifiedPin = pin;
        } else if (pinAttempts >= maxPinAttempts) {
          if (mounted) {
            AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageTooManyAttempts);
          }
        } else if (mounted) {
          AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPagePinIncorrectRemaining(maxPinAttempts - pinAttempts));
        }
      } catch (e) {
        if (pinAttempts >= maxPinAttempts) {
          if (mounted) {
            AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageTooManyAttempts);
          }
        } else if (mounted) {
          AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPagePinIncorrectRemaining(maxPinAttempts - pinAttempts));
        }
      }
    }

    if (!pinVerified) return;

    try {
      final success = await PinService.removePin(verifiedPin!);
      if (success && mounted) {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.pinPageRemoveSuccess);
        _checkPinStatus();
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.pinPageErrorPrefix(e.toString().replaceAll('Exception: ', '')),
        );
      }
    }
  }

  Future<void> _togglePin(bool enable) async {
    if (!enable && _pinStatus!.pinEnabled) {
      bool pinVerified = false;
      String? verifiedPin;
      int pinAttempts = 0;
      const int maxPinAttempts = 5;

      while (!pinVerified && pinAttempts < maxPinAttempts) {
        if (!mounted) return;
        final remaining = maxPinAttempts - pinAttempts;
        final pin = await showPinDialog(
          context: context,
          title: AppLocalizations.of(context)!.pinPageDisableTitle,
          message: AppLocalizations.of(context)!.pinPageEnterPinToDisableRemaining(remaining),
          pinLength: AppStrings.pinLength,
          confirmButtonText: AppLocalizations.of(context)!.pinPageConfirmButton,
        );

        if (pin == null) return;

        pinAttempts++;
        try {
          final isValid = await PinService.verifyPin(pin);
          if (isValid) {
            pinVerified = true;
            verifiedPin = pin;
          } else if (pinAttempts >= maxPinAttempts) {
            if (mounted) {
              AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageTooManyAttempts);
            }
          } else if (mounted) {
            AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPagePinIncorrectRemaining(maxPinAttempts - pinAttempts));
          }
        } catch (e) {
          if (pinAttempts >= maxPinAttempts) {
            if (mounted) {
              AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPageTooManyAttempts);
            }
          } else if (mounted) {
            AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.pinPagePinIncorrectRemaining(maxPinAttempts - pinAttempts));
          }
        }
      }

      if (!pinVerified) return;

      try {
        print('🔄 Toggling PIN to disabled with verified PIN...');

        setState(() {
          _pinStatus = PinStatusData(
            hasPin: _pinStatus!.hasPin,
            pinEnabled: false,
            canEnablePin: _pinStatus!.canEnablePin,
            securityLevel: _pinStatus!.securityLevel,
          );
        });

        final success = await PinService.togglePin(false, verifiedPin);
        print('📊 Toggle PIN result: $success');

        if (success && mounted) {
          AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.pinPageDisableSuccess);
          print('🔄 Refreshing PIN status after toggle...');

          await Future.delayed(const Duration(milliseconds: 500));
          if (!mounted) return;

          await _checkPinStatus();
          print('✅ PIN status refreshed');
        } else {
          print('❌ Toggle PIN failed: success = $success');
          if (mounted) {
            setState(() {
              _pinStatus = PinStatusData(
                hasPin: _pinStatus!.hasPin,
                pinEnabled: true,
                canEnablePin: _pinStatus!.canEnablePin,
                securityLevel: _pinStatus!.securityLevel,
              );
            });
            AppUtils.showErrorSnackBar(
              context,
              AppLocalizations.of(context)!.pinPageDisableFailed,
            );
          }
        }
      } catch (e) {
        print('❌ Error toggling PIN: $e');
        if (mounted) {
          setState(() {
            _pinStatus = PinStatusData(
              hasPin: _pinStatus!.hasPin,
              pinEnabled: true,
              canEnablePin: _pinStatus!.canEnablePin,
              securityLevel: _pinStatus!.securityLevel,
            );
          });
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.pinPageErrorPrefix(e.toString().replaceAll('Exception: ', '')),
          );
        }
      }
    } else {
      try {
        print('🔄 Toggling PIN to enabled...');
        final success = await PinService.togglePin(true, null);
        print('📊 Toggle PIN result: $success');

        if (success && mounted) {
          AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.pinPageEnableSuccess);
          print('🔄 Refreshing PIN status after toggle...');

          await Future.delayed(const Duration(milliseconds: 500));
          if (!mounted) return;

          await _checkPinStatus();
          print('✅ PIN status refreshed');
        } else {
          print('❌ Toggle PIN failed: success = $success');
          if (mounted) {
            AppUtils.showErrorSnackBar(
              context,
              AppLocalizations.of(context)!.pinPageEnableFailed,
            );
          }
        }
      } catch (e) {
        print('❌ Error toggling PIN: $e');
        if (mounted) {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.pinPageErrorPrefix(e.toString().replaceAll('Exception: ', '')),
          );
        }
      }
    }
  }

  Widget _buildSetupForm() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.1),
            spreadRadius: 1,
            blurRadius: 5,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.pinPageCreateTitle,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Colors.grey[800],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.pinPageSetupDescription(AppStrings.pinLength),
            style: TextStyle(fontSize: 14, color: Colors.grey[600]),
          ),
          const SizedBox(height: 24),

          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _isCreatingPin ? null : _createPinWithDialog,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.buttonColor,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                disabledBackgroundColor: Colors.grey[400],
              ),
              child:
                  _isCreatingPin
                      ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Colors.white,
                          ),
                        ),
                      )
                      : Text(
                        AppLocalizations.of(context)!.pinPageCreatePinMainButton,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHasPinState() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.1),
            spreadRadius: 1,
            blurRadius: 5,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Icon(Icons.check_circle, color: Colors.green, size: 64),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context)!.pinPageHasPinTitle,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Colors.grey[800],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.pinPageHasPinDescription,
            style: TextStyle(fontSize: 14, color: Colors.grey[600]),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),

          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.grey[50],
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade200),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.pinPageToggleLabel,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: Colors.grey[800],
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _pinStatus!.pinEnabled ? AppLocalizations.of(context)!.pinPageStatusOn : AppLocalizations.of(context)!.pinPageStatusOff,
                      style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                    ),
                  ],
                ),
                Switch(
                  value: _pinStatus!.pinEnabled,
                  onChanged: (value) => _togglePin(value),
                  activeColor: const Color(0xFF4CAF50),
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _showChangePinDialog,
                  icon: const Icon(Icons.edit),
                  label: Text(AppLocalizations.of(context)!.pinPageChangeButton),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    side: BorderSide(color: Colors.blue.shade300),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _showRemovePinDialog,
                  icon: const Icon(Icons.delete),
                  label: Text(AppLocalizations.of(context)!.pinPageRemoveButton),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    side: BorderSide(color: Colors.red.shade300),
                    foregroundColor: Colors.red,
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
