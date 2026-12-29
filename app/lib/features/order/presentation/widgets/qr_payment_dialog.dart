import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

import '../../../../core/config/app_config.dart';
import '../../../../core/constants/api.dart';


Future<void> showQrPaymentDialog(
  BuildContext context,
  Map<String, dynamic> paymentData, {
  String? title,
  String? note,
  VoidCallback? onTransferred,
}) {
  return showDialog(
    context: context,
    barrierDismissible: false,
    builder:
        (_) => _QrPaymentDialog(
          paymentData: paymentData,
          title: title ??
              AppLocalizations.of(context)!.ordersScreenBankTransferTitle,
          note: note,
          onTransferred: onTransferred,
        ),
  );
}

class _QrPaymentDialog extends StatelessWidget {
  final Map<String, dynamic> paymentData;
  final String title;
  final String? note;
  final VoidCallback? onTransferred;

  const _QrPaymentDialog({
    required this.paymentData,
    required this.title,
    this.note,
    this.onTransferred,
  });

  String _text(String key) => _fixMojibake('${paymentData[key] ?? ''}');

  String _fixMojibake(String value) {
    if (!RegExp(r'[ÃÂÆáºá»]').hasMatch(value)) return value;

    try {
      final bytes = <int>[];
      for (final rune in value.runes) {
        final byte = _windows1252Byte(rune);
        if (byte == null) return value;
        bytes.add(byte);
      }

      final decoded = utf8.decode(bytes);
      return RegExp(r'[ÃÂÆáºá»]').hasMatch(decoded) ? value : decoded;
    } catch (_) {
      return value;
    }
  }

  int? _windows1252Byte(int rune) {
    if (rune <= 0xFF) return rune;

    const reverseMap = <int, int>{
      0x20AC: 0x80,
      0x201A: 0x82,
      0x0192: 0x83,
      0x201E: 0x84,
      0x2026: 0x85,
      0x2020: 0x86,
      0x2021: 0x87,
      0x02C6: 0x88,
      0x2030: 0x89,
      0x0160: 0x8A,
      0x2039: 0x8B,
      0x0152: 0x8C,
      0x017D: 0x8E,
      0x2018: 0x91,
      0x2019: 0x92,
      0x201C: 0x93,
      0x201D: 0x94,
      0x2022: 0x95,
      0x2013: 0x96,
      0x2014: 0x97,
      0x02DC: 0x98,
      0x2122: 0x99,
      0x0161: 0x9A,
      0x203A: 0x9B,
      0x0153: 0x9C,
      0x017E: 0x9E,
      0x0178: 0x9F,
    };

    return reverseMap[rune];
  }

  String get _amountText {
    final value = paymentData['amount'];
    final amount = value is num ? value : num.tryParse('$value') ?? 0;
    return '${NumberFormat('#,###', 'vi_VN').format(amount)} VND';
  }

  Future<void> _copy(BuildContext context, String label, String value) async {
    await Clipboard.setData(ClipboardData(text: value));
    if (!context.mounted) return;

    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.qrPaymentDialogCopied(label))));
  }

  @override
  Widget build(BuildContext context) {
    final sepayUrl = paymentData['sepayCheckoutUrl']?.toString() ?? '';

    if (sepayUrl.isNotEmpty) {
      final orderId = paymentData['order_id']?.toString() ?? '';

      return Dialog(
        insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(title, style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 12),
                Text(
                  AppLocalizations.of(context)!.qrPaymentDialogRedirectNotice,
                  style: const TextStyle(fontSize: 14, color: Colors.grey),
                ),
                const SizedBox(height: 24),
                ElevatedButton.icon(
                  onPressed: () async {
                    final baseUri = Uri.parse(sepayUrl);
                    final uri = baseUri.replace(
                      queryParameters: {
                        ...baseUri.queryParameters,
                        'source': 'app',
                      },
                    );
                    if (uri.scheme != 'https' && uri.scheme != 'http') return;
                    final opened = await launchUrl(
                      uri,
                      mode: LaunchMode.externalApplication,
                    );
                    if (!opened && context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(AppLocalizations.of(context)!.qrPaymentDialogCannotOpenLink),
                        ),
                      );
                    }
                  },
                  icon: const Icon(Icons.payment, size: 18),
                  label: Text(AppLocalizations.of(context)!.qrPaymentDialogPayOnline),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue.shade700,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                ),
                if (orderId.isNotEmpty && !AppConfig.isProduction) ...[
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    onPressed: () async {
                      final prefs = await SharedPreferences.getInstance();
                      final token = prefs.getString('access_token');
                      if (token == null) return;
                      final res = await http.post(
                        Uri.parse('${ApiEndpoints.baseUrl}/payments/sepay/simulate'),
                        headers: {
                          'Content-Type': 'application/json',
                          'Authorization': 'Bearer $token',
                        },
                        body: jsonEncode({'orderId': orderId}),
                      );
                      if (!context.mounted) return;
                      final result = jsonDecode(res.body);
                      if (res.statusCode == 200 && result['success'] == true) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text(AppLocalizations.of(context)!.qrPaymentDialogTestPaymentSuccess)),
                        );
                        Navigator.of(context).pop(true);
                      } else {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('❌ ${result['message'] ?? AppLocalizations.of(context)!.qrPaymentDialogError}')),
                        );
                      }
                    },
                    icon: const Icon(Icons.bug_report, size: 16),
                    label: Text(AppLocalizations.of(context)!.qrPaymentDialogTestPayment),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.orange.shade700,
                      side: BorderSide(color: Colors.orange.shade300),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  child: Text(AppLocalizations.of(context)!.qrPaymentDialogClose),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final bankCode = _text('bank_code');
    final bankAccount = _text('bank_account');
    final bankAccountName = _text('bank_account_name');
    final description = _text('description');
    final qrUrl = _text('vietqrLink');

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 420,
          maxHeight: MediaQuery.sizeOf(context).height * 0.86,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 20, 24, 8),
              child: Text(title, style: Theme.of(context).textTheme.titleLarge),
            ),
            Flexible(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 12, 24, 0),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (qrUrl.isNotEmpty) ...[
                      Center(
                        child: Image.network(
                          qrUrl,
                          height: 190,
                          width: 190,
                          fit: BoxFit.contain,
                          errorBuilder:
                              (_, __, ___) => Container(
                                height: 190,
                                width: 190,
                                decoration: BoxDecoration(
                                  color: Colors.grey.shade100,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: Colors.grey.shade300,
                                  ),
                                ),
                                child: const Icon(Icons.qr_code_2, size: 72),
                              ),
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],
                    _PaymentInfoRow(label: AppLocalizations.of(context)!.qrPaymentDialogBank, value: bankCode),
                    _PaymentInfoRow(
                      label: AppLocalizations.of(context)!.qrPaymentDialogAccountNumber,
                      value: bankAccount,
                      onCopy: () => _copy(context, AppLocalizations.of(context)!.qrPaymentDialogAccountNumberLabel, bankAccount),
                    ),
                    _PaymentInfoRow(
                      label: AppLocalizations.of(context)!.qrPaymentDialogAccountHolder,
                      value: bankAccountName,
                    ),
                    _PaymentInfoRow(
                      label: AppLocalizations.of(context)!.qrPaymentDialogAmount,
                      value: _amountText,
                      onCopy:
                          () => _copy(
                            context,
                            AppLocalizations.of(context)!.qrPaymentDialogAmountLabel,
                            '${paymentData['amount'] ?? ''}',
                          ),
                    ),
                    _PaymentInfoRow(
                      label: AppLocalizations.of(context)!.qrPaymentDialogContent,
                      value: description,
                      onCopy:
                          () => _copy(
                            context,
                            AppLocalizations.of(context)!.qrPaymentDialogTransferContentLabel,
                            description,
                          ),
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF7E6),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFFFD591)),
                      ),
                      child: Text(
                        note ??
                            AppContent.get('payment_qr_note',
                                AppLocalizations.of(context)!.qrPaymentDialogPaymentNote),
                        style: const TextStyle(fontSize: 13, height: 1.35),
                      ),
                    ),
                    const SizedBox(height: 16),
                    OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(8),
                        ),
                      ),
                      child: Text(AppLocalizations.of(context)!.qrPaymentDialogClose),
                    ),
                    if (onTransferred != null) ...[
                      const SizedBox(height: 10),
                      ElevatedButton(
                        onPressed: () {
                          onTransferred?.call();
                          Navigator.of(context).pop();
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.green,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                        child: Text(
                          AppLocalizations.of(context)!.qrPaymentDialogTransferred,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PaymentInfoRow extends StatelessWidget {
  final String label;
  final String value;
  final VoidCallback? onCopy;

  const _PaymentInfoRow({
    required this.label,
    required this.value,
    this.onCopy,
  });

  @override
  Widget build(BuildContext context) {
    final displayValue = _wrapLongInlineText(value.isEmpty ? '-' : value);

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final textScale = MediaQuery.textScalerOf(context).scale(1);
          final stackContent = constraints.maxWidth < 300 || textScale > 1.2;
          final labelWidget = Text(
            label,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: Colors.grey.shade700,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          );
          final valueWidget = Text(
            displayValue,
            softWrap: true,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w600,
              height: 1.3,
            ),
          );
          final copyButton =
              onCopy == null
                  ? null
                  : SizedBox(
                    height: 32,
                    width: 32,
                    child: IconButton(
                      padding: EdgeInsets.zero,
                      icon: const Icon(Icons.copy, size: 18),
                      onPressed: onCopy,
                    ),
                  );

          if (stackContent) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      labelWidget,
                      const SizedBox(height: 3),
                      valueWidget,
                    ],
                  ),
                ),
                if (copyButton != null) ...[
                  const SizedBox(width: 8),
                  copyButton,
                ],
              ],
            );
          }

          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(width: 104, child: labelWidget),
              Expanded(child: valueWidget),
              if (copyButton != null) copyButton,
            ],
          );
        },
      ),
    );
  }

  String _wrapLongInlineText(String text) {
    return text.replaceAllMapped(
      RegExp(r'([/_.\-:?=&])'),
      (match) => '${match.group(1)}\u200B',
    );
  }
}
