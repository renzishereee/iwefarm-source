import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';
import 'package:iwefarm/models/order.dart';
import 'package:iwefarm/features/order/presentation/widgets/qr_payment_dialog.dart';
import 'package:iwefarm/features/order/services/order_service.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class OrderSuccessPage extends StatefulWidget {
  final String orderId;
  final VoidCallback? onBackToCart;
  final String? verifiedPin;
  final bool autoPayOnPending;

  const OrderSuccessPage({
    super.key,
    required this.orderId,
    this.onBackToCart,
    this.verifiedPin,
    this.autoPayOnPending = true,
  });

  @override
  State<OrderSuccessPage> createState() => _OrderSuccessPageState();
}

class _OrderSuccessPageState extends State<OrderSuccessPage>
    with WidgetsBindingObserver {
  Order? _order;
  bool _isLoading = true;
  bool _isPaying = false;
  bool _isCancelling = false;
  String? _error;
  final Set<String> _qrTransferredOrderIds = {};
  final Set<String> _autoPaymentAttempted = {};

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _loadOrderDetails();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && mounted && !_isLoading) {
      final order = _order;
      if (order == null || order.status.toLowerCase() == 'pending') {
        _loadOrderDetails();
      }
    }
  }

  double get _totalPlantVat {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(0, (sum, item) => sum + item.plantVat);
  }

  double get _totalCareVat {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(0, (sum, item) => sum + item.careVat);
  }

  double get _totalInsuranceVat {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(0, (sum, item) => sum + item.insuranceVat);
  }

  double get _totalCareFee {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(0, (sum, item) => sum + item.careFee);
  }

  double get _totalInsuranceFee {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(0, (sum, item) => sum + item.insuranceFee);
  }

  double get _campaignDiscount {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(0, (sum, item) {
      final d = (item.unitPrice * item.quantity) - item.totalPrice;
      return sum + (d > 0 ? d : 0);
    });
  }

  double get _grossPlantBase {
    final items = _order?.orderItems ?? _order?.items ?? [];
    return items.fold<double>(
      0,
      (sum, item) => sum + (item.basePrice * item.quantity),
    );
  }

  Future<void> _loadOrderDetails() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final order = await OrderService.getOrderDetails(widget.orderId);

      final prefs = await SharedPreferences.getInstance();
      final currentUserId = prefs.getString('user_id');
      if (currentUserId != null && order.userId.toString() != currentUserId) {
        if (mounted) {
          setState(() {
            _error = AppLocalizations.of(context)!.orderSuccessPageNoPermission;
            _isLoading = false;
          });
        }
        return;
      }

      if (mounted) {
        setState(() {
          _order = order;
          _isLoading = false;
        });

        if (widget.autoPayOnPending &&
            order.status.toLowerCase() == 'pending') {
          final orderIdStr = order.id.toString();
          if (!_autoPaymentAttempted.contains(orderIdStr) &&
              !_qrTransferredOrderIds.contains(orderIdStr)) {
            _autoPaymentAttempted.add(orderIdStr);
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) {
                _payOrder();
              }
            });
          } else {
            print(
              '[OrderSuccess] Auto-payment already attempted or marked as transferred',
            );
          }
        } else {
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _payOrder() async {
    if (_order == null) return;

    bool isPointPayment = false;
    if (_order!.paymentMethodCode == 'point') {
      isPointPayment = true;
    }

    String? verifiedPin = widget.verifiedPin;
    if (isPointPayment && verifiedPin == null) {
      try {
        final pinStatus = await PinService.getPinStatus();
        if (!mounted) return;

        if (pinStatus.data.pinEnabled) {
          bool pinVerified = false;
          int pinAttempts = 0;
          const int maxPinAttempts = 5;

          while (!pinVerified && pinAttempts < maxPinAttempts) {
            if (!context.mounted) return;
            final dialogContext = context;
            final remaining = maxPinAttempts - pinAttempts;
            final pin = await showPinDialog(
              context: dialogContext,
              title: AppLocalizations.of(context)!.orderSuccessPagePinTitle,
              message: AppLocalizations.of(context)!.orderSuccessPagePinMessage(remaining),
              pinLength: AppStrings.pinLength,
              confirmButtonText: AppLocalizations.of(context)!.orderSuccessPagePinConfirm,
            );

            if (pin == null) return;

            pinAttempts++;
            try {
              final isValid = await PinService.verifyPin(pin);
              if (isValid) {
                pinVerified = true;
                verifiedPin = pin;
              } else if (pinAttempts >= maxPinAttempts) {
                if (mounted) {
                  AppUtils.showErrorSnackBar(
                    context,
                    AppLocalizations.of(context)!.orderSuccessPagePinLockedOut,
                  );
                }
              } else {
                if (mounted) {
                  AppUtils.showErrorSnackBar(
                    context,
                    AppLocalizations.of(context)!.orderSuccessPagePinIncorrect(maxPinAttempts - pinAttempts),
                  );
                }
              }
            } catch (e) {
              if (pinAttempts >= maxPinAttempts) {
                if (mounted) {
                  AppUtils.showErrorSnackBar(
                    context,
                    AppLocalizations.of(context)!.orderSuccessPagePinLockedOut,
                  );
                }
              } else if (mounted) {
                AppUtils.showErrorSnackBar(
                  context,
                  AppLocalizations.of(context)!.orderSuccessPagePinIncorrect(maxPinAttempts - pinAttempts),
                );
              }
            }
          }
        }
      } catch (e) {
        log('Error checking PIN status: $e', 'error');
      }
    }

    setState(() {
      _isPaying = true;
    });

    try {
      final result = await OrderService.payOrder(
        _order!.id.toString(),
        pin: verifiedPin,
      );

      if (result['success'] == true) {
        if (result['data'] != null && result['data']['vietqrLink'] != null) {
          final orderIdStr = _order!.id.toString();
          if (!_qrTransferredOrderIds.contains(orderIdStr)) {
            await _showQRPayment(result['data']);
          } else {
            if (mounted) {
              AppUtils.showInfoSnackBar(
                context,
                AppLocalizations.of(context)!.orderSuccessPageThankYouCheck,
              );
            }
          }
        } else {
          if (mounted) {
            AppUtils.showSuccessSnackBar(
              context,
              result['message'] ?? AppLocalizations.of(context)!.orderSuccessPagePaymentSuccess,
            );
          }

        }
        await _loadOrderDetails();
      } else {
        throw Exception(result['message'] ?? AppLocalizations.of(context)!.orderSuccessPagePaymentFailed);
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.orderSuccessPagePaymentFailedDetail(e.toString().replaceAll('Exception: ', '')),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isPaying = false;
        });
      }
    }
  }

  Future<void> _cancelOrder() async {
    if (_order == null) return;

    if (_isCancelling) return;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: _buildCancelOrderConfirmDialog,
    );

    if (confirmed != true) return;
    if (!mounted) return;

    setState(() {
      _isCancelling = true;
    });

    try {
      final result = await OrderService.cancelOrder(_order!.id.toString());

      if (result['success'] == true) {
        if (mounted) {
          AppUtils.showSuccessSnackBar(
            context,
            result['message'] ?? AppLocalizations.of(context)!.orderSuccessPageCancelSuccess,
          );
          await _loadOrderDetails();
        }
      } else {
        throw Exception(result['message'] ?? AppLocalizations.of(context)!.orderSuccessPageCancelFailed);
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.orderSuccessPageCancelFailedDetail(e.toString()));
      }
    } finally {
      if (mounted) {
        setState(() {
          _isCancelling = false;
        });
      }
    }
  }

  Widget _buildCancelOrderConfirmDialog(BuildContext dialogContext) {
    return AlertDialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      title: Text(
        AppLocalizations.of(dialogContext)!.orderSuccessPageCancelTitle,
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
      ),
      content: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: Text(AppLocalizations.of(dialogContext)!.orderSuccessPageCancelConfirm),
      ),
      actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
      actionsOverflowButtonSpacing: 12,
      actions: [
        _buildCancelDialogButton(
          label: AppLocalizations.of(dialogContext)!.orderSuccessPageNo,
          onPressed: () => Navigator.of(dialogContext).pop(false),
          destructive: false,
        ),
        _buildCancelDialogButton(
          label: AppLocalizations.of(dialogContext)!.orderSuccessPageCancelTitle,
          onPressed: () => Navigator.of(dialogContext).pop(true),
          destructive: true,
        ),
      ],
    );
  }

  Widget _buildCancelDialogButton({
    required String label,
    required VoidCallback onPressed,
    required bool destructive,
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

    if (destructive) {
      return ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: Colors.red,
          foregroundColor: Colors.white,
          minimumSize: const Size.fromHeight(48),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          shape: shape,
        ),
        child: child,
      );
    }

    return OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(48),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
        shape: shape,
      ),
      child: child,
    );
  }

  Future<void> _showQRPayment(Map<String, dynamic> paymentData) {
    return showQrPaymentDialog(
      context,
      paymentData,
      onTransferred: () {
        if (_order != null) {
          final id = _order!.id.toString();
          _qrTransferredOrderIds.add(id);
          _autoPaymentAttempted.add(id);
        }
        if (mounted) {
          AppUtils.showInfoSnackBar(
            context,
            AppLocalizations.of(context)!.orderSuccessPageTransferRecorded,
          );
        }
      },
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'pending':
        return Colors.orange;
      case 'paid':
        return Colors.green;
      case 'cancelled':
        return Colors.red;
      case 'pending_payment':
        return Colors.blue;
      default:
        return Colors.grey;
    }
  }

  String _getStatusText(String status) {
    switch (status.toLowerCase()) {
      case 'pending':
        return AppLocalizations.of(context)!.ordersScreenStatusPending;
      case 'paid':
        return AppLocalizations.of(context)!.ordersScreenStatusPaid;
      case 'cancelled':
        return AppLocalizations.of(context)!.ordersScreenStatusCancelled;
      case 'pending_payment':
      case 'processing':
        return AppLocalizations.of(context)!.orderSuccessPageStatusPendingConfirm;
      default:
        return status;
    }
  }

  bool _hasDeliveryStatus(Order order) {
    return order.deliveryStatus != null && order.deliveryStatus!.isNotEmpty;
  }

  bool get _isCancelled => (_order?.status.toLowerCase() ?? '') == 'cancelled';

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

  Widget _buildDeliveryStatusBadge(String? status) {
    final color = _getDeliveryStatusColor(status);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Text(
        AppLocalizations.of(context)!.orderSuccessPageDeliveryBadge(_getDeliveryStatusText(status)),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        textAlign: TextAlign.center,
        style: TextStyle(color: color, fontWeight: FontWeight.w600),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final numberFormat = NumberFormat('#,###', 'vi_VN');
    final showPendingActions =
        !_isLoading &&
        _error == null &&
        _order?.status.toLowerCase() == 'pending';

    return PopScope(
      canPop: false,
      onPopInvoked: (didPop) async {
        if (!didPop) {
          await _handleBackPress();
        }
      },
      child: Scaffold(
        backgroundColor: Colors.grey[50],
        appBar: AppBar(
          title: Text(AppLocalizations.of(context)!.orderSuccessPageTitle),
          backgroundColor: Colors.green,
          foregroundColor: Colors.white,
          elevation: 0,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back),
            onPressed: _handleBackPress,
          ),
        ),
        bottomNavigationBar:
            showPendingActions ? _buildPendingOrderActions() : null,
        body:
            _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.error_outline,
                        size: 64,
                        color: Colors.red[300],
                      ),
                      const SizedBox(height: 16),
                      Text(
                        AppLocalizations.of(context)!.orderSuccessPageError,
                        style: TextStyle(fontSize: 18, color: Colors.red[700]),
                      ),
                      const SizedBox(height: 8),
                      Text(_error!, textAlign: TextAlign.center),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _loadOrderDetails,
                        child: Text(AppLocalizations.of(context)!.orderSuccessPageRetry),
                      ),
                    ],
                  ),
                )
                : _order == null
                ? Center(child: Text(AppLocalizations.of(context)!.orderSuccessPageNotFound))
                : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(24),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.grey.withOpacity(0.1),
                              spreadRadius: 1,
                              blurRadius: 6,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Column(
                          children: [
                            Icon(
                              _isCancelled ? Icons.cancel : Icons.check_circle,
                              size: 64,
                              color: _isCancelled ? Colors.red : Colors.green,
                            ),
                            const SizedBox(height: 16),
                            SizedBox(
                              width: double.infinity,
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Text(
                                  _isCancelled
                                      ? AppLocalizations.of(context)!.orderSuccessPageOrderCancelledHeader
                                      : AppLocalizations.of(context)!.orderSuccessPageOrderPlaced,
                                  maxLines: 1,
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 24,
                                    fontWeight: FontWeight.bold,
                                    color: _isCancelled ? Colors.red : Colors.green,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              AppLocalizations.of(context)!.orderSuccessPageOrderCode(_order!.id.toString()),
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: _getStatusColor(
                                  _order!.status,
                                ).withOpacity(0.1),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: _getStatusColor(
                                    _order!.status,
                                  ).withOpacity(0.3),
                                ),
                              ),
                              child: Text(
                                _getStatusText(_order!.status),
                                style: TextStyle(
                                  color: _getStatusColor(_order!.status),
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                            if (_hasDeliveryStatus(_order!)) ...[
                              const SizedBox(height: 8),
                              _buildDeliveryStatusBadge(_order!.deliveryStatus),
                            ],
                          ],
                        ),
                      ),

                      const SizedBox(height: 24),

                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.grey.withOpacity(0.1),
                              spreadRadius: 1,
                              blurRadius: 6,
                              offset: const Offset(0, 2),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLocalizations.of(context)!.orderSuccessPageOrderInfo,
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 16),

                            _buildInfoRow(
                              AppLocalizations.of(context)!.orderSuccessPageCustomer,
                              _order!.customerName ?? '',
                            ),
                            _buildInfoRow(
                              AppLocalizations.of(context)!.orderSuccessPagePhone,
                              _order!.customerPhone ?? '',
                            ),
                            if (_order!.customerEmail != null &&
                                _order!.customerEmail!.isNotEmpty)
                              _buildInfoRow(AppLocalizations.of(context)!.orderSuccessPageEmail, _order!.customerEmail!),
                            _buildInfoRow(
                              AppLocalizations.of(context)!.orderSuccessPageShippingAddress,
                              _shippingAddressText(_order!),
                            ),
                            if (_hasDeliveryStatus(_order!))
                              _buildInfoRow(
                                AppLocalizations.of(context)!.orderSuccessPageDeliveryStatus,
                                _getDeliveryStatusText(_order!.deliveryStatus),
                              ),
                            _buildInfoRow(
                              AppLocalizations.of(context)!.orderSuccessPageShippingFee,
                              '${numberFormat.format(_order!.shippingFee)} VND',
                            ),
                            if (_order!.note != null &&
                                _order!.note!.isNotEmpty)
                              _buildInfoRow(AppLocalizations.of(context)!.orderSuccessPageNote, _order!.note!),
                            _buildInfoRow(
                              AppLocalizations.of(context)!.orderSuccessPageOrderDate,
                              _order!.createdAt != null
                                  ? DateFormat(
                                    'dd/MM/yyyy HH:mm',
                                  ).format(_order!.createdAt!)
                                  : AppLocalizations.of(context)!.orderSuccessPageUnknown,
                            ),

                            const SizedBox(height: 16),
                            const Divider(),
                            const SizedBox(height: 16),

                            Text(
                              AppLocalizations.of(context)!.orderSuccessPageProductsOrdered,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            const SizedBox(height: 12),

                            ...OrderItem.groupBySource(
                              _order!.orderItems ?? _order!.items ?? [],
                            ).map((item) => _buildOrderItem(item, numberFormat)),

                            const SizedBox(height: 16),
                            const Divider(),
                            const SizedBox(height: 8),

                            _buildInfoRow(
                              AppLocalizations.of(context)!.orderSuccessPageSubtotal,
                              '${numberFormat.format(_grossPlantBase)} VND',
                            ),
                            if (_totalPlantVat > 0)
                              _buildInfoRow(
                                _order?.type == 'processed_ginseng'
                                    ? AppLocalizations.of(context)!.orderSuccessPageVatProduct(AppContent.get('vat_service_percent', '8'))
                                    : AppLocalizations.of(context)!.orderSuccessPageVatPlant(AppContent.get('vat_plant_percent', '5')),
                                '${numberFormat.format(_totalPlantVat)} VND',
                              ),
                            if (_totalCareFee > 0)
                              _buildInfoRow(
                                '${AppContent.get('fee_care_label', AppLocalizations.of(context)!.orderSuccessPageFeeCareLabel)}:',
                                '${numberFormat.format(_totalCareFee)} VND',
                              ),
                            if (_totalCareVat > 0)
                              _buildInfoRow(
                                '${AppContent.get('fee_care_vat_label', AppLocalizations.of(context)!.orderSuccessPageFeeCareVatLabel)}:',
                                '${numberFormat.format(_totalCareVat)} VND',
                              ),
                            if (_totalInsuranceFee > 0)
                              _buildInfoRow(
                                '${AppContent.get('fee_protection_label', AppLocalizations.of(context)!.orderSuccessPageFeeProtectionLabel)}:',
                                '${numberFormat.format(_totalInsuranceFee)} VND',
                              ),
                            if (_totalInsuranceVat > 0)
                              _buildInfoRow(
                                '${AppContent.get('fee_protection_vat_label', AppLocalizations.of(context)!.orderSuccessPageFeeProtectionVatLabel)}:',
                                '${numberFormat.format(_totalInsuranceVat)} VND',
                              ),
                            if (_campaignDiscount > 0)
                              _buildInfoRow(
                                AppLocalizations.of(context)!.orderSuccessPageCampaignDiscount,
                                '-${numberFormat.format(_campaignDiscount)} VND',
                              ),
                            const SizedBox(height: 8),

                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Expanded(
                                  child: Text(
                                    AppLocalizations.of(context)!.orderSuccessPageTotal,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Flexible(
                                  child: Text(
                                    '${numberFormat.format(_order!.totalAmount)} VND',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    textAlign: TextAlign.right,
                                    style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.bold,
                                      color: Colors.green,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 32),

                      if (_order!.status.toLowerCase() == 'cancelled') ...[
                        Center(
                          child: Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Colors.red.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: Colors.red.withOpacity(0.3),
                              ),
                            ),
                            child: Text(
                              AppLocalizations.of(context)!.orderSuccessPageOrderCancelled,
                              style: TextStyle(
                                color: Colors.red,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ] else if (_order!.status.toLowerCase() == 'paid') ...[
                        Center(
                          child: Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Colors.green.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: Colors.green.withOpacity(0.3),
                              ),
                            ),
                            child: Text(
                              AppLocalizations.of(context)!.orderSuccessPageOrderPaid,
                              style: TextStyle(
                                color: Colors.green,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ] else if (_order!.status.toLowerCase() ==
                          'pending_payment') ...[
                        Center(
                          child: Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Colors.blue.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: Colors.blue.withOpacity(0.3),
                              ),
                            ),
                            child: Text(
                              AppLocalizations.of(context)!.orderSuccessPagePendingAdminConfirm,
                              style: TextStyle(
                                color: Colors.blue,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                      ],

                      const SizedBox(height: 24),
                    ],
                  ),
                ),
      ),
    );
  }

  Widget _buildPendingOrderActions() {
    final disablePayment = _isPaying || _isCancelling;

    return SafeArea(
      top: false,
      child: Material(
        color: Colors.white,
        elevation: 12,
        child: LayoutBuilder(
          builder: (context, constraints) {
            final textScale = MediaQuery.textScalerOf(context).scale(1);
            final horizontalMinWidth = textScale > 1.15 ? 520.0 : 440.0;
            final useHorizontalActions =
                constraints.maxWidth >= horizontalMinWidth;
            final payButton = _buildPendingActionButton(
              label: AppLocalizations.of(context)!.orderSuccessPagePay,
              isLoading: _isPaying,
              onPressed: disablePayment ? null : _payOrder,
              backgroundColor: Colors.green,
              foregroundColor: Colors.white,
            );
            final cancelButton = _buildPendingActionButton(
              label: AppLocalizations.of(context)!.orderSuccessPageCancelTitle,
              isLoading: _isCancelling,
              onPressed: disablePayment ? null : _cancelOrder,
              backgroundColor: Colors.white,
              foregroundColor: Colors.red,
              borderColor: Colors.red,
            );

            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    margin: const EdgeInsets.only(bottom: 12),
                    decoration: BoxDecoration(
                      color: Colors.orange.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: Colors.orange.withValues(alpha: 0.3),
                      ),
                    ),
                    child: Text(
                      AppLocalizations.of(context)!.orderSuccessPagePayTodayWarning,
                      style: TextStyle(
                        fontSize: 13,
                        color: Colors.deepOrange,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                  if (useHorizontalActions)
                    Row(
                      children: [
                        Expanded(child: cancelButton),
                        const SizedBox(width: 12),
                        Expanded(child: payButton),
                      ],
                    )
                  else ...[
                    payButton,
                    const SizedBox(height: 10),
                    cancelButton,
                  ],
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _buildPendingActionButton({
    required String label,
    required bool isLoading,
    required VoidCallback? onPressed,
    required Color backgroundColor,
    required Color foregroundColor,
    Color? borderColor,
  }) {
    final child = SizedBox(
      width: double.infinity,
      child: Center(
        child:
            isLoading
                ? SizedBox(
                  height: 20,
                  width: 20,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    valueColor: AlwaysStoppedAnimation<Color>(foregroundColor),
                  ),
                )
                : Text(
                  label,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                  ),
                ),
      ),
    );

    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(8),
    );

    return SizedBox(
      width: double.infinity,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 52),
        child:
            borderColor == null
                ? ElevatedButton(
                  onPressed: onPressed,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: backgroundColor,
                    foregroundColor: foregroundColor,
                    minimumSize: const Size.fromHeight(52),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 14,
                    ),
                    shape: shape,
                  ),
                  child: child,
                )
                : OutlinedButton(
                  onPressed: onPressed,
                  style: OutlinedButton.styleFrom(
                    backgroundColor: backgroundColor,
                    foregroundColor: foregroundColor,
                    side: BorderSide(color: borderColor),
                    minimumSize: const Size.fromHeight(52),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 14,
                    ),
                    shape: shape,
                  ),
                  child: child,
                ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Text(
              label,
              style: const TextStyle(
                fontWeight: FontWeight.w500,
                color: Colors.grey,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }

  String _shippingAddressText(Order order) {
    final address = order.shippingAddress?.trim() ?? '';
    if (address == 'Nhận trực tiếp tại vườn' ||
        (address.isEmpty && order.type == 'product')) {
      return AppLocalizations.of(context)!.orderSuccessPagePickupAtFarm;
    }
    return address.isNotEmpty ? address : '-';
  }

  Widget _buildOrderItem(OrderItem item, NumberFormat numberFormat) {
    final product = item.product ?? item.processedGinsengProduct;
    if (product == null) return const SizedBox();

    final productMap =
        product is Map ? Map<String, dynamic>.from(product) : const {};
    final rawImages = productMap['images'];
    final images = rawImages is List ? rawImages : const [];
    final nameVi = productMap['name']?.toString() ?? 'Unknown Product';
    final nameEn = productMap['name_en']?.toString();
    final name = (LanguageCubit.currentLanguageCode == 'en' &&
            nameEn != null &&
            nameEn.trim().isNotEmpty)
        ? nameEn
        : nameVi;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey[200]!),
      ),
      child: Row(
        children: [
          Container(
            width: 60,
            height: 60,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(6),
              color: Colors.grey[200],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(6),
              child:
                  images.isNotEmpty
                      ? Image.network(
                        images.first.toString(),
                        fit: BoxFit.cover,
                        errorBuilder:
                            (context, error, stackTrace) =>
                                Icon(Icons.image, color: Colors.grey[400]),
                      )
                      : Icon(Icons.image, color: Colors.grey[400]),
            ),
          ),
          const SizedBox(width: 12),

          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  name,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  AppLocalizations.of(context)!.orderSuccessPageUnitPrice(numberFormat.format(item.basePrice)),
                  style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                ),
                const SizedBox(height: 4),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        AppLocalizations.of(context)!.plantPreOrderPageQuantity(item.quantity),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Text(
                        '${numberFormat.format(item.basePrice * item.quantity)} VND',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.end,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: Colors.green,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _handleBackPress() async {
    final navigator = Navigator.of(context);
    if (navigator.canPop()) {
      navigator.popUntil((route) => route.isFirst);
    } else {
      navigator.pushNamedAndRemoveUntil('/main', (route) => false);
    }

    if (widget.onBackToCart != null) {
      widget.onBackToCart!();
    }
  }
}
