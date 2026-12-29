import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:iwefarm/core/constants/app_colors.dart';
import 'package:iwefarm/core/services/force_update_service.dart';
import 'package:iwefarm/core/services/maintenance_service.dart';
import 'package:iwefarm/core/utils/logger.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ForceUpdateGate extends StatefulWidget {
  final Widget child;

  const ForceUpdateGate({super.key, required this.child});

  @override
  State<ForceUpdateGate> createState() => _ForceUpdateGateState();
}

class _ForceUpdateGateState extends State<ForceUpdateGate> with WidgetsBindingObserver {
  late Future<(MaintenanceResult, ForceUpdateResult?)> _checkFuture;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _check();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _check();
    }
  }

  void _check() {
    setState(() {
      _checkFuture = _evaluate();
    });
  }

  Future<(MaintenanceResult, ForceUpdateResult?)> _evaluate() async {
    final maintenance = await MaintenanceService.check();
    if (maintenance.active) return (maintenance, null);
    final update = await ForceUpdateService.check();
    return (maintenance, update);
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<(MaintenanceResult, ForceUpdateResult?)>(
      future: _checkFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const _ForceUpdateLoading();
        }

        if (snapshot.hasError) {
          log('App gate check failed: ${snapshot.error}', 'error');
          return widget.child;
        }

        final data = snapshot.data;
        if (data == null) return widget.child;

        final (maintenance, update) = data;
        if (maintenance.active) {
          return MaintenanceScreen(result: maintenance);
        }
        if (update != null && update.required) {
          return ForceUpdateScreen(result: update);
        }
        return widget.child;
      },
    );
  }
}

class ForceUpdateScreen extends StatelessWidget {
  final ForceUpdateResult result;

  const ForceUpdateScreen({super.key, required this.result});

  Future<void> _openStore() async {
    final storeUrl = result.storeUrl;
    if (storeUrl == null) return;

    final uri = Uri.tryParse(storeUrl);
    if (uri == null) return;

    if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      log('Cannot open update URL: $storeUrl', 'error');
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: Colors.white,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  width: 88,
                  height: 88,
                  decoration: BoxDecoration(
                    color: AppColors.lightPrimary.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.system_update_alt_rounded,
                    color: AppColors.lightPrimary,
                    size: 44,
                  ),
                ),
                const SizedBox(height: 28),
                Text(
                  result.title,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF1F2937),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  result.message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 16,
                    height: 1.45,
                    color: Color(0xFF4B5563),
                  ),
                ),
                const SizedBox(height: 24),
                Text(
                  AppLocalizations.of(context)!.forceUpdateGateCurrentVersion(
                    result.currentVersion,
                    result.currentBuild,
                  ),
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 13,
                    color: Color(0xFF6B7280),
                  ),
                ),
                const SizedBox(height: 32),
                ElevatedButton(
                  onPressed: result.storeUrl == null ? null : _openStore,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.lightPrimary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  child: Text(
                    AppLocalizations.of(context)!.forceUpdateGateUpdateNow,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class MaintenanceScreen extends StatelessWidget {
  final MaintenanceResult result;

  const MaintenanceScreen({super.key, required this.result});

  Future<void> _openWeb() async {
    final webUrl = result.webUrl;
    if (webUrl == null) return;
    final uri = Uri.tryParse(webUrl);
    if (uri == null) return;
    if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      log('Cannot open web URL: $webUrl', 'error');
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: Colors.white,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  width: 88,
                  height: 88,
                  decoration: BoxDecoration(
                    color: AppColors.lightPrimary.withValues(alpha: 0.1),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.construction_rounded,
                    color: AppColors.lightPrimary,
                    size: 44,
                  ),
                ),
                const SizedBox(height: 28),
                Text(
                  result.title,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF1F2937),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  result.message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 16,
                    height: 1.45,
                    color: Color(0xFF4B5563),
                  ),
                ),
                if (result.webUrl != null) ...[
                  const SizedBox(height: 32),
                  ElevatedButton(
                    onPressed: _openWeb,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.lightPrimary,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: Text(
                      AppLocalizations.of(context)!.forceUpdateGateOpenWebVersion,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ForceUpdateLoading extends StatelessWidget {
  const _ForceUpdateLoading();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: Colors.white,
      body: Center(child: CircularProgressIndicator()),
    );
  }
}
