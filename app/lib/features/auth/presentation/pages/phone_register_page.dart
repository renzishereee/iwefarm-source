import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:iwefarm/features/auth/services/phone_login_service.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/shared/widgets/custom_text_field.dart';
import 'package:iwefarm/features/auth/services/phone_register_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PhoneRegisterPage extends StatefulWidget {
  final String? initialReferralCode;
  const PhoneRegisterPage({super.key, this.initialReferralCode});

  @override
  State<PhoneRegisterPage> createState() => _PhoneRegisterPageState();
}

class _PhoneRegisterPageState extends State<PhoneRegisterPage> {
  final _formKey = GlobalKey<FormState>();
  final _phoneController = TextEditingController();
  final _fullNameController = TextEditingController();
  final _inviteCodeController = TextEditingController();

  bool _isLoading = false;
  bool _isVerifying = false;
  String? _verificationId;
  String? _sentPhone;
  int? _resendToken;

  final FirebaseAuth _auth = FirebaseAuth.instance;

  @override
  void initState() {
    super.initState();
    final ref = widget.initialReferralCode?.trim();
    if (ref != null && ref.isNotEmpty) {
      _inviteCodeController.text = ref.toUpperCase();
    }
  }

  @override
  void dispose() {
    _phoneController.dispose();
    _fullNameController.dispose();
    _inviteCodeController.dispose();
    super.dispose();
  }

  Future<void> _sendOTP() async {
    if (_isLoading || _isVerifying) return;

    final phone = _phoneController.text.trim();
    final fullName = _fullNameController.text.trim();

    if (fullName.isEmpty) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneRegisterPagePleaseEnterFullName);
      return;
    }

    if (phone.isEmpty) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneRegisterPagePleaseEnterPhone);
      return;
    }

    if (!PhoneUtils.isValidInternationalPhoneNumber(phone)) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneRegisterPageInvalidPhone);
      return;
    }

    setState(() => _isLoading = true);

    final formattedPhone = PhoneUtils.formatInternationalPhoneNumber(phone);

    try {
      final result = await PhoneLoginService.sendLoginOtp(formattedPhone);
      if (!mounted) return;
      if (result['status'] == 'success') {
        setState(() {
          _sentPhone = formattedPhone;
          _verificationId = 'zalo';
          _isLoading = false;
          _isVerifying = true;
        });
        AppUtils.showSuccessSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.phoneRegisterPageOtpSent,
        );
      } else {
        setState(() => _isLoading = false);
        AppUtils.showErrorSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.phoneRegisterPageVerificationFailed,
        );
      }
    } on FirebaseAuthException catch (e) {
      logPhoneAuthFailure(
        source: 'phone_register_page.catch',
        phone: formattedPhone,
        exception: e,
      );
      if (mounted) {
        setState(() => _isLoading = false);
        String message = AppLocalizations.of(context)!.phoneRegisterPageAuthErrorWithReason(e.message ?? '');
        if (e.code == 'app-not-authorized') {
          message = AppLocalizations.of(context)!.phoneRegisterPageAppNotAuthorized;
        }
        AppUtils.showErrorSnackBar(context, message);
      }
    } catch (e, stackTrace) {
      logPhoneAuthUnexpectedError(
        source: 'phone_register_page.catch',
        phone: formattedPhone,
        error: e,
        stackTrace: stackTrace,
      );
      if (mounted) {
        setState(() => _isLoading = false);

        if (e.toString().contains('channel-error') ||
            e.toString().contains('PlatformException')) {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.phoneRegisterPagePhoneNotConfigured,
          );

          showDialog(
            context: context,
            builder:
                (context) => AlertDialog(
                  title: Text(AppLocalizations.of(context)!.phoneRegisterPageNoticeTitle),
                  content: Text(AppLocalizations.of(context)!.phoneRegisterPagePhoneUpdatingContent),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: Text(AppLocalizations.of(context)!.phoneRegisterPageClose),
                    ),
                    ElevatedButton(
                      onPressed: () {
                        Navigator.pop(context);
                        Navigator.pop(context);
                      },
                      child: Text(AppLocalizations.of(context)!.phoneRegisterPageRegisterWithEmail),
                    ),
                  ],
                ),
          );
        } else {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.phoneRegisterPageSendOtpError,
          );
        }
      }
    }
  }

  Future<void> _registerWithOtp(String otp) async {
    try {
      setState(() => _isLoading = true);

      final result = await PhoneRegisterService.registerWithPhone(
        phone: _sentPhone ?? PhoneUtils.formatInternationalPhoneNumber(_phoneController.text.trim()),
        otp: otp,
        fullName: _fullNameController.text.trim(),
        referralCode:
            _inviteCodeController.text.trim().isEmpty
                ? null
                : _inviteCodeController.text.trim().toUpperCase(),
      );

      if (!mounted) return;

      if (result['status'] == 'success') {
        AppUtils.showSuccessSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.phoneRegisterPageRegisterSuccess,
        );

        Future.delayed(const Duration(milliseconds: 500), () {
          if (mounted) {
            Navigator.pushNamedAndRemoveUntil(
              context,
              '/home_with_index',
              (route) => false,
              arguments: 0,
            );
          }
        });
      } else {
        AppUtils.showErrorSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.phoneRegisterPageRegisterFailed,
        );
        setState(() => _isLoading = false);
      }
    } catch (e) {
      log('Error signing in with credential: $e', 'error');
      if (mounted) {
        setState(() => _isLoading = false);
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneRegisterPageSignInErrorWithReason(e.toString()));
      }
    }
  }

  void _showOTPDialog() {
    final otpController = TextEditingController();

    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => AlertDialog(
            title: Text(AppLocalizations.of(context)!.phoneRegisterPageEnterOtpTitle),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  AppLocalizations.of(context)!.phoneRegisterPageOtpSentToPhone(_phoneController.text),
                  style: const TextStyle(fontSize: 14),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: otpController,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: InputDecoration(
                    labelText: AppLocalizations.of(context)!.phoneRegisterPageOtpLabel,
                    hintText: AppLocalizations.of(context)!.phoneRegisterPageOtpHint,
                    border: const OutlineInputBorder(),
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () {
                  Navigator.pop(context);
                  setState(() => _isVerifying = false);
                },
                child: Text(AppLocalizations.of(context)!.phoneRegisterPageCancel),
              ),
              TextButton(
                onPressed: () => _sendOTP(),
                child: Text(AppLocalizations.of(context)!.phoneRegisterPageResend),
              ),
              ElevatedButton(
                onPressed: () async {
                  final otp = otpController.text.trim();
                  if (otp.isEmpty || otp.length != 6) {
                    AppUtils.showErrorSnackBar(
                      context,
                      AppLocalizations.of(context)!.phoneRegisterPageEnterOtp6Digits,
                    );
                    return;
                  }

                  Navigator.pop(context);

                  if (_sentPhone == null) {
                    AppUtils.showErrorSnackBar(
                      context,
                      AppLocalizations.of(context)!.phoneRegisterPageInvalidSession,
                    );
                    return;
                  }

                  await _registerWithOtp(otp);
                },
                child: Text(AppLocalizations.of(context)!.phoneRegisterPageConfirm),
              ),
            ],
          ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isVerifying && _verificationId != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (_isVerifying) {
          setState(() => _isVerifying = false);
          _showOTPDialog();
        }
      });
    }

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        leadingWidth: 72,
        leading: Padding(
          padding: const EdgeInsets.only(left: 16.0),
          child: CircleAvatar(
            radius: 18,
            backgroundColor: Colors.white,
            child: IconButton(
              icon: Icon(
                Icons.arrow_back_ios_new,
                size: 18,
                color: AppColors.lightPrimary,
              ),
              onPressed: () => Navigator.of(context).maybePop(),
            ),
          ),
        ),
        title: Text(
          AppLocalizations.of(context)!.phoneRegisterPageTitle,
          style: const TextStyle(color: Colors.black87, fontWeight: FontWeight.w700),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
        children: [
          const SizedBox(height: 8),

          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.blue.shade50,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.blue.shade200),
            ),
            child: Row(
              children: [
                Icon(Icons.info_outline, color: Colors.blue.shade700),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    AppLocalizations.of(context)!.phoneRegisterPageInfoText,
                    style: TextStyle(fontSize: 14, color: Colors.blue.shade900),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 16),

          Form(
            key: _formKey,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                children: [
                  const SizedBox(height: 8),

                  CustomTextField(
                    context,
                    icon: Icons.person_outline,
                    labelText: AppLocalizations.of(context)!.phoneRegisterPageFullNameLabel,
                    controller: _fullNameController,
                    showDivider: true,
                  ),

                  CustomTextField(
                    context,
                    icon: Icons.phone_outlined,
                    labelText: AppLocalizations.of(context)!.phoneRegisterPagePhoneLabel,
                    controller: _phoneController,
                    keyboardType: TextInputType.phone,
                    showDivider: true,
                  ),

                  const SizedBox(height: 24),

                  Text(
                    AppLocalizations.of(context)!.phoneRegisterPageInviteCodeLabel,
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey.shade600,
                      fontWeight: FontWeight.w500,
                    ),
                  ),

                  CustomTextField(
                    context,
                    icon: Icons.card_giftcard_outlined,
                    labelText: AppLocalizations.of(context)!.phoneRegisterPageInviteCodeLabel,
                    controller: _inviteCodeController,
                    showDivider: false,
                    requiredField: false,
                  ),

                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 16,
                    ),
                    child: SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppColors.buttonColor,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          elevation: 0,
                          shadowColor: Colors.transparent,
                        ),
                        onPressed: _isLoading ? null : _sendOTP,
                        child:
                            _isLoading
                                ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    valueColor: AlwaysStoppedAnimation<Color>(
                                      Colors.white,
                                    ),
                                  ),
                                )
                                : Text(
                                  AppLocalizations.of(context)!.phoneRegisterPageSendOtpButton,
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                    color: Colors.white,
                                  ),
                                ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 18),

          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.grey.shade100,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  AppLocalizations.of(context)!.phoneRegisterPageNoteLabel,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: Colors.grey.shade800,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  AppLocalizations.of(context)!.phoneRegisterPageNoteInternational,
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
                ),
                Text(
                  AppLocalizations.of(context)!.phoneRegisterPageNoteExample,
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),
        ],
      ),
    );
  }
}
