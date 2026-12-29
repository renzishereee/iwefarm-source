import 'package:flutter/material.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/core/utils/vn_time.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_timeline_page.dart';
import 'package:iwefarm/features/pin/services/pin_guard.dart';

class SellerSellOrderDetailPage extends StatefulWidget {
  final int orderId;

  const SellerSellOrderDetailPage({super.key, required this.orderId});

  @override
  State<SellerSellOrderDetailPage> createState() =>
      _SellerSellOrderDetailPageState();
}

class _SellerSellOrderDetailPageState extends State<SellerSellOrderDetailPage> {
  String? _confirmPin;
  Map<String, dynamic>? _orderDetail;
  bool _loading = true;

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  List<Map<String, dynamic>> _asMapList(dynamic value) {
    if (value is! List) return [];
    return value
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }

  int? _asNullableInt(dynamic value) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '');
  }

  num _asNum(dynamic value) {
    if (value is num) return value;
    return num.tryParse(value?.toString() ?? '') ?? 0;
  }

  String? _firstImageUrl(dynamic images) {
    if (images is! List || images.isEmpty) return null;
    final first = images.first?.toString() ?? '';
    return first.isEmpty ? null : first;
  }

  @override
  void initState() {
    super.initState();
    _loadOrderDetail();
  }

  Future<void> _loadOrderDetail() async {
    setState(() => _loading = true);
    final detail = await TradingFloorService.fetchSellerSellOrderDetail(
      widget.orderId,
    );
    if (mounted) {
      setState(() {
        _orderDetail = detail;
        _loading = false;
      });
    }
  }


  Future<void> _sellerAction({required bool laTuChoi}) async {
    final tradings = _asMapList(_orderDetail?['Tradings']);
    final tradingId = tradings.isEmpty ? null : _asNullableInt(tradings.last['id']);
    if (tradingId == null) return;
    final l = AppLocalizations.of(context)!;
    final ctl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF0F2B3E),
        title: Text(laTuChoi ? l.sellerRejectProofTitle : l.sellerCancelTradeTitle,
            style: const TextStyle(color: Colors.white, fontSize: 16)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(laTuChoi ? l.sellerRejectProofHint : l.sellerCancelTradeHint,
                style: const TextStyle(color: Colors.white60, fontSize: 12)),
            const SizedBox(height: 10),
            TextField(
              controller: ctl,
              maxLines: 3,
              maxLength: 255,
              style: const TextStyle(color: Colors.white, fontSize: 13),
              decoration: InputDecoration(
                hintText: l.sellerRejectProofHint,
                hintStyle: const TextStyle(color: Colors.white38, fontSize: 12),
                filled: true,
                fillColor: Colors.white10,
                counterStyle: const TextStyle(color: Colors.white38),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(l.sellerSellOrderDetailPageCancel)),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: laTuChoi ? const Color(0xFFF57C00) : const Color(0xFFB71C1C),
              minimumSize: const Size(0, 40),
            ),
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(l.sellerSellOrderDetailPageConfirm, style: const TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final lyDo = ctl.text.trim();
    if (laTuChoi && lyDo.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(l.sellerRejectProofReasonRequired), backgroundColor: Colors.orange),
      );
      return;
    }
    final res = laTuChoi
        ? await TradingFloorService.rejectPaymentProof(tradingId: tradingId, reason: lyDo)
        : await TradingFloorService.cancelTradingBySeller(tradingId: tradingId, reason: lyDo);
    if (!mounted) return;
    final thanhCong = res?['success'] == true;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(res?['message']?.toString() ?? ''),
        backgroundColor: thanhCong ? Colors.green : Colors.red,
      ),
    );
    if (thanhCong) _loadOrderDetail();
  }

  Future<void> _confirmPayment() async {
    final tradings = _asMapList(_orderDetail?['Tradings']);
    if (tradings.isEmpty) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageNoTradingToConfirm),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final tradingId = _asNullableInt(tradings.last['id']);
    if (tradingId == null) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageNoTradingId),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            backgroundColor: const Color(0xFF0F2B3E),
            title: Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageConfirmReceivedTitle,
              style: const TextStyle(color: Colors.white),
            ),
            content: Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageConfirmReceivedContent,
              style: const TextStyle(color: Colors.grey),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: _buildConfirmDialogActions(
              context,
              confirmLabel: AppLocalizations.of(context)!.sellerSellOrderDetailPageConfirm,
              confirmColor: const Color(0xFF4CAF50),
              confirmTextColor: Colors.black,
            ),
          ),
    );

    if (confirmed != true || !mounted) return;

    final guardPin = await PinGuard.request(context);
    if (guardPin == PinGuard.cancelled) return;
    _confirmPin = guardPin;
    if (!mounted) return;

    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
          ),
    );

    final success = await TradingFloorService.confirmSellerPayment(
      sellOrderId: widget.orderId,
      tradingId: tradingId,
      pin: _confirmPin?.isEmpty == true ? null : _confirmPin,
    );

    if (!mounted) return;
    Navigator.of(context).pop();

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageConfirmSuccess),
          backgroundColor: Colors.green,
        ),
      );
      await _loadOrderDetail();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageConfirmFailed),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  Future<void> _cancelSellOrder() async {
    if (_orderDetail == null) return;

    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            backgroundColor: const Color(0xFF0F2B3E),
            title: Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageCancelOrderTitle,
              style: const TextStyle(color: Colors.white),
            ),
            content: Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageCancelOrderContent,
              style: const TextStyle(color: Colors.grey),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: _buildConfirmDialogActions(
              context,
              confirmLabel: AppLocalizations.of(context)!.sellerSellOrderDetailPageConfirm,
              confirmColor: const Color(0xFFB71C1C),
              confirmTextColor: Colors.white,
            ),
          ),
    );

    if (confirmed != true || !mounted) return;

    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
          ),
    );

    final orderId = _asNullableInt(_orderDetail?['id']);
    if (orderId == null) {
      if (!mounted) return;
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageNoSellOrderId),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final success = await TradingFloorService.cancelSellOrder(
      sellOrderId: orderId,
    );

    if (!mounted) return;
    Navigator.of(context).pop();

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageCancelSuccess),
          backgroundColor: Colors.green,
        ),
      );
      await _loadOrderDetail();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.sellerSellOrderDetailPageCancelFailed),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  List<Widget> _buildConfirmDialogActions(
    BuildContext dialogContext, {
    required String confirmLabel,
    required Color confirmColor,
    required Color confirmTextColor,
  }) {
    return [
      _buildDialogActionButton(
        label: AppLocalizations.of(dialogContext)!.sellerSellOrderDetailPageCancel,
        onPressed: () => Navigator.of(dialogContext).pop(false),
        foregroundColor: Colors.grey,
      ),
      _buildDialogActionButton(
        label: confirmLabel,
        onPressed: () => Navigator.of(dialogContext).pop(true),
        backgroundColor: confirmColor,
        foregroundColor: confirmTextColor,
      ),
    ];
  }

  Widget _buildDialogActionButton({
    required String label,
    required VoidCallback onPressed,
    required Color foregroundColor,
    Color? backgroundColor,
  }) {
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(8),
    );
    final child = Text(
      label,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      textAlign: TextAlign.center,
    );

    if (backgroundColor != null) {
      return ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: backgroundColor,
          foregroundColor: foregroundColor,
          minimumSize: const Size.fromHeight(46),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          shape: shape,
        ),
        child: child,
      );
    }

    return OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        foregroundColor: foregroundColor,
        side: BorderSide(color: foregroundColor.withValues(alpha: 0.5)),
        minimumSize: const Size.fromHeight(46),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        shape: shape,
      ),
      child: child,
    );
  }

  String _formatPrice(dynamic price) {
    final formatter = NumberFormat('#,###', 'vi_VN');
    return '${formatter.format(_asNum(price))} đ';
  }

  String _formatDateTime(String? dateStr) {
    if (dateStr == null || dateStr.isEmpty) return 'N/A';
    return vnDateTime(dateStr, fallback: dateStr);
  }

  String _convertStatus(String status) {
    final l10n = AppLocalizations.of(context)!;
    switch (status) {
      case 'active':
        return l10n.sellerSellOrderDetailPageStatusActive;
      case 'completed':
        return l10n.sellerSellOrderDetailPageStatusCompleted;
      case 'banking_transfering':
        return l10n.sellerSellOrderDetailPageStatusBankingTransfering;
      case 'waiting_for_confirmation':
        return l10n.sellerSellOrderDetailPageStatusWaitingForConfirmation;
      case 'cancelled':
        return l10n.sellerSellOrderDetailPageStatusCancelled;
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'active':
        return Colors.green;
      case 'completed':
        return Colors.grey;
      case 'banking_transfering':
        return Colors.orange;
      case 'waiting_for_confirmation':
        return Colors.blue;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  String _convertPaymentMethod(String method) {
    final l10n = AppLocalizations.of(context)!;
    switch (method) {
      case 'banking':
        return l10n.sellerSellOrderDetailPagePaymentBanking;
      case 'point':
        return l10n.sellerSellOrderDetailPagePaymentPoint;
      case 'cash':
        return l10n.sellerSellOrderDetailPagePaymentCash;
      default:
        return method;
    }
  }

  String _getServiceLabel(String serviceType) {
    final l10n = AppLocalizations.of(context)!;
    switch (serviceType) {
      case 'care':
        return l10n.sellerSellOrderDetailPageServiceCare;
      case 'insurance':
        return l10n.sellerSellOrderDetailPageServiceInsurance;
      default:
        return serviceType;
    }
  }

  int _getDaysRemaining(String? endDateStr) {
    if (endDateStr == null) return 0;
    final endDate = DateTime.tryParse(endDateStr);
    if (endDate == null) return 0;
    final now = DateTime.now();
    return endDate.difference(now).inDays;
  }

  String _convertTradingStatus(String status) {
    final l10n = AppLocalizations.of(context)!;
    switch (status) {
      case 'trading':
        return l10n.sellerSellOrderDetailPageTradingStatusTrading;
      case 'completed':
        return l10n.sellerSellOrderDetailPageTradingStatusCompleted;
      case 'cancelled':
        return l10n.sellerSellOrderDetailPageTradingStatusCancelled;
      default:
        return status;
    }
  }

  @override
  Widget build(BuildContext context) {
    final status = _orderDetail?['status']?.toString() ?? '';

    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: AppBar(
        title: Text(
          AppLocalizations.of(context)!.sellerSellOrderDetailPageTitle,
          style: const TextStyle(color: Colors.white),
        ),
        backgroundColor: const Color(0xFF0F2B3E),
        iconTheme: const IconThemeData(color: Colors.white),
      ),
      bottomNavigationBar: _buildActionBar(status),
      body:
          _loading
              ? const Center(
                child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
              )
              : _orderDetail == null
              ? Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.sellerSellOrderDetailPageLoadFailed,
                      style: TextStyle(color: Colors.grey[300]),
                    ),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: _loadOrderDetail,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4CAF50),
                      ),
                      child: Text(
                        AppLocalizations.of(context)!.sellerSellOrderDetailPageRetry,
                        style: const TextStyle(color: Colors.black),
                      ),
                    ),
                  ],
                ),
              )
              : RefreshIndicator(
                onRefresh: _loadOrderDetail,
                child: SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildProductSection(),
                      const SizedBox(height: 16),
                      _buildServicesSection(),
                      const SizedBox(height: 16),
                      _buildTradingsSection(),
                      const SizedBox(height: 16),
                      _buildOrderInfoSection(),
                      const SizedBox(height: 16),
                      _buildPaymentMethodsSection(),
                      const SizedBox(height: 16),
                    ],
                  ),
                ),
              ),
    );
  }

  Widget? _buildActionBar(String status) {
    if (_orderDetail == null ||
        (status != 'waiting_for_confirmation' && status != 'active')) {
      return null;
    }

    final isConfirm = status == 'waiting_for_confirmation';
    return SafeArea(
      top: false,
      child: Material(
        color: const Color(0xFF0F2B3E),
        elevation: 12,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (isConfirm) ...[
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _sellerAction(laTuChoi: true),
                        icon: const Icon(Icons.report_problem_outlined, size: 18, color: Color(0xFFFFB74D)),
                        label: Text(AppLocalizations.of(context)!.sellerRejectProof,
                            style: const TextStyle(color: Color(0xFFFFB74D), fontSize: 12)),
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(0, 44),
                          side: const BorderSide(color: Color(0xFFFFB74D)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _sellerAction(laTuChoi: false),
                        icon: const Icon(Icons.cancel_outlined, size: 18, color: Color(0xFFEF9A9A)),
                        label: Text(AppLocalizations.of(context)!.sellerCancelTrade,
                            style: const TextStyle(color: Color(0xFFEF9A9A), fontSize: 12)),
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(0, 44),
                          side: const BorderSide(color: Color(0xFFEF9A9A)),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
              ],
              SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: isConfirm ? _confirmPayment : _cancelSellOrder,
              icon: Icon(
                isConfirm ? Icons.check_circle : Icons.cancel,
                color: isConfirm ? Colors.black : Colors.white,
              ),
              label: Text(
                isConfirm ? AppLocalizations.of(context)!.sellerSellOrderDetailPageIReceivedMoney : AppLocalizations.of(context)!.sellerSellOrderDetailPageCancelOrderButton,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: isConfirm ? Colors.black : Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor:
                    isConfirm
                        ? const Color(0xFF4CAF50)
                        : const Color(0xFFB71C1C),
                minimumSize: const Size.fromHeight(52),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 14,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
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

  Widget _buildProductSection() {
    final product = _asMap(_orderDetail!['Product']);
    if (product.isEmpty) return const SizedBox.shrink();

    final imageUrl = _firstImageUrl(product['images']);
    final productName = product['name']?.toString() ?? 'N/A';
    final age = product['age'];
    final status = product['status']?.toString() ?? '';
    final cell = _asMap(product['Cell']);
    final bed = _asMap(cell['Bed']);
    final garden = _asMap(bed['Garden']);

    final locationParts = <String>[];
    final gardenName = garden['name']?.toString() ?? '';
    if (gardenName.isNotEmpty) {
      locationParts.add(gardenName);
    }
    final bedName = bed['name']?.toString() ?? '';
    if (bedName.isNotEmpty) {
      locationParts.add(bedName);
    }
    if (cell.isNotEmpty) {
      locationParts.add(AppLocalizations.of(context)!.sellerSellOrderDetailPageCellNumber(cell['number']));
    }
    final location =
        locationParts.isEmpty
            ? AppLocalizations.of(context)!.sellerSellOrderDetailPageLocationUnknown
            : locationParts.join(' • ');

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.sellerSellOrderDetailPageProductSection,
            style: const TextStyle(
              color: Color(0xFF4CAF50),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 12),
          if (imageUrl != null)
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: Image.network(
                imageUrl,
                width: double.infinity,
                height: 200,
                fit: BoxFit.cover,
              ),
            ),
          const SizedBox(height: 12),
          Text(
            productName,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 18,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          if (age != null) _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageAge, AppLocalizations.of(context)!.sellerSellOrderDetailPageAgeValue(age)),
          if (status.isNotEmpty) _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageProductStatus, status),
          _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageLocation, location),
        ],
      ),
    );
  }

  Widget _buildOrderInfoSection() {
    final price = _orderDetail!['price'];
    final quantity = _orderDetail!['quantity'];
    final remainingQty = _orderDetail!['remaining_quantity'];
    final tradingTime = _orderDetail!['trading_time'];
    final status = _orderDetail?['status']?.toString() ?? '';
    final createdAt = _orderDetail?['created_at']?.toString();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.sellerSellOrderDetailPageOrderInfoSection,
            style: const TextStyle(
              color: Color(0xFF4CAF50),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 12),
          _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPagePrice, _formatPrice(price)),
          _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageQuantity, '$quantity'),
          _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageRemainingQuantity, '$remainingQty'),
          _buildInfoRow(
            AppLocalizations.of(context)!.sellerSellOrderDetailPageTradingTime,
            (tradingTime is num && tradingTime >= 1440 && tradingTime % 1440 == 0)
                ? AppLocalizations.of(context)!.createSellOrderPageDurationDays('${tradingTime ~/ 1440}')
                : AppLocalizations.of(context)!.sellerSellOrderDetailPageTradingTimeValue(tradingTime),
          ),
          _buildInfoRow(
            AppLocalizations.of(context)!.sellerSellOrderDetailPageStatus,
            _convertStatus(status),
            valueColor: _statusColor(status),
          ),
          _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageCreatedAt, _formatDateTime(createdAt)),
        ],
      ),
    );
  }

  Widget _buildPaymentMethodsSection() {
    final paymentMethods = _asMapList(_orderDetail!['SellOrderPaymentMethods']);
    if (paymentMethods.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.sellerSellOrderDetailPagePaymentMethodsSection,
            style: const TextStyle(
              color: Color(0xFF4CAF50),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 12),
          ...paymentMethods.map((pm) {
            final method = pm['payment_method']?.toString() ?? '';
            return Padding(
              padding: const EdgeInsets.only(bottom: 8.0),
              child: Row(
                children: [
                  const Icon(
                    Icons.check_circle,
                    color: Color(0xFF4CAF50),
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _convertPaymentMethod(method),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: Colors.grey[300], fontSize: 14),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildServicesSection() {
    final product = _asMap(_orderDetail!['Product']);
    if (product.isEmpty) return const SizedBox.shrink();

    final services = _asMapList(product['ProductServices']);
    if (services.isEmpty) return const SizedBox.shrink();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.sellerSellOrderDetailPageServicesSection,
            style: const TextStyle(
              color: Color(0xFF4CAF50),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 12),
          ...services.map((service) {
            final s = service;
            final type = s['service_type']?.toString() ?? '';
            final serviceStatus = s['status']?.toString() ?? '';
            final endDateStr = s['end_date']?.toString();
            final daysRemaining = _getDaysRemaining(endDateStr);

            Color tagColor;
            String statusText;

            if (serviceStatus == 'cancelled') {
              tagColor = Colors.grey;
              statusText = AppLocalizations.of(context)!.sellerSellOrderDetailPageServiceCancelled;
            } else if (serviceStatus == 'expired') {
              tagColor = Colors.red;
              statusText = AppLocalizations.of(context)!.sellerSellOrderDetailPageServiceExpired;
            } else if (serviceStatus == 'extended') {
              tagColor = Colors.purple;
              statusText = AppLocalizations.of(context)!.sellerSellOrderDetailPageDaysRemainingExtended(daysRemaining);
            } else {
              if (daysRemaining <= 0) {
                tagColor = Colors.red;
                statusText = AppLocalizations.of(context)!.sellerSellOrderDetailPageServiceExpired;
              } else if (daysRemaining <= 30) {
                tagColor = Colors.orange;
                statusText = AppLocalizations.of(context)!.sellerSellOrderDetailPageDaysRemaining(daysRemaining);
              } else {
                tagColor = const Color(0xFF4CAF50);
                statusText = AppLocalizations.of(context)!.sellerSellOrderDetailPageDaysRemaining(daysRemaining);
              }
            }

            return Padding(
              padding: const EdgeInsets.only(bottom: 8.0),
              child: Row(
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      color: tagColor,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      _getServiceLabel(type),
                      style: TextStyle(color: Colors.grey[300], fontSize: 14),
                    ),
                  ),
                  Flexible(
                    child: Align(
                      alignment: Alignment.centerRight,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: tagColor.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          statusText,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.right,
                          style: TextStyle(
                            color: tagColor,
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  Widget _buildTradingsSection() {
    final tradings = _asMapList(_orderDetail!['Tradings']);
    if (tradings.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: const Color(0xFF0F2B3E),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageTradingsSection,
              style: const TextStyle(
                color: Color(0xFF4CAF50),
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageNoTradings,
              style: TextStyle(color: Colors.grey[400], fontSize: 14),
            ),
          ],
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.sellerSellOrderDetailPageTradingsSection,
            style: const TextStyle(
              color: Color(0xFF4CAF50),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 12),
          ...tradings.map(_buildTradingTile),
        ],
      ),
    );
  }

  Widget _buildTradingTile(Map<String, dynamic> trading) {
    final transferImage = trading['transfer_image']?.toString();
    final transferDate = trading['transfer_date']?.toString();
    final tradingQty = trading['trading_quantity'];
    final status = trading['status']?.toString() ?? '';
    final transferContent = trading['transfer_content']?.toString();

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF0B2540),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  AppLocalizations.of(context)!.sellerSellOrderDetailPageTradingNumber(trading['id'] ?? ''),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Align(
                  alignment: Alignment.centerRight,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color:
                          status == 'completed'
                              ? Colors.green.withValues(alpha: 0.2)
                              : Colors.orange.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      _convertTradingStatus(status),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.right,
                      style: TextStyle(
                        color:
                            status == 'completed'
                                ? Colors.green
                                : Colors.orange,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageQuantity, '$tradingQty', compact: true),
          if (transferDate != null)
            _buildInfoRow(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageTransferDate,
              _formatDateTime(transferDate),
              compact: true,
            ),
          if (transferContent != null)
            _buildInfoRow(AppLocalizations.of(context)!.sellerSellOrderDetailPageTransferCode, transferContent, compact: true),
          if (transferImage != null && transferImage.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.sellerSellOrderDetailPageTransferImage,
              style: const TextStyle(color: Colors.grey, fontSize: 12),
            ),
            const SizedBox(height: 4),
            GestureDetector(
              onTap: () => _showImageDialog(transferImage),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Image.network(
                  transferImage,
                  width: double.infinity,
                  height: 150,
                  fit: BoxFit.cover,
                ),
              ),
            ),
          ],

          if (_asNullableInt(trading['id']) != null) ...[
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => TradingTimelinePage(tradingId: _asNullableInt(trading['id'])!),
                  ),
                ),
                icon: const Icon(Icons.timeline, size: 16, color: Color(0xFF4CAF50)),
                label: Text(
                  AppLocalizations.of(context)!.tradeTimelineOpen,
                  style: const TextStyle(color: Color(0xFF4CAF50), fontSize: 12.5),
                ),
                style: TextButton.styleFrom(minimumSize: const Size(0, 32)),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildInfoRow(
    String label,
    String value, {
    Color? valueColor,
    bool compact = false,
  }) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final stack = constraints.maxWidth < (compact ? 240 : 320);
        final labelStyle = TextStyle(
          color: Colors.grey[400],
          fontSize: compact ? 12 : 14,
        );
        final valueStyle = TextStyle(
          color: valueColor ?? Colors.grey[200],
          fontSize: compact ? 12 : 14,
          fontWeight: compact ? FontWeight.normal : FontWeight.w500,
        );

        if (stack) {
          return Padding(
            padding: EdgeInsets.only(bottom: compact ? 6.0 : 10.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: labelStyle),
                const SizedBox(height: 2),
                Text(value, style: valueStyle),
              ],
            ),
          );
        }

        return Padding(
          padding: EdgeInsets.only(bottom: compact ? 4.0 : 8.0),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: compact ? 100 : 140,
                child: Text(label, style: labelStyle),
              ),
              Expanded(child: Text(value, style: valueStyle)),
            ],
          ),
        );
      },
    );
  }

  void _showImageDialog(String imageUrl) {
    showDialog(
      context: context,
      builder:
          (context) => Dialog(
            backgroundColor: Colors.black,
            child: Stack(
              children: [
                InteractiveViewer(
                  child: Image.network(imageUrl, fit: BoxFit.contain),
                ),
                Positioned(
                  top: 10,
                  right: 10,
                  child: IconButton(
                    icon: const Icon(Icons.close, color: Colors.white),
                    onPressed: () => Navigator.of(context).pop(),
                  ),
                ),
              ],
            ),
          ),
    );
  }
}
