import 'package:flutter/material.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/banking_info_page.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:intl/intl.dart';
import 'package:image_picker/image_picker.dart';
import 'package:iwefarm/features/messages/services/socket_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_timeline_page.dart';

class BuyOrdersTab extends StatefulWidget {
  const BuyOrdersTab({super.key});

  @override
  State<BuyOrdersTab> createState() => _BuyOrdersTabState();
}

class _BuyOrdersTabState extends State<BuyOrdersTab> {
  List<dynamic>? _tradings;
  int _currentPage = 1;
  int _totalPages = 1;
  bool _loading = true;
  bool _loadingMore = false;
  final ScrollController _scrollCtrl = ScrollController();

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

  int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? fallback;
  }

  int? _asNullableInt(dynamic value) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '');
  }

  String? _firstImageUrl(dynamic images) {
    if (images is! List || images.isEmpty) return null;
    final first = images.first?.toString() ?? '';
    return first.isEmpty ? null : first;
  }

  @override
  void initState() {
    super.initState();
    _loadBuyOrders();
    _scrollCtrl.addListener(_onScroll);
    final socketService = SocketService();
    socketService.onTradingUpdated = (data) {
      try {
        final payload =
            (data is Map && data['data'] != null) ? data['data'] : data;

        if (payload is Map) {
          final tradingId = payload['id'];
          final sellOrder = _asMap(payload['SellOrder']);
          final sellStatus = sellOrder['status']?.toString();

          if (sellStatus == 'completed' &&
              tradingId != null &&
              _tradings != null) {
            final idx = _tradings!.indexWhere(
              (t) => _asMap(t)['id'] == tradingId,
            );
            if (idx != -1) {
              setState(() {
                _tradings![idx] = payload;
              });
              return;
            }
            _loadBuyOrders(page: 1);
          }
        }
      } catch (e) {
        print('Error handling tradingUpdated in BuyOrdersTab: $e');
      }
    };
  }

  @override
  void dispose() {
    _scrollCtrl.removeListener(_onScroll);
    _scrollCtrl.dispose();
    final socketService = SocketService();
    socketService.onTradingUpdated = null;
    super.dispose();
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >=
            _scrollCtrl.position.maxScrollExtent - 120 &&
        !_loadingMore &&
        _currentPage < _totalPages) {
      _loadMore();
    }
  }

  Future<void> _loadBuyOrders({int page = 1}) async {
    setState(() {
      _loading = page == 1;
      _loadingMore = page != 1;
    });

    final resp = await TradingFloorService.fetchMyBuyOrders(
      page: page,
      limit: 10,
    );
    if (!mounted) return;
    if (resp != null && resp['success'] == true) {
      final tradings = _asMapList(resp['tradings']);
      final pagination = _asMap(resp['pagination']);

      setState(() {
        if (page == 1) {
          _tradings = tradings;
        } else {
          _tradings = [...?_tradings, ...tradings];
        }
        _currentPage = _asInt(pagination['currentPage'], fallback: 1);
        _totalPages = _asInt(pagination['totalPages'], fallback: 1);
      });
    }

    setState(() {
      _loading = false;
      _loadingMore = false;
    });
  }

  Future<void> _loadMore() async {
    if (_currentPage >= _totalPages) return;
    final next = _currentPage + 1;
    await _loadBuyOrders(page: next);
  }

  Future<void> _refresh() async {
    await _loadBuyOrders(page: 1);
  }

  String _formatPrice(dynamic price) {
    final formatter = NumberFormat('#,###', 'vi_VN');
    return '${formatter.format(_asInt(price))} đ';
  }

  String _formatDateTime(String? dateStr) {
    if (dateStr == null || dateStr.isEmpty) return 'N/A';
    final dt = DateTime.tryParse(dateStr);
    if (dt == null) return dateStr;
    return DateFormat('dd/MM/yyyy HH:mm').format(dt);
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
      case 'trading':
        return l10n.sellerSellOrderDetailPageTradingStatusTrading;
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
      case 'trading':
        return Colors.orange;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      body: SafeArea(
        child:
            _loading
                ? const Center(
                  child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
                )
                : RefreshIndicator(
                  onRefresh: _refresh,
                  child:
                      _tradings == null || _tradings!.isEmpty
                          ? ListView(
                            physics: const AlwaysScrollableScrollPhysics(),
                            children: [
                              const SizedBox(height: 80),
                              Center(
                                child: Text(
                                  AppLocalizations.of(context)!.buyOrdersTabEmpty,
                                  style: TextStyle(color: Colors.grey[300]),
                                ),
                              ),
                            ],
                          )
                          : ListView.separated(
                            controller: _scrollCtrl,
                            padding: const EdgeInsets.all(12),
                            itemCount:
                                _tradings!.length + (_loadingMore ? 1 : 0),
                            separatorBuilder:
                                (_, __) => const SizedBox(height: 8),
                            itemBuilder: (context, index) {
                              if (index >= _tradings!.length) {
                                return const Center(
                                  child: Padding(
                                    padding: EdgeInsets.all(8.0),
                                    child: CircularProgressIndicator(
                                      color: Color(0xFF4CAF50),
                                    ),
                                  ),
                                );
                              }
                              final trading = _asMap(_tradings![index]);
                              return _buildTradingTile(trading);
                            },
                          ),
                ),
      ),
    );
  }

  Widget _buildTradingTile(Map<String, dynamic> trading) {
    final sellOrder = _asMap(trading['SellOrder']);
    if (sellOrder.isEmpty) return const SizedBox.shrink();

    final product = _asMap(sellOrder['Product']);
    if (product.isEmpty) return const SizedBox.shrink();

    final imageUrl = _firstImageUrl(product['images']);
    final productName = product['name']?.toString() ?? 'N/A';
    final price = sellOrder['price'];
    final tradingQty = trading['trading_quantity'];
    final status =
        sellOrder['status']?.toString() ??
        '';
    final transferDate = trading['transfer_date']?.toString();
    final transferImage = trading['transfer_image']?.toString();

    return Container(
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(10),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.all(12),
        leading:
            imageUrl != null
                ? ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Image.network(
                    imageUrl,
                    width: 56,
                    height: 56,
                    fit: BoxFit.cover,
                  ),
                )
                : Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    color: Colors.grey[800],
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Icon(
                    Icons.image_not_supported,
                    color: Colors.grey,
                  ),
                ),
        title: Text(
          productName,
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
          ),
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text(
              AppLocalizations.of(context)!.buyOrdersTabPriceQuantityInfo(
                _formatPrice(price),
                '$tradingQty',
              ),
              style: TextStyle(color: Colors.grey[300], fontSize: 12),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 4),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: _statusColor(status).withValues(alpha: 0.2),
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    _convertStatus(status),
                    style: TextStyle(color: _statusColor(status), fontSize: 11),
                  ),
                ),
                if (transferImage != null && transferImage.isNotEmpty) ...[
                  const SizedBox(width: 6),
                  const Icon(Icons.image, color: Color(0xFF4CAF50), size: 14),
                ],
              ],
            ),
            if (transferDate != null) ...[
              const SizedBox(height: 4),
              Text(
                _formatDateTime(transferDate),
                style: TextStyle(color: Colors.grey[500], fontSize: 11),
              ),
            ],
          ],
        ),
        trailing: const Icon(Icons.chevron_right, color: Colors.grey),
        onTap: () {
          _showTradingDetail(trading);
        },
      ),
    );
  }

  void _showTradingDetail(Map<String, dynamic> trading) {
    final sellOrder = _asMap(trading['SellOrder']);
    final product = _asMap(sellOrder['Product']);
    final imageUrl = _firstImageUrl(product['images']);
    final productName = product['name']?.toString() ?? 'N/A';
    final price = sellOrder['price'];
    final tradingQty = trading['trading_quantity'];
    final status =
        sellOrder['status']?.toString() ??
        '';
    final transferDate = trading['transfer_date']?.toString();
    final transferImage = trading['transfer_image']?.toString();
    final transferContent = trading['transfer_content']?.toString();
    final tradingId = _asNullableInt(trading['id']);

    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF0F2B3E),
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder:
          (context) => DraggableScrollableSheet(
            initialChildSize: 0.7,
            minChildSize: 0.5,
            maxChildSize: 0.95,
            expand: false,
            builder:
                (context, scrollController) => SingleChildScrollView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 40,
                          height: 4,
                          decoration: BoxDecoration(
                            color: Colors.grey[600],
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                      const SizedBox(height: 20),
                      Text(
                        AppLocalizations.of(context)!.buyOrdersTabDetailTitle,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 20),
                      if (imageUrl != null)
                        ClipRRect(
                          borderRadius: BorderRadius.circular(12),
                          child: Image.network(
                            imageUrl,
                            width: double.infinity,
                            height: 200,
                            fit: BoxFit.cover,
                          ),
                        ),
                      const SizedBox(height: 16),
                      Text(
                        productName,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 16),
                      _buildDetailRow(AppLocalizations.of(context)!.buyOrdersTabPriceLabel, _formatPrice(price)),
                      _buildDetailRow(AppLocalizations.of(context)!.buyOrdersTabQuantityLabel, '$tradingQty'),
                      _buildDetailRow(
                        AppLocalizations.of(context)!.buyOrdersTabStatusLabel,
                        _convertStatus(status),
                        valueColor: _statusColor(status),
                      ),
                      if (transferDate != null)
                        _buildDetailRow(
                          AppLocalizations.of(context)!.buyOrdersTabTransferDateLabel,
                          _formatDateTime(transferDate),
                        ),
                      if (transferContent != null)
                        _buildDetailRow(AppLocalizations.of(context)!.buyOrdersTabTransactionCodeLabel, transferContent),
                      if (transferImage != null &&
                          transferImage.isNotEmpty) ...[
                        const SizedBox(height: 16),
                        Text(
                          AppLocalizations.of(context)!.buyOrdersTabTransferImageLabel,
                          style: const TextStyle(color: Colors.grey, fontSize: 14),
                        ),
                        const SizedBox(height: 8),
                        GestureDetector(
                          onTap: () => _showImageDialog(transferImage),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: Image.network(
                              transferImage,
                              width: double.infinity,
                              height: 200,
                              fit: BoxFit.cover,
                            ),
                          ),
                        ),
                      ],
                      if (status == 'banking_transfering' &&
                          (transferImage == null || transferImage.isEmpty) &&
                          tradingId != null) ...[
                        const SizedBox(height: 16),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: () => _uploadPaymentProof(tradingId),
                            icon: const Icon(
                              Icons.upload_file,
                              color: Colors.black,
                            ),
                            label: Text(
                              AppLocalizations.of(context)!.buyOrdersTabUploadProofButton,
                              style: const TextStyle(color: Colors.black),
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF4CAF50),
                              padding: const EdgeInsets.symmetric(vertical: 14),
                            ),
                          ),
                        ),
                      ],
                      if (status == 'waiting_for_confirmation' &&
                          tradingId != null) ...[
                        const SizedBox(height: 16),
                        if (trading['Complain'] == null)
                          SizedBox(
                            width: double.infinity,
                            child: OutlinedButton.icon(
                              onPressed: () => _showComplaintDialog(tradingId),
                              icon: const Icon(
                                Icons.report_problem,
                                color: Colors.orange,
                              ),
                              label: Text(
                                AppLocalizations.of(context)!.buyOrdersTabComplaintButton,
                                style: const TextStyle(color: Colors.orange),
                              ),
                              style: OutlinedButton.styleFrom(
                                side: const BorderSide(
                                  color: Colors.orange,
                                  width: 2,
                                ),
                                padding: const EdgeInsets.symmetric(
                                  vertical: 14,
                                ),
                              ),
                            ),
                          )
                        else
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: Colors.orange.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: Colors.orange.withValues(alpha: 0.3),
                              ),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  Icons.check_circle,
                                  color: Colors.orange,
                                  size: 20,
                                ),
                                const SizedBox(width: 8),
                                Text(
                                  AppLocalizations.of(context)!.buyOrdersTabAlreadyComplained,
                                  style: const TextStyle(
                                    color: Colors.orange,
                                    fontSize: 14,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                      ],

                      if (status == 'banking_transfering' && (trading['transfer_image'] == null || '${trading['transfer_image']}'.isEmpty)) ...[
                        const SizedBox(height: 12),
                        Builder(
                          builder: (context) {
                            final left = _minutesLeftToPay(trading['payment_deadline']);
                            if (left == null) return const SizedBox.shrink();
                            final overdue = left <= 0;
                            return Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: (overdue ? Colors.red : Colors.orange).withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Row(
                                children: [
                                  Icon(overdue ? Icons.timer_off_outlined : Icons.timer_outlined,
                                      size: 18, color: overdue ? Colors.red : Colors.orange),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      overdue
                                          ? AppLocalizations.of(context)!.tradeTimelineOverdue
                                          : AppLocalizations.of(context)!.tradeTimelinePayWithin(left),
                                      style: TextStyle(
                                        color: overdue ? Colors.red : Colors.orange,
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                      ],

                      if (tradingId != null &&
                          status == 'banking_transfering' &&
                          (trading['transfer_image'] == null || '${trading['transfer_image']}'.isEmpty)) ...[
                        const SizedBox(height: 12),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: () {
                              final so = _asMap(trading['SellOrder']);
                              final pms = (so['SellOrderPaymentMethods'] as List?) ?? const [];
                              Map<String, dynamic> banking = const {};
                              for (final pm in pms) {
                                final b = _asMap(_asMap(pm)['Banking']);
                                if (b.isNotEmpty) { banking = b; break; }
                              }
                              if (banking.isEmpty) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(AppLocalizations.of(context)!.sellOrderDetailPageUnexpectedResult),
                                    backgroundColor: Colors.orange,
                                  ),
                                );
                                return;
                              }
                              Navigator.of(context).pop();
                              Navigator.of(context).push(MaterialPageRoute(
                                builder: (_) => BankingInfoPage(
                                  bankingInfo: banking,
                                  tradingId: tradingId,
                                  trading: trading,
                                ),
                              ));
                            },
                            icon: const Icon(Icons.account_balance_outlined, size: 18, color: Colors.white),
                            label: Text(AppLocalizations.of(context)!.tradeResumePayment,
                                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF4CAF50),
                              minimumSize: const Size.fromHeight(46),
                            ),
                          ),
                        ),
                      ],

                      if (tradingId != null) ...[
                        const SizedBox(height: 12),
                        SizedBox(
                          width: double.infinity,
                          child: OutlinedButton.icon(
                            onPressed: () {
                              Navigator.of(context).pop();
                              Navigator.of(context).push(MaterialPageRoute(
                                builder: (_) => TradingTimelinePage(tradingId: tradingId),
                              ));
                            },
                            icon: const Icon(Icons.timeline, color: Color(0xFF4CAF50)),
                            label: Text(
                              AppLocalizations.of(context)!.tradeTimelineOpen,
                              style: const TextStyle(color: Color(0xFF4CAF50)),
                            ),
                            style: OutlinedButton.styleFrom(
                              side: const BorderSide(color: Color(0xFF4CAF50), width: 1.4),
                              padding: const EdgeInsets.symmetric(vertical: 14),
                            ),
                          ),
                        ),
                      ],
                      const SizedBox(height: 20),
                    ],
                  ),
                ),
          ),
    );
  }

  int? _minutesLeftToPay(dynamic deadline) {
    final d = DateTime.tryParse(deadline?.toString() ?? '');
    if (d == null) return null;
    final nowVn = DateTime.now().toUtc().add(const Duration(hours: 7));
    return d.toUtc().difference(nowVn).inMinutes;
  }

  Widget _buildDetailRow(String label, String value, {Color? valueColor}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: TextStyle(color: Colors.grey[400], fontSize: 14),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: TextStyle(
                color: valueColor ?? Colors.grey[200],
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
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

  Future<void> _uploadPaymentProof(int tradingId) async {
    Navigator.of(context).pop();

    final picker = ImagePicker();
    final XFile? pickedFile = await picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 80,
    );

    if (pickedFile == null) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyOrdersTabNoImageSelected),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    if (!mounted) return;
    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
          ),
    );

    final success = await TradingFloorService.uploadPaymentProof(
      filePath: pickedFile.path,
      tradingId: tradingId,
    );

    if (!mounted) return;
    Navigator.of(context).pop();

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyOrdersTabUploadProofSuccess),
          backgroundColor: Colors.green,
        ),
      );
      await _loadBuyOrders(page: 1);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyOrdersTabUploadProofFailed),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  void _showComplaintDialog(int tradingId) {
    showDialog(
      context: context,
      builder:
          (context) => AlertDialog(
            insetPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 24,
            ),
            backgroundColor: const Color(0xFF0F2B3E),
            title: Text(
              AppLocalizations.of(context)!.buyOrdersTabComplaintConfirmTitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
              ),
            ),
            content: Text(
              AppLocalizations.of(context)!.buyOrdersTabComplaintConfirmMessage,
              style: TextStyle(color: Colors.grey[300], fontSize: 14),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: _buildComplaintDialogActions(
              context,
              confirmLabel: AppLocalizations.of(context)!.buyOrdersTabContinueButton,
              onConfirm: () {
                Navigator.of(context).pop();
                _showComplaintReasonDialog(tradingId);
              },
            ),
          ),
    );
  }

  void _showComplaintReasonDialog(int tradingId) {
    final TextEditingController reasonController = TextEditingController();

    showDialog(
      context: context,
      builder:
          (context) => AlertDialog(
            insetPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 24,
            ),
            backgroundColor: const Color(0xFF0F2B3E),
            title: Text(
              AppLocalizations.of(context)!.buyOrdersTabComplaintReasonTitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
              ),
            ),
            content: SingleChildScrollView(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.buyOrdersTabComplaintReasonPrompt,
                      style: TextStyle(color: Colors.grey[300], fontSize: 14),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: reasonController,
                      maxLines: 4,
                      style: const TextStyle(color: Colors.white),
                      decoration: InputDecoration(
                        hintText: AppLocalizations.of(context)!.buyOrdersTabComplaintReasonHint,
                        hintStyle: TextStyle(color: Colors.grey[500]),
                        filled: true,
                        fillColor: const Color(0xFF0B2540),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(8),
                          borderSide: BorderSide.none,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: _buildComplaintDialogActions(
              context,
              confirmLabel: AppLocalizations.of(context)!.buyOrdersTabSubmitComplaintButton,
              onConfirm:
                  () => _submitComplaint(tradingId, reasonController.text),
            ),
          ),
    );
  }

  List<Widget> _buildComplaintDialogActions(
    BuildContext dialogContext, {
    required String confirmLabel,
    required VoidCallback onConfirm,
  }) {
    return [
      _buildComplaintDialogButton(
        label: AppLocalizations.of(dialogContext)!.buyOrdersTabCancelButton,
        onPressed: () => Navigator.of(dialogContext).pop(),
        primary: false,
      ),
      _buildComplaintDialogButton(
        label: confirmLabel,
        onPressed: onConfirm,
        primary: true,
      ),
    ];
  }

  Widget _buildComplaintDialogButton({
    required String label,
    required VoidCallback onPressed,
    required bool primary,
  }) {
    final child = FittedBox(
      fit: BoxFit.scaleDown,
      child: Text(
        label,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: TextAlign.center,
      ),
    );

    if (primary) {
      return ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.orange,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(46),
        ),
        child: child,
      );
    }

    return TextButton(
      onPressed: onPressed,
      style: TextButton.styleFrom(
        foregroundColor: Colors.grey[400],
        minimumSize: const Size.fromHeight(46),
      ),
      child: child,
    );
  }

  Future<void> _submitComplaint(int tradingId, String reason) async {
    Navigator.of(context).pop();

    Navigator.of(context).pop();

    if (reason.trim().isEmpty) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyOrdersTabComplaintReasonRequired),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    if (!mounted) return;
    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
          ),
    );

    final success = await TradingFloorService.createComplaint(
      tradingId: tradingId,
      reason: reason,
    );

    if (!mounted) return;
    Navigator.of(context).pop();

    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyOrdersTabComplaintSubmitSuccess),
          backgroundColor: Colors.green,
        ),
      );
      await _loadBuyOrders(page: 1);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyOrdersTabComplaintSubmitFailed),
          backgroundColor: Colors.red,
        ),
      );
    }
  }
}
