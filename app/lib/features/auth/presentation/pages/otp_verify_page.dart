import 'dart:async';

import 'package:flutter/material.dart';
import 'package:pin_code_fields/pin_code_fields.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/auth/services/register_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _OtpVerificationScreenState extends State<OtpVerificationScreen> {
  TextEditingController otpController = TextEditingController();
  bool _isLoading = false;
  int _resendCooldown = 0;
  Timer? _resendTimer;

  @override
  void dispose() {
    otpController.dispose();
    _resendTimer?.cancel();
    super.dispose();
  }

  void _startResendCooldown([int seconds = 60]) {
    _resendTimer?.cancel();
    setState(() => _resendCooldown = seconds);
    _resendTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      if (_resendCooldown <= 1) {
        t.cancel();
        setState(() => _resendCooldown = 0);
      } else {
        setState(() => _resendCooldown--);
      }
    });
  }

  Future<void> _resendOtp() async {
    if (_resendCooldown > 0 || _isLoading) return;
    setState(() => _isLoading = true);
    final prefs = await SharedPreferences.getInstance();
    final email = prefs.getString('email') ?? '';
    final result = await RegisterService.resendEmailOtp(email);
    if (!mounted) return;
    setState(() => _isLoading = false);
    final message = result['message'] ?? '';
    if (result['status'] == 'success') {
      AppUtils.showSuccessSnackBar(context, message);
      _startResendCooldown();
    } else {
      AppUtils.showErrorSnackBar(context, message);
    }
  }

  void _verifyOtp() async {
    setState(() => _isLoading = true);
    try {
      final prefs = await SharedPreferences.getInstance();
      String enteredOtp = otpController.text;
      log('Entered email: ${prefs.getString('email')}', 'debug');

      final result = await RegisterService.verifyEmailOtp(
        prefs.getString('email') ?? '',
        enteredOtp,
      );
      final status = result['status'] ?? 'error';
      final message = result['message'] ?? '';
      if (status == 'success') {
        if (!mounted) return;
        AppUtils.showSuccessSnackBar(context, message);
        await Future.delayed(const Duration(milliseconds: 300));
        if (!mounted) return;
        Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
      } else {
        if (!mounted) return;
        AppUtils.showErrorSnackBar(context, message);
      }
    } catch (e) {
      log('Verify OTP error: $e', 'error');
      if (mounted) {
        AppUtils.showErrorSnackBar(
            context, 'Không thể kết nối máy chủ. Vui lòng thử lại.');
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: Icon(Icons.arrow_back, color: Colors.grey[800]),
          onPressed: () {
            Navigator.pop(context);
          },
        ),
      ),
      body: Stack(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 20),
                Text(
                  AppLocalizations.of(context)!.otpVerifyPageTitle,
                  style: TextStyle(
                    fontSize: 32,
                    fontWeight: FontWeight.bold,
                    color: Colors.grey[800],
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  AppLocalizations.of(context)!.otpVerifyPageSentToEmail,
                  style: TextStyle(fontSize: 16, color: Colors.grey[600]),
                ),
                const SizedBox(height: 40),
                PinCodeTextField(
                  appContext: context,
                  length: 6,
                  controller: otpController,
                  keyboardType: TextInputType.number,
                  pinTheme: PinTheme(
                    shape: PinCodeFieldShape.box,
                    borderRadius: BorderRadius.circular(12),
                    fieldHeight: 50,
                    fieldWidth: 45,
                    activeFillColor: Colors.grey[100],
                    inactiveFillColor: Colors.grey[100],
                    selectedFillColor: Colors.white,
                    activeColor: Colors.green[400],
                    inactiveColor: Colors.grey[300],
                    selectedColor: Colors.green[400],
                    borderWidth: 2,
                  ),
                  backgroundColor: Colors.transparent,
                  enableActiveFill: true,
                  onChanged: (value) {
                  },
                  onCompleted: (value) {
                    _verifyOtp();
                  },
                ),
                const SizedBox(height: 20),
                Center(
                  child: TextButton(
                    onPressed: _resendCooldown > 0 ? null : _resendOtp,
                    child: Text(
                      _resendCooldown > 0
                          ? AppLocalizations.of(context)!
                              .otpVerifyPageResendCooldown(_resendCooldown)
                          : AppLocalizations.of(context)!.otpVerifyPageResendPrompt,
                      style: TextStyle(
                        color: _resendCooldown > 0
                            ? Colors.grey
                            : Colors.green[600],
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
                Expanded(child: Container()),
              ],
            ),
          ),
          if (_isLoading)
            Positioned.fill(
              child: Container(
                color: Colors.black.withOpacity(0.4),
                child: const Center(
                  child: CircularProgressIndicator(
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class OtpVerificationScreen extends StatefulWidget {
  const OtpVerificationScreen({super.key});

  @override
  State<OtpVerificationScreen> createState() => _OtpVerificationScreenState();
}
