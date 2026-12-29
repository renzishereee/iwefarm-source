import 'package:flutter/material.dart';
import 'package:iwefarm/features/settings/services/biometric_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

class BiometricLockGate extends StatefulWidget {
  const BiometricLockGate({super.key, required this.child});

  final Widget child;

  @override
  State<BiometricLockGate> createState() => _BiometricLockGateState();
}

class _BiometricLockGateState extends State<BiometricLockGate> {
  bool _checking = true;
  bool _locked = false;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    final prefs = await SharedPreferences.getInstance();
    final loggedIn = (prefs.getString('access_token') ?? '').isNotEmpty;
    final enabled = await BiometricService.isEnabled();
    if (!loggedIn || !enabled) {
      if (mounted) {
        setState(() {
          _checking = false;
          _locked = false;
        });
      }
      return;
    }
    if (mounted) {
      setState(() {
        _checking = false;
        _locked = true;
      });
    }
    await _unlock();
  }

  Future<void> _unlock() async {
    final reason = mounted
        ? AppLocalizations.of(context)?.securityBiometricUnlock ?? 'Xác thực để tiếp tục'
        : 'Xác thực để tiếp tục';
    final ok = await BiometricService.authenticate(reason: reason);
    if (!mounted) return;
    if (ok) setState(() => _locked = false);
  }

  @override
  Widget build(BuildContext context) {
    if (_checking) {
      return const Scaffold(
        backgroundColor: Color(0xFF0B2540),
        body: Center(child: CircularProgressIndicator(color: Colors.white)),
      );
    }
    if (!_locked) return widget.child;

    final l = AppLocalizations.of(context);
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.fingerprint, size: 72, color: Color(0xFF4CAF50)),
              const SizedBox(height: 16),
              Text(
                l?.securityBiometricUnlock ?? 'Xác thực để tiếp tục',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white, fontSize: 15),
              ),
              const SizedBox(height: 20),
              ElevatedButton.icon(
                onPressed: _unlock,
                icon: const Icon(Icons.lock_open, size: 18),
                label: Text(l?.securityBiometricTitle ?? 'Sinh trắc học'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4CAF50),
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, 44),
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
