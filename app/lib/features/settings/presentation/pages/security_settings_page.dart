import 'package:flutter/material.dart';
import 'package:iwefarm/features/pin/presentation/pages/pin_page.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/features/settings/services/biometric_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:local_auth/local_auth.dart';

class SecuritySettingsPage extends StatefulWidget {
  const SecuritySettingsPage({super.key});

  @override
  State<SecuritySettingsPage> createState() => _SecuritySettingsPageState();
}

class _SecuritySettingsPageState extends State<SecuritySettingsPage> {
  bool _loading = true;
  bool _bioAvailable = false;
  bool _bioEnabled = false;
  String _bioLabel = '';
  PinStatusData? _pin;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final available = await BiometricService.isAvailable();
    final enabled = await BiometricService.isEnabled();
    final types = await BiometricService.availableTypes();
    PinStatusData? pin;
    try {
      pin = (await PinService.getPinStatus()).data;
    } catch (_) {
      pin = null;
    }
    if (!mounted) return;
    setState(() {
      _bioAvailable = available;
      _bioEnabled = enabled && available;
      _bioLabel = types.contains(BiometricType.face)
          ? 'Face ID'
          : types.contains(BiometricType.fingerprint)
              ? 'Vân tay'
              : '';
      _pin = pin;
      _loading = false;
    });
  }

  Future<void> _toggleBiometric(bool value) async {
    setState(() => _busy = true);
    final l = AppLocalizations.of(context)!;
    if (value) {
      final ok = await BiometricService.enableWithCheck(reason: l.securityBiometricReason);
      if (!mounted) return;
      setState(() {
        _bioEnabled = ok;
        _busy = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(ok ? l.securityBiometricEnabled : l.securityBiometricFailed),
        backgroundColor: ok ? const Color(0xFF4CAF50) : const Color(0xFFE53935),
      ));
    } else {
      await BiometricService.setEnabled(false);
      if (!mounted) return;
      setState(() {
        _bioEnabled = false;
        _busy = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l.securityBiometricDisabled)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(title: l.securitySettingsTitle, showBackButton: true, showCart: false),
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: Colors.white))
            : ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  _card(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.fingerprint, color: Color(0xFF4CAF50)),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _bioLabel.isEmpty ? l.securityBiometricTitle : '${l.securityBiometricTitle} ($_bioLabel)',
                                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15),
                              ),
                            ),
                            Switch(
                              value: _bioEnabled,
                              onChanged: (!_bioAvailable || _busy) ? null : _toggleBiometric,
                              activeThumbColor: const Color(0xFF4CAF50),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _bioAvailable ? l.securityBiometricDesc : l.securityBiometricUnavailable,
                          style: const TextStyle(color: Colors.white60, fontSize: 12.5),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  _card(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.password, color: Color(0xFF4CAF50)),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(l.securityPinTitle,
                                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15)),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                              decoration: BoxDecoration(
                                color: (_pin?.hasPin == true ? const Color(0xFF4CAF50) : Colors.white24)
                                    .withValues(alpha: 0.2),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Text(
                                _pin?.hasPin == true
                                    ? (_pin?.pinEnabled == true ? l.securityPinOn : l.securityPinOff)
                                    : l.securityPinNotSet,
                                style: TextStyle(
                                  color: _pin?.hasPin == true ? const Color(0xFF4CAF50) : Colors.white60,
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(l.securityPinDesc, style: const TextStyle(color: Colors.white60, fontSize: 12.5)),
                        const SizedBox(height: 10),
                        Row(
                          children: [
                            Expanded(
                              child: OutlinedButton.icon(
                                onPressed: () async {
                                  await Navigator.of(context).push(
                                    MaterialPageRoute(builder: (_) => const PinSetupPage()),
                                  );
                                  if (mounted) _load();
                                },
                                icon: const Icon(Icons.settings, size: 18, color: Color(0xFF4CAF50)),
                                label: Text(l.securityPinManage,
                                    style: const TextStyle(color: Color(0xFF4CAF50), fontSize: 13)),
                                style: OutlinedButton.styleFrom(
                                  side: const BorderSide(color: Color(0xFF4CAF50)),
                                  minimumSize: const Size(0, 42),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  _card(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.sms_outlined, color: Color(0xFFFFB300)),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(l.securityResetPinTitle,
                                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15)),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(l.securityResetPinDesc, style: const TextStyle(color: Colors.white60, fontSize: 12.5)),
                        const SizedBox(height: 10),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: _busy ? null : _startResetByOtp,
                            icon: const Icon(Icons.lock_reset, size: 18),
                            label: Text(l.securityResetPinButton),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFFFFB300),
                              foregroundColor: Colors.black87,
                              minimumSize: const Size(double.infinity, 44),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _card({required Widget child}) => Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white12),
        ),
        child: child,
      );

  Future<void> _startResetByOtp() async {
    final l = AppLocalizations.of(context)!;
    setState(() => _busy = true);

    if (_bioEnabled) {
      final ok = await BiometricService.authenticate(reason: l.securityResetPinBiometricReason);
      if (!ok) {
        if (mounted) setState(() => _busy = false);
        return;
      }
    }

    final sent = await PinService.requestResetPinOtp();
    if (!mounted) return;
    setState(() => _busy = false);
    if (sent == null || sent['success'] != true) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text((sent?['error'] ?? sent?['message'] ?? l.securityResetPinSendFailed).toString()),
        backgroundColor: const Color(0xFFE53935),
      ));
      return;
    }

    final devOtp = sent['dev_otp']?.toString();
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text((sent['message'] ?? '').toString()),
      backgroundColor: const Color(0xFF4CAF50),
    ));

    final result = await showDialog<bool>(
      context: context,
      builder: (_) => _ResetPinByOtpDialog(prefilledOtp: devOtp),
    );
    if (result == true && mounted) _load();
  }
}

class _ResetPinByOtpDialog extends StatefulWidget {
  const _ResetPinByOtpDialog({this.prefilledOtp});
  final String? prefilledOtp;

  @override
  State<_ResetPinByOtpDialog> createState() => _ResetPinByOtpDialogState();
}

class _ResetPinByOtpDialogState extends State<_ResetPinByOtpDialog> {
  late final TextEditingController _otp = TextEditingController(text: widget.prefilledOtp ?? '');
  final _pin = TextEditingController();
  final _confirm = TextEditingController();
  bool _sending = false;
  String? _error;

  @override
  void dispose() {
    _otp.dispose();
    _pin.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final l = AppLocalizations.of(context)!;
    if (_otp.text.trim().isEmpty) {
      setState(() => _error = l.securityResetPinNeedOtp);
      return;
    }
    if (_pin.text.length != 4 || _pin.text != _confirm.text) {
      setState(() => _error = l.securityResetPinMismatch);
      return;
    }
    setState(() {
      _sending = true;
      _error = null;
    });
    final res = await PinService.resetPinByOtp(
      code: _otp.text.trim(),
      pin: _pin.text,
      confirmPin: _confirm.text,
    );
    if (!mounted) return;
    setState(() => _sending = false);
    if (res != null && res['success'] == true) {
      Navigator.of(context).pop(true);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text((res['message'] ?? l.securityResetPinSuccess).toString()),
        backgroundColor: const Color(0xFF4CAF50),
      ));
    } else {
      setState(() => _error = (res?['error'] ?? res?['message'] ?? l.securityResetPinFailed).toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    InputDecoration deco(String label) => InputDecoration(
          labelText: label,
          labelStyle: const TextStyle(color: Colors.white70, fontSize: 13),
          filled: true,
          fillColor: Colors.white10,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(8), borderSide: BorderSide.none),
        );

    return AlertDialog(
      backgroundColor: const Color(0xFF0F2B3E),
      title: Text(l.securityResetPinTitle, style: const TextStyle(color: Colors.white, fontSize: 16)),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          TextField(
            controller: _otp,
            keyboardType: TextInputType.number,
            style: const TextStyle(color: Colors.white),
            decoration: deco(l.securityResetPinOtpLabel),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _pin,
            keyboardType: TextInputType.number,
            obscureText: true,
            maxLength: 4,
            style: const TextStyle(color: Colors.white),
            decoration: deco(l.securityResetPinNewLabel),
          ),
          TextField(
            controller: _confirm,
            keyboardType: TextInputType.number,
            obscureText: true,
            maxLength: 4,
            style: const TextStyle(color: Colors.white),
            decoration: deco(l.securityResetPinConfirmLabel),
          ),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text(_error!, style: const TextStyle(color: Color(0xFFEF9A9A), fontSize: 12)),
            ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _sending ? null : () => Navigator.of(context).pop(false),
          child: Text(l.commonCancel, style: const TextStyle(color: Colors.white70)),
        ),
        ElevatedButton(
          onPressed: _sending ? null : _submit,
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF4CAF50),
            foregroundColor: Colors.white,
            minimumSize: const Size(0, 40),
          ),
          child: _sending
              ? const SizedBox(height: 16, width: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : Text(l.securityResetPinButton),
        ),
      ],
    );
  }
}
