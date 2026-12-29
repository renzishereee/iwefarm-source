import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/auth/presentation/pages/login_page.dart';
import 'package:iwefarm/shared/widgets/custom_text_field.dart';
import 'package:iwefarm/features/auth/services/register_service.dart';
import 'package:iwefarm/features/auth/presentation/pages/otp_verify_page.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({Key? key}) : super(key: key);

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _formKey = GlobalKey<FormState>();
  bool _isLoading = false;
  final TextEditingController _fullNameController = TextEditingController();
  final TextEditingController _emailController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  final TextEditingController _confirmPasswordController =
      TextEditingController();
  final TextEditingController _inviteCodeController = TextEditingController();

  @override
  void dispose() {
    _fullNameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    _inviteCodeController.dispose();
    super.dispose();
  }

  void _register() async {
    if (_isLoading) return;
    setState(() {
      _isLoading = true;
    });
    if (!_formKey.currentState!.validate()) {
      if (mounted)
        setState(() {
          _isLoading = false;
        });
      return;
    }
    final fullName = _fullNameController.text.trim();
    final email = _emailController.text.trim();
    final password = _passwordController.text;
    final confirmPassword = _confirmPasswordController.text;
    final referralCode = _inviteCodeController.text.trim().toUpperCase();

    if (password != confirmPassword) {
      if (mounted)
        setState(() {
          _isLoading = false;
        });
      AppUtils.showInfoSnackBar(context, AppLocalizations.of(context)!.registerPagePasswordMismatch);
      return;
    }

    try {
      final result = await RegisterService.register(
        fullName,
        email,
        password,
        confirmPassword,
        referralCode: referralCode.isNotEmpty ? referralCode : null,
      );
      final status = result['status'] ?? 'error';
      final message = result['message'] ?? '';
      if (!mounted) return;
      if (status == 'success') {
        Future.delayed(Duration(milliseconds: 300), () {});
        AppUtils.showSuccessSnackBar(context, message);
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('email', email);
        if (!mounted) return;
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(builder: (context) => OtpVerificationScreen()),
        );
      } else {
        AppUtils.showErrorSnackBar(context, message);
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.registerPageRegisterError(e))));
    } finally {
      if (mounted)
        setState(() {
          _isLoading = false;
        });
    }
  }

  @override
  Widget build(BuildContext context) {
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
          AppLocalizations.of(context)!.registerPageTitle,
          style: TextStyle(color: Colors.black87, fontWeight: FontWeight.w700),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
        children: [
          const SizedBox(height: 8),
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
                    labelText: AppLocalizations.of(context)!.registerPageFullNameLabel,
                    controller: _fullNameController,
                    showDivider: true,
                  ),
                  CustomTextField(
                    context,
                    icon: Icons.email_outlined,
                    labelText: AppLocalizations.of(context)!.registerPageEmailLabel,
                    controller: _emailController,
                    keyboardType: TextInputType.emailAddress,
                    showDivider: true,
                    requiredField: true,
                    validator: (value) {
                      if (value == null) return null;
                      final v = value.trim();
                      if (v.isEmpty) return null;
                      final emailRegex = RegExp(
                        r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$',
                      );
                      if (!emailRegex.hasMatch(v)) {
                        return AppLocalizations.of(context)!.registerPageEmailInvalid;
                      }
                      return null;
                    },
                  ),
                  CustomTextField(
                    context,
                    icon: Icons.lock_outline,
                    labelText: AppLocalizations.of(context)!.registerPagePasswordLabel,
                    controller: _passwordController,
                    obscureText: true,
                    showDivider: true,
                    validator: (value) {
                      if (value == null) return null;
                      final v = value.trim();
                      if (v.isEmpty) return null;
                      if (v.length < 6) {
                        return AppLocalizations.of(context)!.registerPagePasswordTooShort;
                      }
                      return null;
                    },
                  ),
                  CustomTextField(
                    context,
                    icon: Icons.lock_outline,
                    labelText: AppLocalizations.of(context)!.registerPageConfirmPasswordLabel,
                    controller: _confirmPasswordController,
                    obscureText: true,
                    showDivider: false,
                  ),

                  const SizedBox(height: 24),

                  Text(
                    AppLocalizations.of(context)!.registerPageInviteCodeLabel,
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.grey.shade600,
                      fontWeight: FontWeight.w500,
                    ),
                  ),

                  CustomTextField(
                    context,
                    icon: Icons.card_giftcard_outlined,
                    labelText: AppLocalizations.of(context)!.registerPageInviteCodeLabel,
                    controller: _inviteCodeController,
                    showDivider: true,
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
                        onPressed: _isLoading ? null : _register,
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
                                  AppLocalizations.of(context)!.registerPageRegisterButton,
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

          Row(
            children: [
              Expanded(child: Divider(color: Colors.grey.shade400)),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text(
                  AppLocalizations.of(context)!.registerPageOr,
                  style: TextStyle(color: Colors.grey.shade600),
                ),
              ),
              Expanded(child: Divider(color: Colors.grey.shade400)),
            ],
          ),

          const SizedBox(height: 18),

          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: OutlinedButton.icon(
              onPressed: () {
                Navigator.of(context).pushNamed('/phone_register');
              },
              icon: const Icon(Icons.phone_android),
              label: Text(AppLocalizations.of(context)!.registerPagePhoneRegisterButton),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(double.infinity, 50),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                side: BorderSide(color: AppColors.buttonColor, width: 1.5),
                foregroundColor: AppColors.buttonColor,
              ),
            ),
          ),

          const SizedBox(height: 28),

          const SizedBox(height: 18),

          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                AppLocalizations.of(context)!.registerPageAlreadyHaveAccount,
                style: const TextStyle(color: Colors.black54),
              ),
              GestureDetector(
                onTap:
                    () => Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const LoginPage()),
                    ),
                child: Text(
                  AppLocalizations.of(context)!.registerPageLoginLink,
                  style: TextStyle(
                    color: const Color(0xFF4D785E),
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }

}
