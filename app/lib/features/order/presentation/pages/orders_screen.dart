import 'package:flutter/material.dart';
import 'package:iwefarm/models/order.dart';
import 'package:iwefarm/features/order/services/order_service.dart';
import 'package:iwefarm/features/order/presentation/widgets/qr_payment_dialog.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:intl/intl.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );
  List<Order> _orders = [];
  bool _isLoading = true;
  int _currentPage = 1;
  int _totalPages = 1;
  final int _limit = 15;

  @override
  void initState() {
    super.initState();
    _loadOrders();
  }

  Future<void> _loadOrders({bool isLoadMore = false}) async {
    if (isLoadMore && _currentPage >= _totalPages) return;

    if (!isLoadMore) {
      setState(() {
        _isLoading = true;
        _currentPage = 1;
      });
    }

    try {
      final data = await OrderService.getMyOrders(
        page: isLoadMore ? _currentPage + 1 : 1,
        limit: _limit,
      );

      final ordersResponse = OrdersResponse.fromJson(data);

      setState(() {
        if (isLoadMore) {
          _orders.addAll(ordersResponse.orders);
          _currentPage++;
        } else {
          _orders = ordersResponse.orders;
        }
        _totalPages = ordersResponse.pagination.totalPages;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!.ordersScreenLoadError(e),
            ),
          ),
        );
      }
    } finally {
      setState(() {
        _isLoading = false;
      });
      if (isLoadMore) {
        _refreshController.loadComplete();
      }
    }
  }

  void _onRefresh() async {
    await _loadOrders();
    _refreshController.refreshCompleted();
  }

  void _onLoading() async {
    await _loadOrders(isLoadMore: true);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[100],
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.ordersScreenTitle,
        showBackButton: true,
        showNotification: true,
        showCart: true,
      ),
      body:
          _isLoading
              ? const Center(child: CircularProgressIndicator())
              : SmartRefresher(
                controller: _refreshController,
                onRefresh: _onRefresh,
                onLoading: _onLoading,
                enablePullUp: _currentPage < _totalPages,
                child:
                    _orders.isEmpty
                        ? Center(
                          child: Text(
                            AppLocalizations.of(context)!.ordersScreenEmpty,
                          ),
                        )
                        : ListView.builder(
                          itemCount: _orders.length,
                          itemBuilder: (context, index) {
                            final order = _orders[index];
                            return _buildOrderItem(order);
                          },
                        ),
              ),
    );
  }

  Widget _buildOrderItem(Order order) {
    final currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: '₫');
    final items = OrderItem.groupBySource(
      order.orderItems ?? order.items ?? [],
    );
    final hasMultipleItems = items.length > 1;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => _showOrderDetails(order),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            boxShadow: [
              BoxShadow(
                color: Colors.grey.withValues(alpha: 0.1),
                spreadRadius: 1,
                blurRadius: 5,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          Icon(
                            order.type == 'product'
                                ? Icons.shopping_bag
                                : Icons.spa,
                            size: 18,
                            color: Colors.grey[700],
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              order.type == 'product'
                                  ? AppLocalizations.of(
                                    context,
                                  )!.ordersScreenTypePlant
                                  : AppLocalizations.of(
                                    context,
                                  )!.ordersScreenTypeProcessed,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                                color: Colors.grey[700],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    _buildStatusBadge(order.status),
                  ],
                ),
              ),
              if (_hasDeliveryStatus(order))
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
                  child: _buildDeliveryStatusRow(order),
                ),
              const Divider(height: 1),

              if (items.isNotEmpty)
                _buildProductItem(items.first, currencyFormat),

              if (hasMultipleItems)
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        AppLocalizations.of(
                          context,
                        )!.ordersScreenViewMoreItems(items.length - 1),
                        style: TextStyle(fontSize: 13, color: Colors.blue[700]),
                      ),
                      Icon(
                        Icons.keyboard_arrow_down,
                        size: 18,
                        color: Colors.blue[700],
                      ),
                    ],
                  ),
                ),

              const Divider(height: 1),

              Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        AppLocalizations.of(
                          context,
                        )!.ordersScreenItemCount(items.length),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 13, color: Colors.grey[600]),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            AppLocalizations.of(
                              context,
                            )!.ordersScreenTotalLabel,
                            style: TextStyle(
                              fontSize: 13,
                              color: Colors.grey[700],
                            ),
                          ),
                          Flexible(
                            child: Text(
                              currencyFormat.format(order.totalAmount),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.right,
                              style: const TextStyle(
                                fontSize: 15,
                                color: Colors.red,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildProductItem(OrderItem item, NumberFormat currencyFormat) {
    final product = item.processedGinsengProduct ?? item.product;
    final productMap =
        product is Map ? Map<String, dynamic>.from(product) : const {};
    final productName =
        productMap['name']?.toString() ??
        AppLocalizations.of(context)!.ordersScreenProductFallback;
    final productPrice = productMap['price'] ?? 0;
    final images = productMap['images'];
    final imageUrl =
        images is List && images.isNotEmpty ? images.first?.toString() : null;

    final image = Container(
      width: 70,
      height: 70,
      decoration: BoxDecoration(
        color: Colors.grey[200],
        borderRadius: BorderRadius.circular(8),
        image:
            imageUrl != null
                ? DecorationImage(
                  image: NetworkImage(imageUrl),
                  fit: BoxFit.cover,
                )
                : null,
      ),
      child:
          imageUrl == null
              ? Icon(Icons.image, size: 30, color: Colors.grey[400])
              : null,
    );
    final price = Text(
      currencyFormat.format(productPrice),
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      textAlign: TextAlign.right,
      style: TextStyle(fontSize: 14, color: Colors.grey[700]),
    );
    final info = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Text(
                productName,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: 8),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 118),
              child: price,
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          'x${item.quantity}',
          style: TextStyle(fontSize: 12, color: Colors.grey[600]),
        ),
      ],
    );

    return Padding(
      padding: const EdgeInsets.all(12),
      child: LayoutBuilder(
        builder: (context, constraints) {
          final isCompact = constraints.maxWidth < 300;
          if (isCompact) {
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    image,
                    const SizedBox(width: 12),
                    Expanded(child: info),
                  ],
                ),
              ],
            );
          }

          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [image, const SizedBox(width: 12), Expanded(child: info)],
          );
        },
      ),
    );
  }

  Future<void> _showOrderDetails(Order order) async {
    Order detailOrder = order;
    try {
      detailOrder = await OrderService.getOrderDetails(order.id.toString());
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!.ordersScreenDetailLoadError(e),
            ),
          ),
        );
      }
    }

    if (!mounted) return;

    final currencyFormat = NumberFormat.currency(locale: 'vi_VN', symbol: '₫');
    final items = OrderItem.groupBySource(
      detailOrder.orderItems ?? detailOrder.items ?? [],
    );

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder:
          (context) => Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            ),
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(context).size.height * 0.8,
            ),
            child: Column(
              children: [
                Container(
                  margin: const EdgeInsets.symmetric(vertical: 12),
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey[300],
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          AppLocalizations.of(context)!.ordersScreenDetailTitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      IconButton(
                        icon: const Icon(Icons.close),
                        onPressed: () => Navigator.pop(context),
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1),
                if (_hasDeliveryStatus(detailOrder)) ...[
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: _buildDeliveryStatusRow(detailOrder),
                  ),
                  const Divider(height: 1),
                ],
                Expanded(
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: items.length,
                    separatorBuilder:
                        (context, index) => const Divider(height: 24),
                    itemBuilder: (context, index) {
                      return _buildProductItem(items[index], currencyFormat);
                    },
                  ),
                ),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.grey[50],
                    border: Border(top: BorderSide(color: Colors.grey[200]!)),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              AppLocalizations.of(
                                context,
                              )!.ordersScreenGrandTotal,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Flexible(
                            child: Text(
                              currencyFormat.format(detailOrder.totalAmount),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.right,
                              style: const TextStyle(
                                fontSize: 18,
                                color: Colors.red,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                      if ([
                        'pending',
                        'banking_transfering',
                      ].contains('${detailOrder.status}'.toLowerCase())) ...[
                        const SizedBox(height: 12),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: () => _payByBankTransfer(detailOrder),
                            icon: const Icon(Icons.account_balance, size: 18),
                            label: Text(
                              AppLocalizations.of(
                                context,
                              )!.ordersScreenPayNowBankTransfer,
                            ),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF16A249),
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(8),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
    );
  }

  Future<void> _payByBankTransfer(Order order) async {
    if (Navigator.of(context).canPop()) Navigator.of(context).pop();

    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (_) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF16A249)),
          ),
    );

    try {
      final res = await OrderService.payOrder(
        order.id.toString(),
        method: 'vnpay',
      );
      if (!mounted) return;
      Navigator.of(context).pop();

      final data = res['data'];
      if (res['success'] == true && data is Map) {
        await showQrPaymentDialog(
          context,
          Map<String, dynamic>.from(data),
          title: AppLocalizations.of(context)!.ordersScreenBankTransferTitle,
          onTransferred: () => _loadOrders(),
        );
        _loadOrders();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              res['message']?.toString() ??
                  AppLocalizations.of(context)!.ordersScreenPaymentCreateFailed,
            ),
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      if (Navigator.of(context).canPop()) Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.ordersScreenPaymentError(e),
          ),
        ),
      );
    }
  }

  Widget _buildStatusBadge(String status) {
    Color color;
    String text;

    switch (status.toLowerCase()) {
      case 'paid':
        color = Colors.green;
        text = AppLocalizations.of(context)!.ordersScreenStatusPaid;
        break;
      case 'pending':
        color = Colors.orange;
        text = AppLocalizations.of(context)!.ordersScreenStatusPending;
        break;
      case 'cancelled':
        color = Colors.red;
        text = AppLocalizations.of(context)!.ordersScreenStatusCancelled;
        break;
      case 'processing':
        color = Colors.blue;
        text = AppLocalizations.of(context)!.ordersScreenStatusProcessing;
        break;
      default:
        color = Colors.grey;
        text = status;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: color,
          fontSize: 12,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }

  bool _hasDeliveryStatus(Order order) {
    return order.deliveryStatus != null && order.deliveryStatus!.isNotEmpty;
  }

  Color _getDeliveryStatusColor(String? status) {
    switch ((status ?? '').toLowerCase()) {
      case 'preparing':
        return Colors.orange;
      case 'shipping':
        return Colors.blue;
      case 'delivered':
        return Colors.green;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  String _getDeliveryStatusText(String? status) {
    switch ((status ?? '').toLowerCase()) {
      case 'preparing':
        return AppLocalizations.of(context)!.ordersScreenDeliveryPreparing;
      case 'shipping':
        return AppLocalizations.of(context)!.ordersScreenDeliveryShipping;
      case 'delivered':
        return AppLocalizations.of(context)!.ordersScreenDeliveryDelivered;
      case 'cancelled':
        return AppLocalizations.of(context)!.ordersScreenDeliveryCancelled;
      default:
        return AppLocalizations.of(context)!.ordersScreenDeliveryNotUpdated;
    }
  }

  Widget _buildDeliveryStatusRow(Order order) {
    return Row(
      children: [
        Icon(Icons.local_shipping_outlined, size: 18, color: Colors.grey[700]),
        const SizedBox(width: 6),
        Text(
          AppLocalizations.of(context)!.ordersScreenDeliveryLabel,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w500,
            color: Colors.grey[700],
          ),
        ),
        const SizedBox(width: 8),
        Expanded(child: _buildDeliveryStatusBadge(order.deliveryStatus)),
      ],
    );
  }

  Widget _buildDeliveryStatusBadge(String? status) {
    final color = _getDeliveryStatusColor(status);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Text(
        _getDeliveryStatusText(status),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: TextAlign.center,
        style: TextStyle(
          color: color,
          fontSize: 12,
          fontWeight: FontWeight.w500,
        ),
      ),
    );
  }
}
