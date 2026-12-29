import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'dart:io' show Platform;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/core/utils/message_utils.dart';
import 'package:iwefarm/shared/widgets/custom_text_field.dart';
import 'package:iwefarm/features/auth/services/phone_login_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PhoneLoginPage extends StatefulWidget {
  const PhoneLoginPage({super.key});

  @override
  State<PhoneLoginPage> createState() => _PhoneLoginPageState();
}

class _PhoneLoginPageState extends State<PhoneLoginPage> {
  final _formKey = GlobalKey<FormState>();
  final _phoneController = TextEditingController();

  bool _isLoading = false;
  bool _isVerifying = false;
  String? _verificationId;
  String? _sentPhone;
  int? _resendToken;

  final FirebaseAuth _auth = FirebaseAuth.instance;

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  Future<bool> _ensureAPNSToken() async {
    if (!Platform.isIOS) return true;

    try {
      final messaging = FirebaseMessaging.instance;

      final settings = await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      if (settings.authorizationStatus == AuthorizationStatus.denied) {
        log('Notification permission denied by user', 'warning');
        return true;
      }

      String? apnsToken = await messaging.getAPNSToken();

      if (apnsToken == null) {
        log('APNS token not available, waiting...', 'warning');
        await Future.delayed(const Duration(seconds: 3));
        apnsToken = await messaging.getAPNSToken();

        if (apnsToken == null) {
          log(
            'APNS token still not available - Phone auth may not work on iOS without APNs setup',
            'warning',
          );
          log(
            'Please setup APNs key in Firebase Console - See IOS_APNS_SETUP_REQUIRED.md',
            'warning',
          );
          return true;
        } else {
          log('APNS token obtained on retry', 'debug');
          return true;
        }
      } else {
        log('APNS token available', 'debug');
        return true;
      }
    } catch (e) {
      log('Error checking APNS token: $e', 'error');
      return true;
    }
  }

  Future<void> _sendOTP() async {
    if (_isLoading || _isVerifying) return;

    final phone = _phoneController.text.trim();

    if (phone.isEmpty) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneLoginPageEnterPhoneNumber);
      return;
    }

    if (!PhoneUtils.isValidInternationalPhoneNumber(phone)) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneLoginPageInvalidPhoneNumber);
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
          result['message'] ?? AppLocalizations.of(context)!.phoneLoginPageOtpSentToYourPhone,
        );
      } else {
        setState(() => _isLoading = false);
        AppUtils.showErrorSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.phoneLoginPageSendOtpError,
        );
      }
    } on FirebaseAuthException catch (e) {
      logPhoneAuthFailure(
        source: 'phone_login_page.catch',
        phone: formattedPhone,
        exception: e,
      );
      if (mounted) {
        setState(() => _isLoading = false);
        String message = AppLocalizations.of(context)!.phoneLoginPageAuthErrorWithReason(e.message ?? '');
        if (e.code == 'app-not-authorized') {
          message = AppLocalizations.of(context)!.phoneLoginPageAppNotAuthorized;
        }
        AppUtils.showErrorSnackBar(context, message);
      }
    } catch (e, stackTrace) {
      logPhoneAuthUnexpectedError(
        source: 'phone_login_page.catch',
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
            AppLocalizations.of(context)!.phoneLoginPagePhoneLoginNotConfigured,
          );

          showDialog(
            context: context,
            builder:
                (context) => AlertDialog(
                  title: Text(AppLocalizations.of(context)!.phoneLoginPageNoticeTitle),
                  content: Text(
                    AppLocalizations.of(context)!.phoneLoginPagePhoneLoginUpdatingNotice,
                  ),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: Text(AppLocalizations.of(context)!.phoneLoginPageClose),
                    ),
                    ElevatedButton(
                      onPressed: () {
                        Navigator.pop(context);
                        Navigator.pop(context);
                      },
                      child: Text(AppLocalizations.of(context)!.phoneLoginPageLoginWithEmail),
                    ),
                  ],
                ),
          );
        } else {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.phoneLoginPageSendOtpError,
          );
        }
      }
    }
  }

  Future<void> _loginWithOtp(String otp) async {
    try {
      setState(() => _isLoading = true);

      final result = await PhoneLoginService.loginWithPhone(
        phone: _sentPhone ?? PhoneUtils.formatInternationalPhoneNumber(_phoneController.text.trim()),
        otp: otp,
      );

      if (!mounted) return;

      if (result['status'] == 'success') {
        AppUtils.showSuccessSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.phoneLoginPageLoginSuccess,
        );

        Future.delayed(const Duration(milliseconds: 500), () async {
          if (mounted) {
            try {
              await MessageUtils.initializeMessaging();
            } catch (e) {
            }
            if (!mounted) return;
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
          result['message'] ?? AppLocalizations.of(context)!.phoneLoginPageLoginFailed,
        );
        setState(() => _isLoading = false);
      }
    } catch (e) {
      log('Error signing in with credential: $e', 'error');
      if (mounted) {
        setState(() => _isLoading = false);
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.phoneLoginPageAuthenticationErrorWithReason(e.toString()));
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
            title: Text(AppLocalizations.of(context)!.phoneLoginPageEnterOtp),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  AppLocalizations.of(context)!.phoneLoginPageOtpSentToPhone(_phoneController.text),
                  style: const TextStyle(fontSize: 14),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: otpController,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: InputDecoration(
                    labelText: AppLocalizations.of(context)!.phoneLoginPageOtpLabel,
                    hintText: AppLocalizations.of(context)!.phoneLoginPageOtpHint,
                    border: OutlineInputBorder(),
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
                child: Text(AppLocalizations.of(context)!.phoneLoginPageCancel),
              ),
              TextButton(
                onPressed: () => _sendOTP(),
                child: Text(AppLocalizations.of(context)!.phoneLoginPageResend),
              ),
              ElevatedButton(
                onPressed: () async {
                  final otp = otpController.text.trim();
                  if (otp.isEmpty || otp.length != 6) {
                    AppUtils.showErrorSnackBar(
                      context,
                      AppLocalizations.of(context)!.phoneLoginPageEnterSixDigitOtp,
                    );
                    return;
                  }

                  Navigator.pop(context);

                  if (_sentPhone == null) {
                    AppUtils.showErrorSnackBar(
                      context,
                      AppLocalizations.of(context)!.phoneLoginPageInvalidVerificationSession,
                    );
                    return;
                  }

                  await _loginWithOtp(otp);
                },
                child: Text(AppLocalizations.of(context)!.phoneLoginPageConfirm),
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
          AppLocalizations.of(context)!.phoneLoginPageTitle,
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
                    AppLocalizations.of(context)!.phoneLoginPageInfoText,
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
                    icon: Icons.phone_outlined,
                    labelText: AppLocalizations.of(context)!.phoneLoginPagePhoneLabel,
                    controller: _phoneController,
                    keyboardType: TextInputType.phone,
                    showDivider: false,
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
                                  AppLocalizations.of(context)!.phoneLoginPageSendOtpButton,
                                  style: TextStyle(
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
                  AppLocalizations.of(context)!.phoneLoginPageNoteLabel,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: Colors.grey.shade800,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  AppLocalizations.of(context)!.phoneLoginPageNoteInternational,
                  style: TextStyle(fontSize: 13, color: Colors.grey.shade700),
                ),
                Text(
                  AppLocalizations.of(context)!.phoneLoginPageNoteExample,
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
