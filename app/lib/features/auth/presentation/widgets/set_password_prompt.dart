import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class SetPasswordPromptHelper {
  static bool _shownThisSession = false;

  static Future<void> maybeShow(BuildContext context) async {
    if (_shownThisSession) return;
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('access_token') ?? '';
      if (token.isEmpty) return;
      final profile = await ProfileService.fetchMyProfile();
      if (profile == null || profile.hasPassword) return;
      _shownThisSession = true;
      if (!context.mounted) return;
      await showDialog(
        context: context,
        barrierDismissible: true,
        builder: (_) => const SetPasswordDialog(),
      );
    } catch (_) {
    }
  }
}

class SetPasswordDialog extends StatefulWidget {
  const SetPasswordDialog({super.key});

  @override
  State<SetPasswordDialog> createState() => _SetPasswordDialogState();
}

class _SetPasswordDialogState extends State<SetPasswordDialog> {
  final _newController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  bool _loading = false;
  String? _error;

  static const _green = Color(0xFF4D785E);

  @override
  void dispose() {
    _newController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final l = AppLocalizations.of(context)!;
    final newPw = _newController.text;
    final confirmPw = _confirmController.text;
    setState(() => _error = null);
    if (newPw.length < 6) {
      setState(() => _error = l.changePasswordPagePasswordMinLength);
      return;
    }
    if (newPw != confirmPw) {
      setState(() => _error = l.changePasswordPagePasswordMismatch);
      return;
    }
    setState(() => _loading = true);
    try {
      final result = await ProfileService.changePassword('', newPw, confirmPw);
      if (!mounted) return;
      if (result['success'] == 'true') {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? l.changePasswordPageChangeSuccess),
            backgroundColor: Colors.green,
          ),
        );
      } else {
        setState(() {
          _error = result['message'] ?? l.changePasswordPageChangeFailed;
          _loading = false;
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = l.changePasswordPageConnectionError;
        _loading = false;
      });
    }
  }

  Widget _field({
    required TextEditingController controller,
    required String label,
    required bool obscure,
    required VoidCallback onToggle,
  }) {
    return TextField(
      controller: controller,
      obscureText: obscure,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        suffixIcon: IconButton(
          icon: Icon(obscure ? Icons.visibility_off : Icons.visibility, size: 20),
          onPressed: onToggle,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      title: Row(
        children: [
          const Icon(Icons.lock_outline, color: _green),
          const SizedBox(width: 8),
          Expanded(child: Text(l.setPasswordPromptTitle, style: const TextStyle(fontSize: 18))),
        ],
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(l.setPasswordPromptDesc, style: TextStyle(color: Colors.grey[700], fontSize: 14)),
            const SizedBox(height: 16),
            _field(
              controller: _newController,
              label: l.changePasswordPageNewPasswordLabel,
              obscure: _obscureNew,
              onToggle: () => setState(() => _obscureNew = !_obscureNew),
            ),
            const SizedBox(height: 12),
            _field(
              controller: _confirmController,
              label: l.changePasswordPageConfirmPasswordLabel,
              obscure: _obscureConfirm,
              onToggle: () => setState(() => _obscureConfirm = !_obscureConfirm),
            ),
            if (_error != null) ...[
              const SizedBox(height: 10),
              Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 13)),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _loading ? null : () => Navigator.of(context).pop(),
          child: Text(l.setPasswordPromptLater, style: TextStyle(color: Colors.grey[700])),
        ),
        ElevatedButton(
          onPressed: _loading ? null : _submit,
          style: ElevatedButton.styleFrom(
            backgroundColor: _green,
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          child: _loading
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : Text(l.setPasswordPromptSubmit),
        ),
      ],
    );
  }
}
