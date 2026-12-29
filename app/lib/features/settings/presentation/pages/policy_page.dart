import 'package:flutter/material.dart';
import 'package:flutter_html/flutter_html.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';

class PrivacyPolicyPage extends StatefulWidget {
  const PrivacyPolicyPage({super.key});

  @override
  State<PrivacyPolicyPage> createState() => _PrivacyPolicyPageState();
}

class _PrivacyPolicyPageState extends State<PrivacyPolicyPage> {
  String? _htmlContent;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadPolicy();
  }

  Future<void> _loadPolicy() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final resp = await SettingsService.fetchPublicSettings();
      final value = resp.valueOf('privacy_policy') ?? resp.valueOf('privacyPolicy');
      setState(() {
        _htmlContent = value ??
            '<p>${AppLocalizations.of(context)!.policyPageNoContent}</p>';
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
      });
    } finally {
      setState(() {
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: CommonAppBar(
          title: AppLocalizations.of(context)!.profilePagePrivacyPolicy),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Text(
                      AppLocalizations.of(context)!.pinPageErrorPrefix(_error!)))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Html(
                    data: _htmlContent ??
                        '<p>${AppLocalizations.of(context)!.policyPageNoContent}</p>',
                  ),
                ),
    );
  }
}
