import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:iwefarm/features/profile/services/wallet_service.dart';
import 'package:iwefarm/features/profile/presentation/pages/transfer_success_screen.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ThousandsSeparatorInputFormatter extends TextInputFormatter {
  final String separator;
  const ThousandsSeparatorInputFormatter({this.separator = ','});

  String _format(String digits) {
    if (digits.isEmpty) return digits;
    final reversed = digits.split('').reversed.toList();
    final parts = <String>[];
    for (var i = 0; i < reversed.length; i += 3) {
      final end = (i + 3 < reversed.length) ? i + 3 : reversed.length;
      parts.add(reversed.sublist(i, end).join());
    }
    return parts.join(separator).split('').reversed.join();
  }

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final digits = newValue.text.replaceAll(RegExp('[^0-9]'), '');
    if (digits.isEmpty) {
      return const TextEditingValue(text: '');
    }
    final formatted = _format(digits);
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

class TransferScreen extends StatefulWidget {
  const TransferScreen({super.key});

  @override
  State<TransferScreen> createState() => _TransferScreenState();
}

class _TransferScreenState extends State<TransferScreen>
    with TickerProviderStateMixin {
  final _emailController = TextEditingController();
  final FocusNode _emailFocusNode = FocusNode();
  final _amountController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  AnimationController? _fadeController;
  Animation<double>? _fadeAnimation;

  Map<String, dynamic>? _recipientUser;
  bool _isSearching = false;
  bool _isTransferring = false;
  String? _errorMessage;

  int? get _recipientUserId {
    final id = _recipientUser?['id'];
    if (id is int) return id;
    if (id is num) return id.toInt();
    return int.tryParse(id?.toString() ?? '');
  }

  @override
  void initState() {
    super.initState();
    _initializeAnimation();
    _emailController.addListener(_onEmailChanged);
    _emailFocusNode.addListener(() {
      if (!_emailFocusNode.hasFocus) {
        Future.delayed(const Duration(milliseconds: 100), () {
          if (mounted) _searchUser();
        });
      }
    });
  }

  void _initializeAnimation() {
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    );
    _fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _fadeController!, curve: Curves.easeInOut),
    );
  }

  void _onEmailChanged() {
    if (_recipientUser != null) {
      setState(() {
        _recipientUser = null;
        _errorMessage = null;
      });
      _fadeController?.reverse();
    }
  }

  @override
  void dispose() {
    _emailController.dispose();
    _emailFocusNode.dispose();
    _amountController.dispose();
    _descriptionController.dispose();
    _fadeController?.dispose();
    super.dispose();
  }

  Future<void> _searchUser() async {
    final email = _emailController.text.trim();
    if (email.isEmpty) {
      setState(
        () =>
            _errorMessage =
                AppLocalizations.of(
                  context,
                )!.transferPlantsDialogEmailOrPhoneRequired,
      );
      return;
    }

    setState(() {
      _isSearching = true;
      _errorMessage = null;
      _recipientUser = null;
    });

    try {
      final userData = await WalletService.findUserByEmail(email);
      setState(() {
        _recipientUser = userData;
        _isSearching = false;
      });
      _fadeController?.forward();
    } catch (e) {
      setState(() {
        _errorMessage = e.toString().replaceAll('Exception: ', '');
        _isSearching = false;
      });
      _fadeController?.reverse();
    }
  }

  Future<void> _performTransfer() async {
    if (!_formKey.currentState!.validate()) return;
    if (_recipientUser == null) {
      setState(
        () =>
            _errorMessage =
                AppLocalizations.of(context)!.transferScreenVerifyRecipientFirst,
      );
      return;
    }

    final raw = _amountController.text.replaceAll('.', '').replaceAll(',', '');
    final amount = int.tryParse(raw) ?? 0;

    if (amount <= 0) {
      AppUtils.showErrorSnackBar(
        context,
        AppLocalizations.of(context)!.transferScreenInvalidAmount,
      );
      return;
    }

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
            title: AppLocalizations.of(context)!.transferScreenConfirmTransfer,
            message:
                AppLocalizations.of(context)!.transferScreenPinConfirmMessage,
            pinLength: AppStrings.pinLength,
            confirmButtonText:
                AppLocalizations.of(context)!.pinPageConfirmButton,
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

        setState(() => _isTransferring = true);

        try {
          final recipientId = _recipientUserId;
          if (recipientId == null) {
            throw Exception(
              AppLocalizations.of(
                context,
              )!.transferScreenRecipientNotIdentified,
            );
          }
          final transactionData = await WalletService.transferMoney(
            toUserId: recipientId,
            amount: amount,
            description:
                _descriptionController.text.trim().isEmpty
                    ? null
                    : _descriptionController.text.trim(),
            pin: verifiedPin,
          );

          if (mounted) {
            await Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder:
                    (context) => TransferSuccessScreen(
                      transactionData: transactionData,
                      recipientInfo: _recipientUser!,
                      description:
                          _descriptionController.text.trim().isEmpty
                              ? null
                              : _descriptionController.text.trim(),
                    ),
              ),
            );
          }
        } catch (e) {
          setState(() => _isTransferring = false);
          if (mounted) {
            AppUtils.showErrorSnackBar(
              context,
              AppLocalizations.of(context)!.transferScreenTransferError(
                e.toString().replaceAll('Exception: ', ''),
              ),
            );
          }
        }
      } else {
        setState(() => _isTransferring = true);

        try {
          final recipientId = _recipientUserId;
          if (recipientId == null) {
            throw Exception(
              AppLocalizations.of(
                context,
              )!.transferScreenRecipientNotIdentified,
            );
          }
          final transactionData = await WalletService.transferMoney(
            toUserId: recipientId,
            amount: amount,
            description:
                _descriptionController.text.trim().isEmpty
                    ? null
                    : _descriptionController.text.trim(),
          );

          if (mounted) {
            await Navigator.of(context).pushReplacement(
              MaterialPageRoute(
                builder:
                    (context) => TransferSuccessScreen(
                      transactionData: transactionData,
                      recipientInfo: _recipientUser!,
                      description:
                          _descriptionController.text.trim().isEmpty
                              ? null
                              : _descriptionController.text.trim(),
                    ),
              ),
            );
          }
        } catch (e) {
          setState(() => _isTransferring = false);
          if (mounted) {
            AppUtils.showErrorSnackBar(
              context,
              AppLocalizations.of(context)!.transferScreenTransferError(
                e.toString().replaceAll('Exception: ', ''),
              ),
            );
          }
        }
      }
    } catch (e) {
      setState(() => _isTransferring = true);

      try {
        final recipientId = _recipientUserId;
        if (recipientId == null) {
          throw Exception(
            AppLocalizations.of(context)!.transferScreenRecipientNotIdentified,
          );
        }
        final transactionData = await WalletService.transferMoney(
          toUserId: recipientId,
          amount: amount,
          description:
              _descriptionController.text.trim().isEmpty
                  ? null
                  : _descriptionController.text.trim(),
        );

        if (mounted) {
          await Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder:
                  (context) => TransferSuccessScreen(
                    transactionData: transactionData,
                    recipientInfo: _recipientUser!,
                    description:
                        _descriptionController.text.trim().isEmpty
                            ? null
                            : _descriptionController.text.trim(),
                  ),
            ),
          );
        }
      } catch (e) {
        setState(() => _isTransferring = false);
        if (mounted) {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.transferScreenTransferError(
              e.toString().replaceAll('Exception: ', ''),
            ),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        title: Text(
          AppLocalizations.of(context)!.assetPageTransferPoints,
          style: const TextStyle(
            color: Colors.black87,
            fontSize: 20,
            fontWeight: FontWeight.w600,
          ),
        ),
        centerTitle: true,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new, color: Colors.black87),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 20,
                ),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildEmailInputSection(),
                      if (_isSearching) _buildLoadingState(),
                      if (_errorMessage != null && !_isSearching)
                        _buildErrorSection(),
                      if (_recipientUser != null) ...[
                        FadeTransition(
                          opacity: _fadeAnimation!,
                          child: _buildRecipientSection(),
                        ),
                      ],
                      const SizedBox(height: 24),
                      _buildAmountAndDescriptionSection(),
                    ],
                  ),
                ),
              ),
            ),
            _buildTransferButton(),
          ],
        ),
      ),
    );
  }

  Widget _buildEmailInputSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.transferSuccessScreenRecipientInfoTitle,
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: Colors.black87,
          ),
        ),
        const SizedBox(height: 16),
        TextFormField(
          controller: _emailController,
          focusNode: _emailFocusNode,
          keyboardType: TextInputType.emailAddress,
          decoration: InputDecoration(
            hintText:
                AppLocalizations.of(context)!.transferScreenRecipientHint,
            suffixIcon:
                _isSearching
                    ? const SizedBox(
                      width: 24,
                      height: 24,
                      child: Padding(
                        padding: EdgeInsets.all(12),
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Color(0xFF0984e3),
                          ),
                        ),
                      ),
                    )
                    : IconButton(
                      icon: Icon(Icons.search, color: Colors.grey.shade600),
                      onPressed: _searchUser,
                    ),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.grey.shade300, width: 1),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.grey.shade300),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFF0984e3), width: 2),
            ),
            contentPadding: const EdgeInsets.symmetric(
              vertical: 16,
              horizontal: 16,
            ),
          ),
          onFieldSubmitted: (_) => _searchUser(),
        ),
      ],
    );
  }

  Widget _buildLoadingState() {
    return const SizedBox.shrink();
  }

  Widget _buildErrorSection() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      margin: const EdgeInsets.only(top: 16),
      decoration: BoxDecoration(
        color: const Color(0xFFFEE2E2),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFEF4444)),
      ),
      child: Row(
        children: [
          const Icon(Icons.info_outline, color: Color(0xFFEF4444), size: 24),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              _errorMessage!,
              style: const TextStyle(
                color: Color(0xFFEF4444),
                fontSize: 15,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRecipientSection() {
    final recipientName = _recipientUser!['full_name'] ?? 'Unknown';
    final recipientEmail = _recipientUser!['email'] ?? '';

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      margin: const EdgeInsets.only(top: 16),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(12),
      ),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isCompact = constraints.maxWidth < 260;
          final avatar = Container(
            width: 48,
            height: 48,
            decoration: const BoxDecoration(
              color: Color(0xFFD6EAF8),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.person_rounded,
              color: Color(0xFF3498DB),
              size: 28,
            ),
          );
          final details = Column(
            crossAxisAlignment:
                isCompact
                    ? CrossAxisAlignment.center
                    : CrossAxisAlignment.start,
            children: [
              Text(
                recipientName,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textAlign: isCompact ? TextAlign.center : TextAlign.start,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: Colors.black87,
                ),
              ),
              if (recipientEmail.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(
                  recipientEmail,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textAlign: isCompact ? TextAlign.center : TextAlign.start,
                  style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
                ),
              ],
            ],
          );

          if (isCompact) {
            return Column(
              mainAxisSize: MainAxisSize.min,
              children: [avatar, const SizedBox(height: 12), details],
            );
          }

          return Row(
            children: [
              avatar,
              const SizedBox(width: 16),
              Expanded(child: details),
            ],
          );
        },
      ),
    );
  }

  Widget _buildAmountAndDescriptionSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.assetPageTransactionDetailTitle,
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w600,
            color: Colors.black87,
          ),
        ),
        const SizedBox(height: 16),
        TextFormField(
          controller: _amountController,
          keyboardType: TextInputType.number,
          inputFormatters: [ThousandsSeparatorInputFormatter()],
          style: const TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.w700,
            color: Colors.black87,
          ),
          textAlign: TextAlign.center,
          decoration: InputDecoration(
            hintText: '0',
            hintStyle: TextStyle(
              color: Colors.grey.shade400,
              fontSize: 22,
              fontWeight: FontWeight.w700,
            ),
            suffixText: ' ${AppLocalizations.of(context)!.transferScreenPointsUnit}',
            suffixStyle: const TextStyle(
              color: Colors.black87,
              fontSize: 20,
              fontWeight: FontWeight.w700,
            ),
            contentPadding: const EdgeInsets.symmetric(vertical: 16),
            enabledBorder: const UnderlineInputBorder(
              borderSide: BorderSide(color: Colors.grey),
            ),
            focusedBorder: const UnderlineInputBorder(
              borderSide: BorderSide(color: Color(0xFF0984e3), width: 2),
            ),
          ),
          validator: (value) {
            final rawValue = value?.replaceAll('.', '').replaceAll(',', '');
            if (rawValue == null || rawValue.isEmpty) {
              return AppLocalizations.of(context)!.transferScreenEnterAmount;
            }
            final n = int.tryParse(rawValue);
            if (n == null || n <= 0) {
              return AppLocalizations.of(context)!.transferScreenInvalidAmount;
            }
            return null;
          },
        ),
        const SizedBox(height: 24),
        TextFormField(
          controller: _descriptionController,
          decoration: InputDecoration(
            labelText: AppLocalizations.of(context)!.transferScreenMessageLabel,
            hintText: AppLocalizations.of(context)!.transferScreenMessageHint,
            prefixIcon: const Icon(Icons.message_outlined),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.grey.shade300, width: 1),
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.grey.shade300),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFF0984e3), width: 2),
            ),
            contentPadding: const EdgeInsets.symmetric(
              vertical: 16,
              horizontal: 16,
            ),
          ),
          maxLines: 3,
          maxLength: 200,
        ),
      ],
    );
  }

  Widget _buildTransferButton() {
    return Padding(
      padding: const EdgeInsets.all(24.0),
      child: SizedBox(
        width: double.infinity,
        child: ElevatedButton(
          onPressed: _isTransferring ? null : _performTransfer,
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF22C55E),
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(vertical: 18),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            elevation: 0,
          ),
          child: Center(
            child:
                _isTransferring
                    ? const SizedBox(
                      height: 24,
                      width: 24,
                      child: CircularProgressIndicator(
                        strokeWidth: 3,
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                      ),
                    )
                    : Text(
                      AppLocalizations.of(
                        context,
                      )!.transferScreenConfirmTransfer,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
          ),
        ),
      ),
    );
  }
}
