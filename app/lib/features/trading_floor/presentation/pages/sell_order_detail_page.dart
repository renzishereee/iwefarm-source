import 'package:flutter/material.dart';
import 'package:iwefarm/features/trading_floor/models/sell_order.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/banking_info_page.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/trading_floor/presentation/widgets/reputation_row.dart';
import 'package:iwefarm/features/trading_floor/presentation/widgets/user_reviews_sheet.dart';
import 'package:iwefarm/features/pin/services/pin_guard.dart';

class SellOrderDetailPage extends StatefulWidget {
  final int orderId;

  const SellOrderDetailPage({super.key, required this.orderId});

  @override
  State<SellOrderDetailPage> createState() => _SellOrderDetailPageState();
}

class _SellOrderDetailPageState extends State<SellOrderDetailPage> {
  SellOrder? _order;
  bool _isLoading = true;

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
    _loadDetail();
  }

  Future<void> _loadDetail() async {
    setState(() => _isLoading = true);
    final order = await TradingFloorService.fetchSellOrderDetails(
      widget.orderId,
    );
    if (mounted) {
      setState(() {
        _order = order;
        _isLoading = false;
      });
    }
  }

  String _fmtDate(DateTime d) =>
      '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';

  Widget _buildDetailRow(String label, String value, {Color? valueColor}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: TextStyle(color: Colors.grey[400], fontSize: 13)),
          const SizedBox(width: 12),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: TextStyle(
                color: valueColor ?? Colors.white,
                fontSize: 13,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.sellOrderDetailPageTitle,
        showBackButton: true,
      ),
      body:
          _isLoading
              ? const Center(child: CircularProgressIndicator())
              : _order == null
              ? Center(
                child: Text(
                  AppLocalizations.of(context)!.sellOrderDetailPageNotFound,
                  style: TextStyle(color: Colors.grey),
                ),
              )
              : SingleChildScrollView(
                padding: const EdgeInsets.all(16.0),
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFF0F2B3E),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child:
                                _order!.product.primaryImage.isNotEmpty
                                    ? Image.network(
                                      _order!.product.primaryImage,
                                      width: 96,
                                      height: 96,
                                      fit: BoxFit.cover,
                                    )
                                    : Container(
                                      width: 96,
                                      height: 96,
                                      color: Colors.grey[300],
                                      child: const Icon(
                                        Icons.image_not_supported,
                                      ),
                                    ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  _order!.product.displayName,
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                    color: Colors.white,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  _order!.product.ageText,
                                  style: TextStyle(color: Colors.grey[300]),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  _order!.product.cell != null
                                      ? _order!
                                          .product
                                          .cell!
                                          .bed!
                                          .garden!
                                          .fullLocation
                                      : '',
                                  style: TextStyle(color: Colors.grey[300]),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 16),

                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                AppLocalizations.of(context)!.sellOrderDetailPagePriceLabel,
                                style: const TextStyle(color: Colors.grey),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                _order!.formattedPrice,
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold,
                                  color: Color(0xFF4CAF50),
                                ),
                              ),
                            ],
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                AppLocalizations.of(context)!.sellOrderDetailPageQuantityLabel,
                                style: const TextStyle(color: Colors.grey),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                AppLocalizations.of(context)!.sellOrderDetailPageQuantityValue(_order!.quantity),
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.white,
                                ),
                              ),
                              const SizedBox(height: 6),
                            ],
                          ),
                        ],
                      ),

                      const SizedBox(height: 16),

                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFF12202A),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (_order!.product.code.isNotEmpty)
                              _buildDetailRow(
                                AppLocalizations.of(context)!.sellOrderDetailPageCodeLabel,
                                _order!.product.code,
                              ),
                            _buildDetailRow(
                              AppLocalizations.of(context)!.sellOrderDetailPageBirthDateLabel,
                              '${_fmtDate(_order!.product.birthDate)} (${DateTime.now().difference(_order!.product.birthDate).inDays} ${AppLocalizations.of(context)!.sellOrderDetailPageDaysOld})',
                            ),
                            if (_order!.user.fullName.isNotEmpty) ...[
                              _buildDetailRow(
                                AppLocalizations.of(context)!.sellOrderDetailPageSellerLabel,
                                _order!.user.fullName,
                              ),
                              Padding(
                                padding: const EdgeInsets.only(bottom: 8, left: 2),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    ReputationRow(
                                      rating: _order!.user.ratingAvg,
                                      ratingCount: _order!.user.ratingCount,
                                      successRate: _order!.sellerSuccessRate,
                                      completedTrades: _order!.user.completedTrades,
                                      compact: true,
                                    ),
                                    if (_order!.user.ratingCount > 0)
                                      InkWell(
                                        onTap: () => showUserReviewsSheet(
                                          context,
                                          userId: _order!.user.id,
                                          userName: _order!.user.fullName,
                                        ),
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(vertical: 3),
                                          child: Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              Text(
                                                AppLocalizations.of(context)!
                                                    .reviewsViewAll(_order!.user.ratingCount),
                                                style: const TextStyle(
                                                  color: Color(0xFFFFB300),
                                                  fontSize: 11.5,
                                                  fontWeight: FontWeight.w600,
                                                  decoration: TextDecoration.underline,
                                                  decorationColor: Color(0xFFFFB300),
                                                ),
                                              ),
                                              const Icon(Icons.chevron_right_rounded,
                                                  size: 15, color: Color(0xFFFFB300)),
                                            ],
                                          ),
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ],
                            if (_order!.product.productServices.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Text(
                                AppLocalizations.of(context)!.sellOrderDetailPageServicesSection,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: Colors.white,
                                  fontSize: 13,
                                ),
                              ),
                              const SizedBox(height: 4),
                              ..._order!.product.productServices.map(
                                (svc) => _buildDetailRow(
                                  svc.displayName,
                                  '${AppLocalizations.of(context)!.sellOrderDetailPageServiceExpiry} ${_fmtDate(svc.endDate)}',
                                  valueColor:
                                      svc.isExpired
                                          ? Colors.redAccent
                                          : svc.isWarning
                                          ? Colors.orangeAccent
                                          : const Color(0xFF4CAF50),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),

                      const SizedBox(height: 16),

                      Text(
                        AppLocalizations.of(context)!.sellOrderDetailPagePaymentMethods,
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        children:
                            _order!.paymentMethods
                                .map(
                                  (pm) => Chip(
                                    backgroundColor: const Color(0xFF12202A),
                                    label: Text(
                                      pm.displayName,
                                      style: const TextStyle(
                                        color: Colors.white,
                                      ),
                                    ),
                                  ),
                                )
                                .toList(),
                      ),

                      if (_order!.product.productServices.isNotEmpty) ...[
                        const SizedBox(height: 16),
                        Text(
                          AppLocalizations.of(context)!.sellOrderDetailPageServicesTitle,
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children:
                              _order!.product.productServices.map((service) {
                                Color bgColor;
                                Color textColor;
                                String statusText;

                                if (service.isCancelled) {
                                  bgColor = Colors.grey;
                                  textColor = Colors.white;
                                  statusText = AppLocalizations.of(context)!.sellOrderDetailPageServiceCancelled;
                                } else if (service.status == 'extended') {
                                  bgColor = Colors.purple;
                                  textColor = Colors.white;
                                  statusText = AppLocalizations.of(context)!.sellOrderDetailPageServiceExtended;
                                } else if (service.isExpired) {
                                  bgColor = Colors.red;
                                  textColor = Colors.white;
                                  statusText = AppLocalizations.of(context)!.sellOrderDetailPageServiceExpired;
                                } else if (service.isWarning) {
                                  bgColor = Colors.orange;
                                  textColor = Colors.white;
                                  statusText = service.remainingText;
                                } else {
                                  bgColor = const Color(0xFF4CAF50);
                                  textColor = Colors.white;
                                  statusText = service.remainingText;
                                }

                                return Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 6,
                                  ),
                                  decoration: BoxDecoration(
                                    color: bgColor,
                                    borderRadius: BorderRadius.circular(16),
                                  ),
                                  child: Text(
                                    AppLocalizations.of(context)!.sellOrderDetailPageServiceItem(service.displayName, statusText),
                                    style: TextStyle(
                                      color: textColor,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                );
                              }).toList(),
                        ),
                      ],

                      const SizedBox(height: 16),

                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed:
                              _order!.isActive
                                  ? () async {
                                    final chosen = await showModalBottomSheet<
                                      String
                                    >(
                                      context: context,
                                      builder: (ctx) {
                                        return SafeArea(
                                          child: Column(
                                            mainAxisSize: MainAxisSize.min,
                                            children:
                                                _order!.paymentMethods.map((
                                                  pm,
                                                ) {
                                                  return ListTile(
                                                    leading: const Icon(
                                                      Icons.payment,
                                                    ),
                                                    title: Text(pm.displayName),
                                                    onTap:
                                                        () => Navigator.of(
                                                          ctx,
                                                        ).pop(pm.paymentMethod),
                                                  );
                                                }).toList(),
                                          ),
                                        );
                                      },
                                    );

                                    if (chosen == null) return;
                                    if (!context.mounted) return;

                                    final guardPin = await PinGuard.request(context);
                                    if (guardPin == PinGuard.cancelled) return;
                                    if (!context.mounted) return;
                                    showDialog(
                                      context: context,
                                      barrierDismissible: false,
                                      builder:
                                          (_) => const Center(
                                            child: CircularProgressIndicator(),
                                          ),
                                    );
                                    final resp =
                                        await TradingFloorService.buyOrder(
                                          sellOrderId: _order!.id,
                                          paymentMethod: chosen,
                                          pin: guardPin.isEmpty ? null : guardPin,
                                        );
                                    if (!context.mounted) return;
                                    Navigator.of(
                                      context,
                                    ).pop();

                                    if (resp == null) {
                                      ScaffoldMessenger.of(
                                        context,
                                      ).showSnackBar(
                                        SnackBar(
                                          content: Text(AppLocalizations.of(context)!.sellOrderDetailPageBuyError),
                                          backgroundColor: Colors.red,
                                        ),
                                      );
                                      return;
                                    }

                                    if (resp['success'] == false &&
                                        resp.containsKey('message')) {
                                      ScaffoldMessenger.of(
                                        context,
                                      ).showSnackBar(
                                        SnackBar(
                                          content: Text(
                                            resp['message'].toString(),
                                          ),
                                          backgroundColor: Colors.red,
                                          duration: const Duration(seconds: 4),
                                        ),
                                      );
                                      return;
                                    }

                                    if (resp['success'] == true &&
                                        resp.containsKey('message')) {
                                      ScaffoldMessenger.of(
                                        context,
                                      ).showSnackBar(
                                        SnackBar(
                                          content: Text(
                                            resp['message'].toString(),
                                          ),
                                          backgroundColor: const Color(
                                            0xFF4CAF50,
                                          ),
                                        ),
                                      );
                                      Navigator.of(
                                        context,
                                      ).pop();
                                      return;
                                    }

                                    if (resp.containsKey('bankingInfo')) {
                                      final banking = _asMap(
                                        resp['bankingInfo'],
                                      );
                                      final tradingId = _asNullableInt(
                                        resp['trading_id'],
                                      );
                                      final tradingMap = _asMap(
                                        resp['trading'],
                                      );
                                      final trading =
                                          tradingMap.isEmpty
                                              ? null
                                              : tradingMap;
                                      if (banking.isEmpty) {
                                        ScaffoldMessenger.of(
                                          context,
                                        ).showSnackBar(
                                          SnackBar(
                                            content: Text(
                                              AppLocalizations.of(context)!.sellOrderDetailPageMissingBankingInfo,
                                            ),
                                            backgroundColor: Colors.orange,
                                          ),
                                        );
                                        return;
                                      }
                                      Navigator.of(context).push(
                                        MaterialPageRoute(
                                          builder:
                                              (_) => BankingInfoPage(
                                                bankingInfo: banking,
                                                tradingId: tradingId,
                                                trading: trading,
                                              ),
                                        ),
                                      );
                                      return;
                                    }

                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: Text(
                                          AppLocalizations.of(context)!.sellOrderDetailPageUnexpectedResult,
                                        ),
                                        backgroundColor: Colors.orange,
                                      ),
                                    );
                                  }
                                  : null,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4CAF50),
                            foregroundColor: Colors.black,
                          ),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            child: Text(
                              AppLocalizations.of(context)!.sellOrderDetailPageContinueBuy,
                              style: const TextStyle(
                                color: Colors.black,
                                fontSize: 16,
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
    );
  }
}
