import 'dart:convert';
import 'package:iwefarm/core/utils/vn_time.dart';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/payment_upload_success_page.dart';

class BankingInfoPage extends StatefulWidget {
  final Map<String, dynamic> bankingInfo;
  final int? tradingId;
  final Map<String, dynamic>? trading;

  const BankingInfoPage({
    super.key,
    required this.bankingInfo,
    this.tradingId,
    this.trading,
  });

  @override
  State<BankingInfoPage> createState() => _BankingInfoPageState();
}

class _BankingInfoPageState extends State<BankingInfoPage> {
  String? _datasetLogo;

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  int? _asNullableInt(dynamic value) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '');
  }

  @override
  void initState() {
    super.initState();
    _loadDatasetLogo();
  }

  Future<void> _loadDatasetLogo() async {
    try {
      final raw = await rootBundle.loadString(
        'assets/datas/datasetBanking.json',
      );
      final decoded = json.decode(raw);
      final list = decoded is List ? decoded : const [];
      final logo = _findLogoFromDataset(widget.bankingInfo, list);
      if (logo != null && mounted) {
        setState(() => _datasetLogo = logo);
      }
    } catch (e) {
    }
  }

  String? _findLogoFromDataset(
    Map<String, dynamic> bankingInfo,
    List<dynamic> dataset,
  ) {
    final codeCandidates = <String>[];
    if (bankingInfo.containsKey('code')) {
      codeCandidates.add((bankingInfo['code'] ?? '').toString());
    }
    if (bankingInfo.containsKey('bank_code')) {
      codeCandidates.add((bankingInfo['bank_code'] ?? '').toString());
    }
    if (bankingInfo.containsKey('short_name')) {
      codeCandidates.add((bankingInfo['short_name'] ?? '').toString());
    }
    final name =
        (bankingInfo['bank_name'] ??
                bankingInfo['name'] ??
                bankingInfo['shortName'] ??
                '')
            .toString();

    for (final item in dataset) {
      try {
        final map = _asMap(item);
        if (map.isEmpty) continue;
        final code = (map['code'] ?? '').toString();
        if (code.isNotEmpty &&
            codeCandidates.any((c) => c.toLowerCase() == code.toLowerCase())) {
          return (map['logo'] ?? '').toString();
        }
      } catch (_) {}
    }

    for (final item in dataset) {
      try {
        final map = _asMap(item);
        if (map.isEmpty) continue;
        final short = (map['shortName'] ?? map['short_name'] ?? '').toString();
        if (short.isNotEmpty && short.toLowerCase() == name.toLowerCase()) {
          return (map['logo'] ?? '').toString();
        }
      } catch (_) {}
    }

    final lowerName = name.toLowerCase();
    for (final item in dataset) {
      try {
        final map = _asMap(item);
        if (map.isEmpty) continue;
        final datasetName = (map['name'] ?? '').toString().toLowerCase();
        if (datasetName.isNotEmpty &&
            lowerName.isNotEmpty &&
            (datasetName.contains(lowerName) ||
                lowerName.contains(datasetName))) {
          return (map['logo'] ?? '').toString();
        }
      } catch (_) {}
    }

    return null;
  }

  @override
  Widget build(BuildContext context) {
    final bankingInfo = widget.bankingInfo;
    final trading = widget.trading;
    final tradingId = widget.tradingId;
    final logo = _datasetLogo ?? (bankingInfo['logo'] ?? '').toString();
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.bankingInfoPageTitle,
        showBackButton: true,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF0F2B3E),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: const Color.fromRGBO(255, 255, 255, 0.04),
              ),
              boxShadow: [
                BoxShadow(
                  color: const Color.fromRGBO(0, 0, 0, 0.3),
                  blurRadius: 12,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: const BoxDecoration(shape: BoxShape.circle),
                      child: ClipOval(
                        child:
                            logo.isNotEmpty
                                ? Image.network(
                                  logo,
                                  width: 44,
                                  height: 44,
                                  fit: BoxFit.fitWidth,
                                  errorBuilder: (context, error, stackTrace) {
                                    final initial =
                                        (bankingInfo['bank_name'] ?? 'B')
                                            .toString();
                                    return Container(
                                      color: Colors.white,
                                      alignment: Alignment.center,
                                      child: Text(
                                        initial.isNotEmpty
                                            ? initial[0].toUpperCase()
                                            : 'B',
                                        style: const TextStyle(
                                          color: Colors.black,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    );
                                  },
                                )
                                : Container(
                                  color: Colors.white,
                                  alignment: Alignment.center,
                                  child: Text(
                                    (bankingInfo['bank_name'] ?? 'B')
                                        .toString()[0]
                                        .toUpperCase(),
                                    style: const TextStyle(
                                      color: Colors.black,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            bankingInfo['bank_name'] ?? '',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            bankingInfo['account_name'] ?? '',
                            style: TextStyle(color: Colors.grey[300]),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                Row(
                  children: [
                    Expanded(
                      child: Text(
                        AppLocalizations.of(context)!.bankingInfoPageAccountNumberLabel,
                        style: TextStyle(color: Colors.grey[400]),
                      ),
                    ),
                    Text(
                      bankingInfo['account_number'] ?? '',
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton(
                      onPressed: () {
                        final acc = bankingInfo['account_number'] ?? '';
                        Clipboard.setData(ClipboardData(text: acc.toString()));
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(AppLocalizations.of(context)!.bankingInfoPageAccountNumberCopied),
                          ),
                        );
                      },
                      icon: const Icon(Icons.copy, color: Colors.grey),
                    ),
                  ],
                ),

                const SizedBox(height: 8),

                if (trading != null &&
                    (trading['transfer_content'] ?? '')
                        .toString()
                        .isNotEmpty) ...[
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          AppLocalizations.of(context)!.bankingInfoPageTransferContentLabel,
                          style: TextStyle(color: Colors.grey[400]),
                        ),
                      ),
                      Flexible(
                        child: Text(
                          trading['transfer_content'] ?? '',
                          style: const TextStyle(color: Colors.white),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton(
                        onPressed: () {
                          final content = trading['transfer_content'] ?? '';
                          Clipboard.setData(
                            ClipboardData(text: content.toString()),
                          );
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(AppLocalizations.of(context)!.bankingInfoPageTransferContentCopied),
                            ),
                          );
                        },
                        icon: const Icon(Icons.copy, color: Colors.grey),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                ],

                if (tradingId != null)
                  Text(
                    AppLocalizations.of(context)!.bankingInfoPageTradingId(tradingId!),
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                if (trading != null) ...[
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: const Color.fromRGBO(255, 152, 0, 0.12),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          AppLocalizations.of(context)!.bankingInfoPageTradingInProgress,
                          style: const TextStyle(
                            color: Colors.orange,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  if (trading['transfer_date'] != null)
                    Text(
                      AppLocalizations.of(context)!.bankingInfoPageTransferTime(vnDateTime(trading['transfer_date'])),
                      style: TextStyle(color: Colors.grey[300]),
                    ),
                ],

                const SizedBox(height: 16),
                Text(
                  AppLocalizations.of(context)!.bankingInfoPageNote,
                  style: TextStyle(color: Colors.grey[300]),
                ),

                const SizedBox(height: 20),

                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4CAF50),
                      foregroundColor: Colors.black,
                    ),
                    onPressed: () async {
                      final picker = ImagePicker();
                      XFile? file;
                      try {
                        file = await picker.pickImage(
                          source: ImageSource.gallery,
                          imageQuality: 80,
                        );
                      } catch (e) {
                        if (!context.mounted) return;
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text(AppLocalizations.of(context)!.bankingInfoPageImagePickError)),
                        );
                        return;
                      }

                      if (file == null) return;

                      if (!context.mounted) return;
                      showDialog(
                        context: context,
                        barrierDismissible: false,
                        builder:
                            (_) => const Center(
                              child: CircularProgressIndicator(),
                            ),
                      );

                      final tradingIdVal =
                          tradingId ??
                          (widget.trading != null
                              ? _asNullableInt(widget.trading!['id'])
                              : null);
                      if (tradingIdVal == null) {
                        if (context.mounted) {
                          Navigator.of(context).pop();
                        }
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(AppLocalizations.of(context)!.bankingInfoPageTradingIdUnknown),
                            ),
                          );
                        }
                        return;
                      }

                      bool success = false;
                      try {
                        success = await TradingFloorService.uploadPaymentProof(
                          filePath: file.path,
                          tradingId: tradingIdVal,
                        );
                      } catch (_) {
                        success = false;
                      }

                      if (context.mounted) {
                        Navigator.of(context).pop();
                      }
                      if (!context.mounted) return;

                      if (success) {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => const PaymentUploadSuccessPage(),
                          ),
                        );
                      } else {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              AppLocalizations.of(context)!.bankingInfoPageUploadFailed,
                            ),
                          ),
                        );
                      }
                    },
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: 12,
                        horizontal: 8,
                      ),
                      child: Text(
                        AppLocalizations.of(context)!.bankingInfoPageUploadButton,
                        textAlign: TextAlign.center,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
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
