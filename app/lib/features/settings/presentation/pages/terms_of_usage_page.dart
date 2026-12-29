import 'package:flutter/material.dart';
import 'package:flutter_html/flutter_html.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';

class TermsOfUsagePage extends StatefulWidget {
  const TermsOfUsagePage({super.key});

  @override
  State<TermsOfUsagePage> createState() => _TermsOfUsagePageState();
}

class _TermsOfUsagePageState extends State<TermsOfUsagePage> {
  String? _htmlContent;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadTerms();
  }

  Future<void> _loadTerms() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final resp = await SettingsService.fetchPublicSettings();
      final value = resp.valueOf('terms_of_use') ?? resp.valueOf('terms_of_usage') ?? resp.valueOf('terms_of_service');
      setState(() {
        _htmlContent = value ??
            '<p>${AppLocalizations.of(context)!.termsOfUsagePageNoContent}</p>';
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
      appBar: CommonAppBar(title: AppLocalizations.of(context)!.profilePageTermsOfUse),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(AppLocalizations.of(context)!.pinPageErrorPrefix(_error!)))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Html(
                    data: _htmlContent ??
                        '<p>${AppLocalizations.of(context)!.termsOfUsagePageNoContent}</p>',
                  ),
                ),
    );
  }
}
