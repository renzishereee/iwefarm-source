import 'package:flutter/material.dart';
import 'package:pin_code_fields/pin_code_fields.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/features/auth/services/forgot_pw_service.dart';

class _OtpVerificationScreenState extends State<OtpVerificationScreen> {
  TextEditingController? otpController = TextEditingController();
  bool _isLoading = false;
  TextEditingController? _passwordController = TextEditingController();
  TextEditingController? _confirmPasswordController = TextEditingController();
  bool _obscurePassword = true;
  bool _obscureConfirm = true;
  final _formKey = GlobalKey<FormState>();
  String _currentPassword = '';
  bool _isDisposed = false;

  @override
  void initState() {
    super.initState();
    otpController ??= TextEditingController();
    _passwordController ??= TextEditingController();
    _confirmPasswordController ??= TextEditingController();
  }

  @override
  void dispose() {
    if (_isDisposed) return;
    _isDisposed = true;
    
    WidgetsBinding.instance.addPostFrameCallback((_) {
      try {
        otpController?.dispose();
      } catch (e) {
      }
      try {
        _passwordController?.dispose();
      } catch (e) {
      }
      try {
        _confirmPasswordController?.dispose();
      } catch (e) {
      }
    });
    
    otpController = null;
    _passwordController = null;
    _confirmPasswordController = null;
    
    super.dispose();
  }

  Future<void> _verifyOtp() async {
    if (_isDisposed || !mounted) return;
    
    final String enteredOtp = otpController?.text ?? '';
    final String newPassword = _passwordController?.text ?? '';
    final String confirmPassword = _confirmPasswordController?.text ?? '';
    
    if (enteredOtp.isEmpty || newPassword.isEmpty || confirmPassword.isEmpty) {
      if (!_isDisposed && mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPagePleaseFillAllFields);
      }
      return;
    }
    
    if (!mounted) return;
    setState(() => _isLoading = true);
    
    try {
      final prefs = await SharedPreferences.getInstance();
      if (!mounted || _isDisposed) return;
      
      log('Entered email: ${prefs.getString('email')}', 'debug');

      final result = await ForgotPasswordService.verifyResetOtp(
        prefs.getString('email') ?? '',
        enteredOtp,
        newPassword,
        confirmPassword,
      );

      if (!mounted || _isDisposed) return;
      
      final status = result['status'] ?? 'error';
      final message = result['message'] ?? '';
      
      if (status == 'success') {
        AppUtils.showSuccessSnackBar(context, message);
        Future.delayed(const Duration(milliseconds: 1000), () {
          if (mounted && !_isDisposed) {
            Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
          }
        });
      } else {
        AppUtils.showErrorSnackBar(context, message);
      }
    } catch (e) {
      if (mounted && !_isDisposed) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPageErrorOccurredTryAgain);
        log('Error in _verifyOtp: $e', 'error');
      }
    } finally {
      if (mounted && !_isDisposed) {
        setState(() => _isLoading = false);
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
                  AppLocalizations.of(context)!.changePwPageVerifyOtpTitle,
                  style: TextStyle(
                    fontSize: 32,
                    fontWeight: FontWeight.bold,
                    color: Colors.grey[800],
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  AppLocalizations.of(context)!.changePwPageOtpSentDescription,
                  style: TextStyle(fontSize: 16, color: Colors.grey[600]),
                ),
                const SizedBox(height: 40),
                PinCodeTextField(
                  appContext: context,
                  length: 6,
                  controller: _isDisposed ? null : otpController,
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
                  },
                ),
                const SizedBox(height: 20),
                Center(
                  child: TextButton(
                    onPressed: () {
                    },
                    child: Text(
                      AppLocalizations.of(context)!.changePwPageResendCode,
                      style: TextStyle(
                        color: Colors.green[600],
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 8),

                Form(
                  key: _formKey,
                  child: Column(
                    children: [
                      TextFormField(
                        controller: _isDisposed ? null : _passwordController,
                        obscureText: _obscurePassword,
                        autovalidateMode: AutovalidateMode.onUserInteraction,
                        onChanged: (value) => _currentPassword = value,
                        decoration: InputDecoration(
                          labelText: AppLocalizations.of(context)!.changePwPageNewPasswordLabel,
                          hintText: AppLocalizations.of(context)!.changePwPageNewPasswordHint,
                          filled: true,
                          fillColor: Colors.grey[100],
                          prefixIcon: const Icon(Icons.lock_outline),
                          suffixIcon: IconButton(
                            icon: Icon(_obscurePassword ? Icons.visibility_off : Icons.visibility),
                            onPressed: () {
                              if (!mounted || _isDisposed) return;
                              setState(() => _obscurePassword = !_obscurePassword);
                            },
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: BorderSide.none,
                          ),
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return AppLocalizations.of(context)!.changePwPageEnterNewPassword;
                          }
                          if (value.trim().length < 6) {
                            return AppLocalizations.of(context)!.registerPagePasswordTooShort;
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 12),
                const SizedBox(height: 12),

                      TextFormField(
                        controller: _isDisposed ? null : _confirmPasswordController,
                        obscureText: _obscureConfirm,
                        autovalidateMode: AutovalidateMode.onUserInteraction,
                        decoration: InputDecoration(
                          labelText: AppLocalizations.of(context)!.changePwPageConfirmPasswordLabel,
                          hintText: AppLocalizations.of(context)!.changePwPageConfirmPasswordHint,
                          filled: true,
                          fillColor: Colors.grey[100],
                          prefixIcon: const Icon(Icons.lock_outline),
                          suffixIcon: IconButton(
                            icon: Icon(_obscureConfirm ? Icons.visibility_off : Icons.visibility),
                            onPressed: () {
                              if (!mounted || _isDisposed) return;
                              setState(() => _obscureConfirm = !_obscureConfirm);
                            },
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: BorderSide.none,
                          ),
                        ),
                        validator: (value) {
                          if (value == null || value.trim().isEmpty) {
                            return AppLocalizations.of(context)!.changePwPageConfirmPasswordRequired;
                          }
                          if (value != _currentPassword) {
                            return AppLocalizations.of(context)!.changePwPagePasswordsDoNotMatch;
                          }
                          return null;
                        },
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),

                SizedBox(
                  width: double.infinity,
                  height: 52,
                  child: ElevatedButton(
                    onPressed: (_isLoading || _isDisposed)
                        ? null
                        : () async {
                            if (!_formKey.currentState!.validate()) {
                              return;
                            }
                            
                            if (_isLoading || _isDisposed) return;
                            
                            try {
                              await _verifyOtp();
                            } catch (e) {
                              if (mounted && !_isDisposed) {
                                log('Error in button handler: $e', 'error');
                              }
                            }
                          },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.green.shade600,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      elevation: 0,
                    ),
                    child: _isLoading
                        ? const SizedBox(
                            height: 20,
                            width: 20,
                            child: CircularProgressIndicator(
                              color: Colors.white,
                              strokeWidth: 2,
                            ),
                          )
                        : Text(AppLocalizations.of(context)!.changePwPageChangePasswordButton, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                  ),
                ),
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
  

  const OtpVerificationScreen({
    super.key,
  });

  @override
  State<OtpVerificationScreen> createState() => _OtpVerificationScreenState();
}
