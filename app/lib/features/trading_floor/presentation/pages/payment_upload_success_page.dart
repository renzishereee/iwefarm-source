import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_shell_page.dart';

class PaymentUploadSuccessPage extends StatelessWidget {
  const PaymentUploadSuccessPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(title: AppLocalizations.of(context)!.paymentUploadSuccessPageTitle, showBackButton: false),
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.check_circle, size: 72, color: Color(0xFF4CAF50)),
                const SizedBox(height: 16),
                Text(AppLocalizations.of(context)!.paymentUploadSuccessPageUploadedMessage, style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w600), textAlign: TextAlign.center),
                const SizedBox(height: 8),
                Text(AppLocalizations.of(context)!.paymentUploadSuccessPageWaitSellerMessage, style: const TextStyle(color: Colors.grey, fontSize: 14), textAlign: TextAlign.center),
                const SizedBox(height: 24),
                SizedBox(
                  width: 200,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF4CAF50), foregroundColor: Colors.black),
                    onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (context) => const TradingShellPage())),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      child: Text(AppLocalizations.of(context)!.paymentUploadSuccessPageBackButton, style: const TextStyle(fontWeight: FontWeight.w600)),
                    ),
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
