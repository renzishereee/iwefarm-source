import 'dart:convert';
import 'dart:math';
import 'dart:io' show Platform;

import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:crypto/crypto.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:iwefarm/shared/widgets/custom_text_field.dart';
import 'package:iwefarm/features/pages.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/auth/services/login_services.dart';
import 'package:iwefarm/features/auth/services/phone_login_service.dart';
import 'package:iwefarm/core/utils/message_utils.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:iwefarm/features/auth/presentation/pages/forgot_pw_page.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage>
    with SingleTickerProviderStateMixin {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  final FirebaseAuth _auth = FirebaseAuth.instance;
  late final TabController _tabController;
  bool _obscure = true;
  bool _isDisposed = false;
  String? _logoUrl;
  bool _isLoadingLogo = true;
  bool _isLoading = false;
  bool _isPhoneLoading = false;
  bool _isSocialLoading = false;
  bool _isAppleAvailable = false;
  bool _otpSent = false;
  String? _verificationId;
  String? _sentPhone;
  String _phoneMode = 'password';
  final _phonePasswordController = TextEditingController();
  bool _obscurePhonePassword = true;
  int? _resendToken;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _tabController.addListener(() {
      if (!_tabController.indexIsChanging || _isDisposed || !mounted) return;
      setState(() {});
    });
    _loadLogo();
    _initializeGoogleSignIn();
    _loadAppleAvailability();
  }

  Future<void> _initializeGoogleSignIn() async {
    try {
      await GoogleSignIn.instance.initialize(
        clientId:
            AppConfig.googleIosClientId.isNotEmpty
                ? AppConfig.googleIosClientId
                : null,
      );
    } catch (e) {
      log('Google Sign-In initialization error: $e', 'warn');
    }
  }

  Future<void> _loadAppleAvailability() async {
    try {
      final isAvailable = await SignInWithApple.isAvailable();
      if (mounted && !_isDisposed) {
        setState(() => _isAppleAvailable = isAvailable);
      }
    } catch (e) {
      log('Apple Sign-In availability error: $e', 'warn');
    }
  }

  Future<void> _loadLogo() async {
    try {
      final settings = await SettingsService.fetchPublicSettings();
      final logoValue = settings.valueOf('logo');

      if (mounted && !_isDisposed) {
        setState(() {
          _logoUrl =
              logoValue != null && logoValue.isNotEmpty
                  ? (logoValue.startsWith('http')
                      ? logoValue
                      : '${ApiEndpoints.mediaBaseUrl}$logoValue')
                  : null;
          _isLoadingLogo = false;
        });
      }
    } catch (e) {
      log('Error loading logo: $e', 'error');
      if (mounted && !_isDisposed) {
        setState(() {
          _isLoadingLogo = false;
        });
      }
    }
  }

  @override
  void dispose() {
    if (_isDisposed) return;
    _isDisposed = true;
    _emailController.dispose();
    _passwordController.dispose();
    _phoneController.dispose();
    _otpController.dispose();
    _phonePasswordController.dispose();
    _tabController.dispose();
    super.dispose();
  }

  Future<String?> _getFCMTokenSafely() async {
    try {
      if (!AppConfig.isProduction) {
        return null;
      }

      final firebaseMessaging = FirebaseMessaging.instance;

      if (Platform.isIOS) {
        String? apnsToken = await firebaseMessaging.getAPNSToken();

        if (apnsToken == null) {
          log('APNS token not available, waiting...', 'warning');
          await Future.delayed(const Duration(seconds: 3));
          apnsToken = await firebaseMessaging.getAPNSToken();

          if (apnsToken == null) {
            log('APNS token still not available after retry', 'error');
            return null;
          } else {
            log('APNS token obtained on retry', 'debug');
          }
        } else {
          log('APNS token available', 'debug');
        }
      }

      String? fcmToken = await firebaseMessaging.getToken();
      return fcmToken;
    } catch (e) {
      log('Error getting FCM token safely: $e', 'error');
      return null;
    }
  }

  Future<void> _loginHandler() async {
    if (_isDisposed || !mounted) return;

    String email = _emailController.text.trim();
    String password = _passwordController.text;

    if (email.isEmpty || password.isEmpty) {
      if (mounted && !_isDisposed) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPagePleaseFillAllFields);
      }
      return;
    }

    setState(() => _isLoading = true);
    try {
      final fcmToken = await _getFCMTokenSafely();
      log('Obtained FCM token before login: $fcmToken', 'debug');
      final result = await LoginService.login(
        email,
        password,
        fcmToken: fcmToken,
      );

      if (!mounted || _isDisposed) return;

      if (result['status'] == 'success') {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.loginPageLoginSuccess);
        await Future.delayed(const Duration(milliseconds: 500));
        if (!mounted || _isDisposed) return;
        try {
          await MessageUtils.initializeMessaging();
        } catch (e) {
        }
        if (mounted && !_isDisposed) {
          Navigator.pushNamedAndRemoveUntil(
            context,
            '/home_with_index',
            (route) => false,
            arguments: 0,
          );
        }
      } else {
        log(result['message'] ?? 'Unknown error', 'error');
        if (mounted && !_isDisposed) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted && !_isDisposed) {
              AppUtils.showErrorSnackBar(
                context,
                result['message'] ?? AppLocalizations.of(context)!.loginPageLoginFailedTryAgain,
              );
            }
          });
        }
      }
    } catch (error) {
      if (mounted && !_isDisposed) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted && !_isDisposed) {
            AppUtils.showErrorSnackBar(
              context,
              AppLocalizations.of(context)!.loginPageErrorOccurredTryAgain,
            );
          }
        });
        log('Login error: $error', 'error');
      }
    } finally {
      if (mounted && !_isDisposed) setState(() => _isLoading = false);
    }
  }

  Future<void> _completeSuccessfulLogin(String message) async {
    if (!mounted || _isDisposed) return;
    AppUtils.showSuccessSnackBar(context, message);
    await Future.delayed(const Duration(milliseconds: 500));
    if (!mounted || _isDisposed) return;
    try {
      await MessageUtils.initializeMessaging();
    } catch (_) {}
    if (!mounted || _isDisposed) return;
    Navigator.pushNamedAndRemoveUntil(
      context,
      '/home_with_index',
      (route) => false,
      arguments: 0,
    );
  }

  Future<void> _loginWithSocialToken({
    required String firebaseToken,
    required String provider,
    String? fullName,
  }) async {
    final fcmToken = await _getFCMTokenSafely();
    final result = await LoginService.loginWithSocial(
      firebaseToken: firebaseToken,
      provider: provider,
      fullName: fullName,
      fcmToken: fcmToken,
    );

    if (!mounted || _isDisposed) return;
    if (result['status'] == 'success') {
      await _completeSuccessfulLogin(
        result['message'] ?? AppLocalizations.of(context)!.loginPageLoginSuccess,
      );
      return;
    }

    AppUtils.showErrorSnackBar(
      context,
      result['message'] ?? AppLocalizations.of(context)!.loginPageLoginFailedTryAgain,
    );
  }

  Future<void> _loginWithGoogle() async {
    if (_isDisposed || !mounted || _isSocialLoading) return;

    setState(() => _isSocialLoading = true);
    try {
      final googleUser = await GoogleSignIn.instance.authenticate();
      final googleAuth = googleUser.authentication;
      final credential = GoogleAuthProvider.credential(
        idToken: googleAuth.idToken,
      );
      final userCredential = await _auth.signInWithCredential(credential);
      final idToken = await userCredential.user?.getIdToken();
      if (idToken == null || idToken.isEmpty) {
        throw Exception('Missing Firebase token');
      }

      await _loginWithSocialToken(
        firebaseToken: idToken,
        provider: 'google',
        fullName: userCredential.user?.displayName,
      );
    } on GoogleSignInException catch (e) {
      if (!mounted || _isDisposed) return;
      if (e.code != GoogleSignInExceptionCode.canceled) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.loginPageGoogleSignInFailed,
        );
      }
      log('Google login error: $e', 'error');
    } catch (e) {
      if (mounted && !_isDisposed) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.loginPageGoogleSignInFailed,
        );
      }
      log('Google login error: $e', 'error');
    } finally {
      if (mounted && !_isDisposed) setState(() => _isSocialLoading = false);
    }
  }

  String _sha256ofString(String input) {
    final bytes = utf8.encode(input);
    final digest = sha256.convert(bytes);
    return digest.toString();
  }

  String _generateNonce([int length = 32]) {
    const charset =
        '0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._';
    final random = Random.secure();
    return List.generate(
      length,
      (_) => charset[random.nextInt(charset.length)],
    ).join();
  }

  Future<void> _loginWithApple() async {
    if (_isDisposed || !mounted || _isSocialLoading) return;

    setState(() => _isSocialLoading = true);
    try {
      final rawNonce = _generateNonce();
      final appleCredential = await SignInWithApple.getAppleIDCredential(
        scopes: [
          AppleIDAuthorizationScopes.email,
          AppleIDAuthorizationScopes.fullName,
        ],
        nonce: _sha256ofString(rawNonce),
      );
      final identityToken = appleCredential.identityToken;
      if (identityToken == null || identityToken.isEmpty) {
        throw Exception('Missing Apple identity token');
      }
      if (appleCredential.authorizationCode.isEmpty) {
        throw Exception('Missing Apple authorization code');
      }
      final oauthCredential = OAuthProvider('apple.com').credential(
        idToken: identityToken,
        accessToken: appleCredential.authorizationCode,
        rawNonce: rawNonce,
      );
      final userCredential = await _auth.signInWithCredential(oauthCredential);
      final appleFullName = [
        appleCredential.givenName,
        appleCredential.familyName,
      ].where((part) => part != null && part.trim().isNotEmpty).join(' ');
      final idToken = await userCredential.user?.getIdToken();
      if (idToken == null || idToken.isEmpty) {
        throw Exception('Missing Firebase token');
      }

      await _loginWithSocialToken(
        firebaseToken: idToken,
        provider: 'apple',
        fullName:
            appleFullName.isNotEmpty
                ? appleFullName
                : userCredential.user?.displayName,
      );
    } on SignInWithAppleAuthorizationException catch (e) {
      if (!mounted || _isDisposed) return;
      if (e.code != AuthorizationErrorCode.canceled) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.loginPageAppleSignInFailed,
        );
      }
      log('Apple login error: $e', 'error');
    } catch (e) {
      if (mounted && !_isDisposed) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.loginPageAppleSignInFailed,
        );
      }
      log('Apple login error: $e', 'error');
    } finally {
      if (mounted && !_isDisposed) setState(() => _isSocialLoading = false);
    }
  }

  Future<void> _sendPhoneOtp() async {
    if (_isDisposed || !mounted || _isPhoneLoading) return;

    final phone = _phoneController.text.trim();
    if (!PhoneUtils.isValidInternationalPhoneNumber(phone)) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPageInvalidPhoneNumber);
      return;
    }

    final formattedPhone = PhoneUtils.formatInternationalPhoneNumber(phone);

    setState(() => _isPhoneLoading = true);

    try {
      final result = await PhoneLoginService.sendLoginOtp(formattedPhone);
      if (!mounted || _isDisposed) return;
      if (result['status'] == 'success') {
        setState(() {
          _sentPhone = formattedPhone;
          _verificationId = 'zalo';
          _otpSent = true;
          _isPhoneLoading = false;
        });
        AppUtils.showSuccessSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.loginPageOtpSentToPhone,
        );
      } else {
        setState(() => _isPhoneLoading = false);
        AppUtils.showErrorSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.loginPageCannotSendOtp,
        );
      }
    } on FirebaseAuthException catch (e) {
      logPhoneAuthFailure(
        source: 'login_page.catch',
        phone: formattedPhone,
        exception: e,
      );
      if (!mounted || _isDisposed) return;
      setState(() => _isPhoneLoading = false);
      AppUtils.showErrorSnackBar(
        context,
        e.message ?? AppLocalizations.of(context)!.loginPageErrorSendingOtp,
      );
    } catch (e) {
      logPhoneAuthUnexpectedError(
        source: 'login_page.catch',
        phone: formattedPhone,
        error: e,
      );
      if (!mounted || _isDisposed) return;
      setState(() => _isPhoneLoading = false);
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPageErrorSendingOtp);
    }
  }

  Future<void> _verifyPhoneOtp() async {
    if (_isDisposed || !mounted || _isPhoneLoading) return;

    final otp = _otpController.text.trim();
    if (_verificationId == null || !_otpSent) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPagePleaseSendOtpFirst);
      return;
    }
    if (!RegExp(r'^\d{6}$').hasMatch(otp)) {
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.loginPagePleaseEnter6DigitOtp);
      return;
    }

    await _loginWithPhoneOtp(otp);
  }

  Future<void> _loginWithPhoneOtp(String otp) async {
    if (_isDisposed || !mounted) return;

    setState(() => _isPhoneLoading = true);
    try {
      final fcmToken = await _getFCMTokenSafely();
      final result = await PhoneLoginService.loginWithPhone(
        phone: _sentPhone ??
            PhoneUtils.formatInternationalPhoneNumber(_phoneController.text.trim()),
        otp: otp,
        fcmToken: fcmToken,
      );

      if (!mounted || _isDisposed) return;
      if (result['status'] == 'success') {
        await _completeSuccessfulLogin(
          result['message'] ?? AppLocalizations.of(context)!.loginPageLoginSuccess,
        );
      } else {
        AppUtils.showErrorSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.loginPageLoginFailed,
        );
      }
    } catch (e) {
      if (mounted && !_isDisposed) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.loginPageOtpInvalidOrExpired,
        );
      }
      log('Phone login error: $e', 'error');
    } finally {
      if (mounted && !_isDisposed) setState(() => _isPhoneLoading = false);
    }
  }

  Future<void> _loginWithPhonePassword() async {
    if (_isDisposed || !mounted || _isPhoneLoading) return;

    final phone = _phoneController.text.trim();
    final password = _phonePasswordController.text;
    if (!PhoneUtils.isValidInternationalPhoneNumber(phone)) {
      AppUtils.showErrorSnackBar(
        context,
        AppLocalizations.of(context)!.loginPageInvalidPhoneNumber,
      );
      return;
    }
    if (password.isEmpty) {
      AppUtils.showErrorSnackBar(
        context,
        AppLocalizations.of(context)!.loginPagePasswordRequired,
      );
      return;
    }

    setState(() => _isPhoneLoading = true);
    try {
      final fcmToken = await _getFCMTokenSafely();
      final result = await PhoneLoginService.loginWithPhonePassword(
        phone: PhoneUtils.formatInternationalPhoneNumber(phone),
        password: password,
        fcmToken: fcmToken,
      );

      if (!mounted || _isDisposed) return;
      if (result['status'] == 'success') {
        await _completeSuccessfulLogin(
          result['message'] ?? AppLocalizations.of(context)!.loginPageLoginSuccess,
        );
      } else {
        AppUtils.showErrorSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.loginPageLoginFailed,
        );
      }
    } catch (e) {
      if (mounted && !_isDisposed) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.loginPageLoginFailed,
        );
      }
      log('Phone password login error: $e', 'error');
    } finally {
      if (mounted && !_isDisposed) setState(() => _isPhoneLoading = false);
    }
  }

  Widget _buildLoginTabs() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        borderRadius: BorderRadius.circular(26),
      ),
      child: TabBar(
        controller: _tabController,
        onTap: (_) {
          if (!mounted || _isDisposed || _isLoading || _isPhoneLoading) {
            return;
          }
          setState(() {});
        },
        indicator: BoxDecoration(
          color: const Color(0xFF4D785E),
          borderRadius: BorderRadius.circular(22),
        ),
        indicatorSize: TabBarIndicatorSize.tab,
        dividerColor: Colors.transparent,
        labelColor: Colors.white,
        unselectedLabelColor: Colors.grey.shade700,
        labelStyle: const TextStyle(fontWeight: FontWeight.w600),
        unselectedLabelStyle: const TextStyle(fontWeight: FontWeight.w600),
        tabs: [
          Tab(
            height: 44,
            iconMargin: const EdgeInsets.only(bottom: 0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.email_outlined, size: 18),
                const SizedBox(width: 8),
                Text(AppLocalizations.of(context)!.loginPageEmailTab),
              ],
            ),
          ),
          Tab(
            height: 44,
            iconMargin: const EdgeInsets.only(bottom: 0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.phone_android, size: 18),
                const SizedBox(width: 8),
                Text(AppLocalizations.of(context)!.loginPagePhoneTab),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmailLoginContent() {
    return Column(
      children: [
        CustomTextField(
          context,
          labelText: AppLocalizations.of(context)!.loginPageEmailTab,
          icon: Icons.email_outlined,
          controller: _emailController,
          validator: (value) {
            if (value == null) return null;
            final v = value.trim();
            if (v.isEmpty) return null;
            final emailRegex = RegExp(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$');
            if (!emailRegex.hasMatch(v)) {
              return AppLocalizations.of(context)!.loginPageInvalidEmailFormat;
            }
            return null;
          },
        ),
        const Divider(height: 1, color: Colors.grey),
        CustomTextField(
          context,
          labelText: AppLocalizations.of(context)!.loginPagePasswordLabel,
          icon: Icons.lock_outline,
          obscureText: _obscure,
          controller: _passwordController,
          suffixIcon: IconButton(
            icon: Icon(_obscure ? Icons.visibility : Icons.visibility_off),
            onPressed: () {
              if (!mounted || _isDisposed) return;
              setState(() => _obscure = !_obscure);
            },
          ),
        ),
        Divider(height: 1, color: Colors.grey.withValues(alpha: 0.4)),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed:
                () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const ForgotPasswordPage()),
                ),
            child: Text(
              AppLocalizations.of(context)!.loginPageForgotPassword,
              style: TextStyle(color: Colors.grey.shade700),
            ),
          ),
        ),
        const SizedBox(height: 6),
        SizedBox(
          width: double.infinity,
          height: 48,
          child: ElevatedButton(
            onPressed: _isLoading ? null : _loginHandler,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF4D785E),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
              elevation: 0,
            ),
            child:
                _isLoading
                    ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                      ),
                    )
                    : Text(AppLocalizations.of(context)!.loginPageLoginButton, style: const TextStyle(fontSize: 16)),
          ),
        ),
        const SizedBox(height: 12),
        _buildSocialLoginOptions(),
        const SizedBox(height: 12),
        _buildRegisterLink(),
      ],
    );
  }

  Widget _buildPhoneLoginContent() {
    final bool isPassword = _phoneMode == 'password';
    return Column(
      children: [
        Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: Colors.grey.shade200,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Row(
            children: [
              Expanded(
                child: _phoneModeTab(
                  'password',
                  AppLocalizations.of(context)!.loginPageLoginWithPassword,
                ),
              ),
              Expanded(
                child: _phoneModeTab(
                  'otp',
                  AppLocalizations.of(context)!.loginPageLoginWithOtp,
                ),
              ),
            ],
          ),
        ),
        CustomTextField(
          context,
          labelText: AppLocalizations.of(context)!.loginPagePhoneNumberLabel,
          icon: Icons.phone_outlined,
          controller: _phoneController,
          keyboardType: TextInputType.phone,
        ),
        if (isPassword) ...[
          const Divider(height: 1, color: Colors.grey),
          CustomTextField(
            context,
            labelText: AppLocalizations.of(context)!.loginPagePasswordLabel,
            icon: Icons.lock_outline,
            obscureText: _obscurePhonePassword,
            controller: _phonePasswordController,
            suffixIcon: IconButton(
              icon: Icon(
                _obscurePhonePassword ? Icons.visibility : Icons.visibility_off,
              ),
              onPressed: () {
                if (!mounted || _isDisposed) return;
                setState(() => _obscurePhonePassword = !_obscurePhonePassword);
              },
            ),
          ),
        ],
        if (!isPassword && _otpSent) ...[
          const Divider(height: 1, color: Colors.grey),
          CustomTextField(
            context,
            labelText: AppLocalizations.of(context)!.loginPageOtpLabel,
            icon: Icons.password_outlined,
            controller: _otpController,
            keyboardType: TextInputType.number,
          ),
        ],
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          height: 48,
          child: ElevatedButton(
            onPressed:
                _isPhoneLoading
                    ? null
                    : isPassword
                    ? _loginWithPhonePassword
                    : _otpSent
                    ? _verifyPhoneOtp
                    : _sendPhoneOtp,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF4D785E),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
              elevation: 0,
            ),
            child:
                _isPhoneLoading
                    ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                      ),
                    )
                    : Text(
                      isPassword || _otpSent
                          ? AppLocalizations.of(context)!.loginPageLoginButton
                          : AppLocalizations.of(context)!.loginPageSendOtpButton,
                      style: const TextStyle(fontSize: 16),
                    ),
          ),
        ),
        if (!isPassword && _otpSent)
          TextButton(
            onPressed: _isPhoneLoading ? null : _sendPhoneOtp,
            child: Text(AppLocalizations.of(context)!.loginPageResendOtp),
          ),
        const SizedBox(height: 12),
        _buildSocialLoginOptions(),
        const SizedBox(height: 12),
        _buildRegisterLink(),
      ],
    );
  }

  Widget _phoneModeTab(String mode, String label) {
    final bool selected = _phoneMode == mode;
    return GestureDetector(
      onTap: () {
        if (_isPhoneLoading) return;
        setState(() => _phoneMode = mode);
      },
      child: Container(
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFF4D785E) : Colors.transparent,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: selected ? Colors.white : Colors.grey.shade700,
            fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
          ),
        ),
      ),
    );
  }

  Widget _buildSocialLoginOptions() {
    final isBusy = _isSocialLoading || _isLoading || _isPhoneLoading;

    return Column(
      children: [
        Row(
          children: [
            Expanded(child: Divider(color: Colors.grey.withValues(alpha: 0.4))),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Text(
                AppLocalizations.of(context)!.loginPageOr,
                style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
              ),
            ),
            Expanded(child: Divider(color: Colors.grey.withValues(alpha: 0.4))),
          ],
        ),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          height: 46,
          child: OutlinedButton.icon(
            onPressed: isBusy ? null : _loginWithGoogle,
            icon:
                _isSocialLoading
                    ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                    : const Icon(Icons.g_mobiledata, size: 26),
            label: Text(AppLocalizations.of(context)!.loginPageContinueWithGoogle),
            style: OutlinedButton.styleFrom(
              foregroundColor: Colors.grey.shade800,
              side: BorderSide(color: Colors.grey.shade300),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
            ),
          ),
        ),
        if (_isAppleAvailable) ...[
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            height: 46,
            child: OutlinedButton.icon(
              onPressed: isBusy ? null : _loginWithApple,
              icon: const Icon(Icons.apple, size: 22),
              label: Text(AppLocalizations.of(context)!.loginPageContinueWithApple),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.grey.shade900,
                side: BorderSide(color: Colors.grey.shade300),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(24),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildRegisterLink() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text(AppLocalizations.of(context)!.loginPageNoAccountYet),
        GestureDetector(
          onTap: () {
            Navigator.of(
              context,
            ).push(MaterialPageRoute(builder: (_) => const RegisterPage()));
          },
          child: Text(
            AppLocalizations.of(context)!.loginPageRegister,
            style: TextStyle(
              color: Colors.green.shade700,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;

    return Scaffold(
      backgroundColor: Colors.white,
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        automaticallyImplyLeading: true,
        iconTheme: const IconThemeData(color: Colors.green),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
          children: [
            SizedBox(
              height: size.height * 0.36,
              child: ClipPath(
                clipper: _BottomWaveClipper(),
                child: Container(
                  color: const Color(0xFF8D9A94),
                  child: Center(
                    child:
                        _isLoadingLogo
                            ? Container(
                              width: 100,
                              height: 100,
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(12),
                              ),
                            )
                            : Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                if (_logoUrl != null && _logoUrl!.isNotEmpty)
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(12),
                                    child: Image.network(
                                      _logoUrl!,
                                      width: 100,
                                      height: 100,
                                      fit: BoxFit.cover,
                                      errorBuilder: (
                                        context,
                                        error,
                                        stackTrace,
                                      ) {
                                        return const Icon(
                                          Icons.local_florist,
                                          size: 56,
                                          color: Colors.white,
                                        );
                                      },
                                    ),
                                  )
                                else
                                  const Icon(
                                    Icons.local_florist,
                                    size: 56,
                                    color: Colors.white,
                                  ),
                                const SizedBox(height: 8),
                                Text(
                                  AppStrings.appName,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 18,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                  ),
                ),
              ),
            ),

            const SizedBox(height: 18),

            Center(
              child: Column(
                children: [
                  Text(
                    AppLocalizations.of(context)!.loginPageWelcomeBack,
                    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    AppLocalizations.of(context)!.loginPageSignInToContinue,
                    style: TextStyle(color: Colors.grey.shade600),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 18),

            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 12,
                    ),
                    child: Column(
                      children: [
                        _buildLoginTabs(),
                        const SizedBox(height: 16),
                        AnimatedSwitcher(
                          duration: const Duration(milliseconds: 180),
                          child:
                              _tabController.index == 0
                                  ? KeyedSubtree(
                                    key: const ValueKey('email-login'),
                                    child: _buildEmailLoginContent(),
                                  )
                                  : KeyedSubtree(
                                    key: const ValueKey('phone-login'),
                                    child: _buildPhoneLoginContent(),
                                  ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 18),
          ],
        ),
      ),
    );
  }
}

class _BottomWaveClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) {
    final path = Path();
    path.lineTo(0, size.height - 60);

    final firstControlPoint = Offset(size.width / 2, size.height + 50);
    final firstEndPoint = Offset(size.width, size.height - 60);

    path.quadraticBezierTo(
      firstControlPoint.dx,
      firstControlPoint.dy,
      firstEndPoint.dx,
      firstEndPoint.dy,
    );

    path.lineTo(size.width, 0);
    path.close();
    return path;
  }

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}
