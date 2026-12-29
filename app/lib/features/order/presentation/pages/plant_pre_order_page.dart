import 'package:flutter/material.dart';
import 'package:iwefarm/models/models.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'package:iwefarm/features/order/presentation/widgets/qr_payment_dialog.dart';
import 'package:iwefarm/features/order/services/order_service.dart';
import 'package:iwefarm/features/order/services/payment_method_service.dart';
import 'package:iwefarm/features/order/presentation/pages/order_success_page.dart';
import 'package:iwefarm/features/order/presentation/widgets/order_terms_confirmation.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/features/profile/services/wallet_service.dart';
import 'package:iwefarm/features/dashboard/services/campaign_service.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ProductPreOrderPage extends StatefulWidget {
  final Product product;
  final int quantity;
  final int? selectedCareFeeOptionId;
  final int? selectedInsuranceFeeOptionId;
  final bool freeTreeCampaign;

  const ProductPreOrderPage({
    super.key,
    required this.product,
    required this.quantity,
    this.selectedCareFeeOptionId,
    this.selectedInsuranceFeeOptionId,
    this.freeTreeCampaign = false,
  });

  @override
  State<ProductPreOrderPage> createState() => _ProductPreOrderPageState();
}

class _ProductPreOrderPageState extends State<ProductPreOrderPage> {
  bool _isLoading = false;
  List<PaymentMethod> _paymentMethods = [];
  PaymentMethod? _selectedPaymentMethod;
  bool _loadingPaymentMethods = false;
  double? _walletBalance;
  bool _navigatedAfterSubmit = false;

  int? _selectedCareFeeOptionId;
  int? _selectedInsuranceFeeOptionId;

  bool _isConfirmed = false;

  bool _autoFreeTreeEligible = false;

  bool get _freeTreeApplied => widget.freeTreeCampaign || _autoFreeTreeEligible;

  @override
  void initState() {
    super.initState();
    _selectedCareFeeOptionId = widget.selectedCareFeeOptionId;
    _selectedInsuranceFeeOptionId = widget.selectedInsuranceFeeOptionId;
    _loadPaymentMethods();
    _checkAutoFreeTreeEligibility();
  }

  Future<void> _checkAutoFreeTreeEligibility() async {
    if (widget.freeTreeCampaign || widget.product.age != 1) return;
    try {
      final campaign =
          await CampaignService.fetchFirstVerifiedFreeTreeCampaign();
      if (mounted && campaign?.eligible == true) {
        setState(() {
          _autoFreeTreeEligible = true;
          _selectedPaymentMethod = _defaultPaymentMethod(
            _paymentMethods,
            _walletBalance,
          );
        });
      }
    } catch (e) {
      log('Failed to check free-tree eligibility: $e', 'warn');
    }
  }

  PaymentMethod? _fallbackPaymentMethod() {
    for (final method in _paymentMethods) {
      if (method.code != 'point') return method;
    }
    return null;
  }

  PaymentMethod? _defaultPaymentMethod(
    List<PaymentMethod> methods,
    double? walletBalance,
  ) {
    if (methods.isEmpty) return null;
    if (walletBalance != null && walletBalance < _totalAmount) {
      for (final method in methods) {
        if (method.code != 'point') return method;
      }
    }
    return methods.first;
  }

  bool get _isPointPaymentUnavailable {
    return _walletBalance != null && _walletBalance! < _totalAmount;
  }

  Future<double?> _fetchWalletBalance() async {
    final wallet = await WalletService.fetchMyWallet();
    return wallet?.balanceAsDouble;
  }

  void _syncPaymentMethodSelection() {
    if (_selectedPaymentMethod?.code != 'point') return;
    if (_walletBalance == null || !_isPointPaymentUnavailable) return;

    final fallback = _fallbackPaymentMethod();
    if (fallback == null) return;

    setState(() {
      _selectedPaymentMethod = fallback;
    });

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.plantPreOrderPageInsufficientPointsSwitched(fallback.displayName),
      );
    });
  }

  Future<void> _loadPaymentMethods() async {
    setState(() {
      _loadingPaymentMethods = true;
    });

    try {
      final methods = await PaymentMethodService.getPaymentMethods();
      final filtered = methods.where((m) => m.code != 'cod').toList();
      double? walletBalance;
      if (filtered.any((method) => method.code == 'point')) {
        walletBalance = await _fetchWalletBalance();
      }
      if (mounted) {
        setState(() {
          _paymentMethods = filtered;
          _walletBalance = walletBalance;
          _selectedPaymentMethod = _defaultPaymentMethod(
            filtered,
            walletBalance,
          );
        });
        _syncPaymentMethodSelection();
        if (_selectedPaymentMethod != null &&
            _selectedPaymentMethod!.code == 'point' &&
            _walletBalance == null) {
          setState(() {});
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppLocalizations.of(context)!.plantPreOrderPageLoadPaymentMethodsError(e.toString()))),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _loadingPaymentMethods = false;
        });
      }
    }
  }

  bool get _isDynamicPricing => widget.product.hasDynamicPricing;

  double get _unitBasePrice => widget.product.effectivePrice.toDouble();

  double get _careFee {
    if (_isDynamicPricing) {
      return (widget.product.dynamicCareFee ?? 0).toDouble();
    }
    if (_selectedCareFeeOptionId != null && widget.product.feeOptions != null) {
      final option = widget.product.feeOptions!.careFees.firstWhere(
        (option) => option.id == _selectedCareFeeOptionId,
        orElse:
            () => FeeOption(
              id: 0,
              age: 0,
              feeType: '',
              years: 0,
              price: 0,
              discountPercent: '0',
              isActive: false,
            ),
      );
      return option.price.toDouble();
    }
    return 0;
  }

  double get _insuranceFee {
    if (_isDynamicPricing) {
      return (widget.product.dynamicGuaranteeFee ?? 0).toDouble();
    }
    if (_selectedInsuranceFeeOptionId != null &&
        widget.product.feeOptions != null) {
      final option = widget.product.feeOptions!.insuranceFees.firstWhere(
        (option) => option.id == _selectedInsuranceFeeOptionId,
        orElse:
            () => FeeOption(
              id: 0,
              age: 0,
              feeType: '',
              years: 0,
              price: 0,
              discountPercent: '0',
              isActive: false,
            ),
      );
      return option.price.toDouble();
    }
    return 0;
  }

  double get _subtotal {
    return (_unitBasePrice + _careFee + _insuranceFee) * widget.quantity;
  }

  double get _campaignDiscount {
    if (!_freeTreeApplied) return 0;
    return _unitBasePrice < _subtotal ? _unitBasePrice : _subtotal;
  }

  double get _totalAmount {
    return _subtotalAfterDiscount + _vatAmount;
  }

  double get _subtotalAfterDiscount {
    return (_subtotal - _campaignDiscount).clamp(0, double.infinity).toDouble();
  }

  double get _plantVatRate =>
      (double.tryParse(AppContent.get('vat_plant_percent', '5')) ?? 5) / 100;

  double get _serviceVatRate =>
      (double.tryParse(AppContent.get('vat_care_protection_percent', '10')) ?? 10) / 100;

  double get _vatAmount {
    return _plantVatAmount + _careVatAmount + _insuranceVatAmount;
  }

  double get _plantVatAmount {
    if (_campaignDiscount > 0) {
      final taxable = (_unitBasePrice * widget.quantity - _campaignDiscount)
          .clamp(0, double.infinity);
      return (taxable * _plantVatRate).roundToDouble();
    }
    return (_unitBasePrice * _plantVatRate).roundToDouble() * widget.quantity;
  }

  double get _careVatAmount {
    return (_careFee * _serviceVatRate).roundToDouble() * widget.quantity;
  }

  double get _insuranceVatAmount {
    return (_insuranceFee * _serviceVatRate).roundToDouble() * widget.quantity;
  }

  Future<void> _submitOrder() async {
    if (_isLoading) return;

    if (!_isConfirmed) {
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.plantPreOrderPageMustAgreeContract,
      );
      return;
    }

    if (_selectedPaymentMethod == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppLocalizations.of(context)!.plantPreOrderPageSelectPaymentMethod)),
      );
      return;
    }

    if (_selectedPaymentMethod!.code == 'point' && _isPointPaymentUnavailable) {
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.plantPreOrderPageInsufficientPointsChooseOther,
      );
      return;
    }

    _isLoading = true;

    try {
      bool isPointPayment = _selectedPaymentMethod!.code == 'point';
      String? verifiedPin;

      if (isPointPayment) {
        try {
          final pinStatus = await PinService.getPinStatus();
          if (!mounted) return;
          final dialogContext = context;

          if (pinStatus.data.pinEnabled) {
            bool pinVerified = false;

            while (!pinVerified && dialogContext.mounted) {
              if (!dialogContext.mounted) return;
              final pin = await showPinDialog(
                context: dialogContext,
                title: AppLocalizations.of(dialogContext)!.plantPreOrderPagePinDialogTitle,
                message: AppLocalizations.of(dialogContext)!.plantPreOrderPagePinDialogMessage,
                pinLength: AppStrings.pinLength,
                confirmButtonText: AppLocalizations.of(dialogContext)!.plantPreOrderPageConfirm,
              );

              if (pin == null) {
                _isLoading = false;
                return;
              }

              try {
                final isValid = await PinService.verifyPin(pin);
                if (isValid) {
                  pinVerified = true;
                  verifiedPin = pin;
                } else {
                  if (mounted) {
                    AppUtils.showErrorSnackBar(
                      context,
                      AppLocalizations.of(context)!.plantPreOrderPageIncorrectPin,
                    );
                  }
                }
              } catch (e) {
                if (mounted) {
                  AppUtils.showErrorSnackBar(
                    context,
                    AppLocalizations.of(context)!.plantPreOrderPageIncorrectPin,
                  );
                }
              }
            }
          }
        } catch (e) {
          log('Error checking PIN status: $e', 'error');
          if (mounted) {
            AppUtils.showErrorSnackBar(
              context,
              AppLocalizations.of(context)!.plantPreOrderPagePinVerifyFailed,
            );
            _isLoading = false;
          }
          return;
        }
      }

      final order = await OrderService.createOrderFromProduct(
        productId: widget.product.id,
        quantity: widget.quantity,
        paymentMethodId: _selectedPaymentMethod!.id,
        careFeeOptionId: _selectedCareFeeOptionId,
        insuranceFeeOptionId: _selectedInsuranceFeeOptionId,
        termsAccepted: _isConfirmed,
      );

      if (!mounted) return;

      final paymentResult = await OrderService.payOrder(
        order.id.toString(),
        pin: verifiedPin,
      );

      if (!mounted) return;

      if (paymentResult['success'] == true) {
        if (paymentResult['data'] != null &&
            paymentResult['data']['vietqrLink'] != null) {
          await _showQRPayment(paymentResult['data']);

          if (!mounted) return;

          _navigatedAfterSubmit = true;
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder:
                  (context) => OrderSuccessPage(
                    orderId: order.id.toString(),
                    onBackToCart: null,
                    autoPayOnPending: false,
                  ),
            ),
          );
          return;
        } else {
          _navigatedAfterSubmit = true;
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder:
                  (context) => OrderSuccessPage(
                    orderId: order.id.toString(),
                    onBackToCart: null,
                    autoPayOnPending: false,
                  ),
            ),
          );
          return;
        }
      } else {
        throw Exception(paymentResult['message'] ?? AppLocalizations.of(context)!.plantPreOrderPagePaymentFailed);
      }
    } catch (e) {
      log('Lỗi khi đặt hàng: $e', 'error');
      if (mounted) {
        final raw = e.toString();
        final cleaned = raw.replaceFirst(
          RegExp(r'^(Exception:|Error:)\s*'),
          '',
        );
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.plantPreOrderPageOrderError(cleaned));
      }
    } finally {
      if (mounted && !_navigatedAfterSubmit) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _showQRPayment(Map<String, dynamic> paymentData) async {
    return showQrPaymentDialog(context, paymentData);
  }

  @override
  Widget build(BuildContext context) {
    final numberFormat = NumberFormat('#,###', 'vi_VN');

    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.freeTreeCampaign ? AppLocalizations.of(context)!.plantPreOrderPageTitleReceiveTree : AppLocalizations.of(context)!.plantPreOrderPageTitlePurchase,
        ),
        backgroundColor: Colors.green,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                boxShadow: [
                  BoxShadow(
                    color: Colors.grey.withValues(alpha: 0.1),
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
                    AppLocalizations.of(context)!.plantPreOrderPageProductInfo,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 80,
                        height: 80,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(8),
                          image:
                              widget.product.images.isNotEmpty
                                  ? DecorationImage(
                                    image: NetworkImage(
                                      widget.product.images.first,
                                    ),
                                    fit: BoxFit.cover,
                                  )
                                  : null,
                        ),
                        child:
                            widget.product.images.isEmpty
                                ? const Icon(
                                  Icons.image,
                                  size: 40,
                                  color: Colors.grey,
                                )
                                : null,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              widget.product.displayName,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              AppLocalizations.of(context)!.plantPreOrderPageQuantity(widget.quantity),
                              style: TextStyle(
                                fontSize: 14,
                                color: Colors.grey[600],
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              widget.freeTreeCampaign
                                  ? AppLocalizations.of(context)!.plantPreOrderPageGiftedTreePrice
                                  : '${numberFormat.format(widget.product.effectivePrice)} VND',
                              style: TextStyle(
                                fontSize: 14,
                                color:
                                    widget.freeTreeCampaign
                                        ? Colors.green.shade700
                                        : Colors.grey[600],
                                fontWeight:
                                    widget.freeTreeCampaign
                                        ? FontWeight.w600
                                        : FontWeight.normal,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 12),
                  if (_plantVatAmount > 0)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: _buildSummaryAmountRow(
                        label: AppLocalizations.of(context)!.plantPreOrderPageVatPlant(AppContent.get('vat_plant_percent', '5')),
                        value: '${numberFormat.format(_plantVatAmount)} VND',
                        valueColor: Colors.grey,
                      ),
                    ),

                  const Divider(),

                  if (_careFee > 0) ...[
                    _buildSummaryAmountRow(
                      icon: Icons.spa,
                      iconColor: Colors.orange.shade600,
                      label: '${AppContent.get('fee_care_label', AppLocalizations.of(context)!.plantPreOrderPageFeeCareLabel)}:',
                      value:
                          '${numberFormat.format(_careFee * widget.quantity)} VND',
                      valueColor: Colors.orange.shade600,
                    ),
                    if (_careVatAmount > 0) ...[
                      const SizedBox(height: 4),
                      _buildSummaryAmountRow(
                        label: '${AppContent.get('fee_care_vat_label', AppLocalizations.of(context)!.plantPreOrderPageFeeCareVatLabel)} (10%):',
                        value: '${numberFormat.format(_careVatAmount)} VND',
                        valueColor: Colors.grey,
                      ),
                    ],
                    const SizedBox(height: 8),
                  ],

                  if (_insuranceFee > 0) ...[
                    _buildSummaryAmountRow(
                      icon: Icons.shield,
                      iconColor: Colors.blue.shade600,
                      label: '${AppContent.get('fee_protection_label', AppLocalizations.of(context)!.plantPreOrderPageFeeProtectionLabel)}:',
                      value:
                          '${numberFormat.format(_insuranceFee * widget.quantity)} VND',
                      valueColor: Colors.blue.shade600,
                    ),
                    if (_insuranceVatAmount > 0) ...[
                      const SizedBox(height: 4),
                      _buildSummaryAmountRow(
                        label: '${AppContent.get('fee_protection_vat_label', AppLocalizations.of(context)!.plantPreOrderPageFeeProtectionVatLabel)} (10%):',
                        value:
                            '${numberFormat.format(_insuranceVatAmount)} VND',
                        valueColor: Colors.grey,
                      ),
                    ],
                    const SizedBox(height: 8),
                  ],

                  if (_freeTreeApplied && _campaignDiscount > 0) ...[
                    _buildSummaryAmountRow(
                      icon: Icons.card_giftcard,
                      iconColor: Colors.green.shade700,
                      label: AppLocalizations.of(context)!.plantPreOrderPageGinsengDiscount,
                      value: '-${numberFormat.format(_campaignDiscount)} VND',
                      valueColor: Colors.green.shade700,
                    ),
                    const SizedBox(height: 8),
                  ],

                  const Divider(),

                  _buildSummaryAmountRow(
                    label: AppLocalizations.of(context)!.plantPreOrderPageTotal,
                    value: '${numberFormat.format(_totalAmount)} VND',
                    valueColor: const Color(0xFF4CAF50),
                    isTotal: true,
                  ),
                ],
              ),
            ),

            const SizedBox(height: 24),

            if (!_isDynamicPricing && widget.product.feeOptions != null) ...[
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.grey.withValues(alpha: 0.1),
                      spreadRadius: 1,
                      blurRadius: 6,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          AppLocalizations.of(context)!.plantPreOrderPageSelectedFeePackages,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        TextButton.icon(
                          onPressed: () => _showFeeSelectionDialog(),
                          icon: const Icon(Icons.edit, size: 18),
                          label: Text(AppLocalizations.of(context)!.plantPreOrderPageChange),
                          style: TextButton.styleFrom(
                            foregroundColor: Colors.green,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 8,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    if (_selectedCareFeeOptionId != null) ...[
                      _buildSelectedFeeItem(
                        icon: Icons.spa,
                        color: Colors.orange.shade600,
                        title: AppLocalizations.of(context)!.plantPreOrderPageCarePackage,
                        fee: _getCareFeeOption(),
                        numberFormat: numberFormat,
                      ),
                      const SizedBox(height: 8),
                    ],

                    if (_selectedInsuranceFeeOptionId != null) ...[
                      _buildSelectedFeeItem(
                        icon: Icons.shield,
                        color: Colors.blue.shade600,
                        title: AppLocalizations.of(context)!.plantPreOrderPageProtectionPackage,
                        fee: _getInsuranceFeeOption(),
                        numberFormat: numberFormat,
                      ),
                    ],

                    if (_selectedCareFeeOptionId == null &&
                        _selectedInsuranceFeeOptionId == null)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Text(
                          AppLocalizations.of(context)!.plantPreOrderPageNoFeePackageSelected,
                          style: TextStyle(
                            color: Colors.grey[600],
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
            ],

            Text(
              AppLocalizations.of(context)!.plantPreOrderPagePaymentMethod,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                border: Border.all(color: Colors.grey.shade400),
                borderRadius: BorderRadius.circular(4),
              ),
              child:
                  _loadingPaymentMethods
                      ? const Center(
                        child: Padding(
                          padding: EdgeInsets.all(16),
                          child: CircularProgressIndicator(),
                        ),
                      )
                      : _paymentMethods.isEmpty
                      ? Padding(
                        padding: const EdgeInsets.all(16),
                        child: Text(
                          AppLocalizations.of(context)!.plantPreOrderPageNoPaymentMethod,
                          style: const TextStyle(color: Colors.grey),
                        ),
                      )
                      : DropdownButtonHideUnderline(
                        child: DropdownButton<PaymentMethod>(
                          value: _selectedPaymentMethod,
                          isExpanded: true,
                          hint: Text(AppLocalizations.of(context)!.plantPreOrderPageSelectPaymentMethodHint),
                          items:
                              _paymentMethods.map((method) {
                                final isPointMethod = method.code == 'point';
                                final isPointDisabled =
                                    isPointMethod && _isPointPaymentUnavailable;
                                return DropdownMenuItem<PaymentMethod>(
                                  value: method,
                                  enabled: !isPointDisabled,
                                  child: Row(
                                    children: [
                                      Icon(
                                        method.name.toLowerCase().contains(
                                              'momo',
                                            )
                                            ? Icons.phone_android
                                            : method.name
                                                .toLowerCase()
                                                .contains('zalopay')
                                            ? Icons.account_balance_wallet
                                            : method.name
                                                .toLowerCase()
                                                .contains('bank')
                                            ? Icons.account_balance
                                            : Icons.payment,
                                        color: Colors.green,
                                        size: 20,
                                      ),
                                      const SizedBox(width: 8),
                                      Expanded(
                                        child: Text(
                                          method.displayName,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                      if (isPointDisabled) ...[
                                        const SizedBox(width: 8),
                                        Text(
                                          AppLocalizations.of(context)!.plantPreOrderPageNotEnoughPoints,
                                          style: TextStyle(
                                            color: Colors.red.shade600,
                                            fontSize: 12,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                );
                              }).toList(),
                          onChanged: (PaymentMethod? selected) {
                            if (selected == null) return;
                            if (selected.code == 'point' &&
                                _isPointPaymentUnavailable) {
                              final fallback = _fallbackPaymentMethod();
                              if (fallback != null) {
                                setState(() {
                                  _selectedPaymentMethod = fallback;
                                });
                                AppUtils.showInfoSnackBar(
                                  context,
                                  AppLocalizations.of(context)!.plantPreOrderPageInsufficientPointsSwitched(fallback.displayName),
                                );
                              } else {
                                AppUtils.showInfoSnackBar(
                                  context,
                                  AppLocalizations.of(context)!.plantPreOrderPageInsufficientPointsForOrder,
                                );
                              }
                              return;
                            }
                            setState(() {
                              _selectedPaymentMethod = selected;
                            });
                          },
                        ),
                      ),
            ),

            if (_selectedPaymentMethod?.code == 'point' &&
                _isPointPaymentUnavailable) ...[
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.red.shade50,
                  border: Border.all(color: Colors.red.shade200),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      Icons.warning_amber_rounded,
                      size: 18,
                      color: Colors.red.shade700,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        AppLocalizations.of(context)!.plantPreOrderPagePointBalanceInsufficientWarning,
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],

            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.orange.shade50,
                border: Border.all(color: Colors.orange.shade200),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.schedule, size: 18, color: Colors.orange.shade700),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      AppLocalizations.of(context)!.plantPreOrderPagePayWithinDay,
                      style: TextStyle(
                        color: Colors.orange.shade900,
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            if (_selectedPaymentMethod != null &&
                _selectedPaymentMethod!.code == 'point') ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: Colors.grey.shade50,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.plantPreOrderPageCurrentWalletBalance,
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    Text(
                      _walletBalance != null
                          ? '${numberFormat.format((_walletBalance ?? 0).round())} VND'
                          : AppLocalizations.of(context)!.plantPreOrderPageLoading,
                      style: TextStyle(
                        color: Colors.grey.shade700,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              if (_isPointPaymentUnavailable) ...[
                const SizedBox(height: 8),
                Text(
                  AppLocalizations.of(context)!.plantPreOrderPageBalanceInsufficientForOrder,
                  style: TextStyle(
                    color: Colors.red.shade700,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ],

            const SizedBox(height: 24),

            OrderTermsConfirmation(
              confirmed: _isConfirmed,
              onChanged: (value) {
                setState(() {
                  _isConfirmed = value;
                });
              },
            ),

            const SizedBox(height: 24),

            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: _isLoading ? null : _submitOrder,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4CAF50),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                child:
                    _isLoading
                        ? const CircularProgressIndicator(color: Colors.white)
                        : Text(
                          widget.freeTreeCampaign ? AppLocalizations.of(context)!.plantPreOrderPageReceiveTreeButton : AppLocalizations.of(context)!.plantPreOrderPagePayButton,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
              ),
            ),

            const SizedBox(height: 16),

            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.blue.shade50,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.blue.shade200),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.info_outline,
                    color: Colors.blue.shade600,
                    size: 24,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      AppLocalizations.of(context)!.plantPreOrderPagePickupNote,
                      style: TextStyle(
                        color: Colors.blue.shade700,
                        fontSize: 14,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSummaryAmountRow({
    IconData? icon,
    Color? iconColor,
    required String label,
    required String value,
    Color? valueColor,
    bool isTotal = false,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (icon != null) ...[
          Icon(icon, color: iconColor, size: 20),
          const SizedBox(width: 4),
        ] else ...[
          const SizedBox(width: 24),
        ],
        Expanded(
          child: Text(
            label,
            style: TextStyle(
              fontSize: isTotal ? 16 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
            ),
          ),
        ),
        const SizedBox(width: 12),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.right,
            softWrap: true,
            style: TextStyle(
              color: valueColor,
              fontSize: isTotal ? 16 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.w500,
            ),
          ),
        ),
      ],
    );
  }

  FeeOption? _getCareFeeOption() {
    if (_selectedCareFeeOptionId == null || widget.product.feeOptions == null) {
      return null;
    }
    try {
      return widget.product.feeOptions!.careFees.firstWhere(
        (option) => option.id == _selectedCareFeeOptionId,
      );
    } catch (e) {
      return null;
    }
  }

  FeeOption? _getInsuranceFeeOption() {
    if (_selectedInsuranceFeeOptionId == null ||
        widget.product.feeOptions == null) {
      return null;
    }
    try {
      return widget.product.feeOptions!.insuranceFees.firstWhere(
        (option) => option.id == _selectedInsuranceFeeOptionId,
      );
    } catch (e) {
      return null;
    }
  }

  Widget _buildSelectedFeeItem({
    required IconData icon,
    required Color color,
    required String title,
    required FeeOption? fee,
    required NumberFormat numberFormat,
  }) {
    if (fee == null) return const SizedBox();

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: Colors.black87,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  AppLocalizations.of(context)!.plantPreOrderPageFeeYearsPrice(fee.years, numberFormat.format(fee.price)),
                  style: TextStyle(
                    fontSize: 12,
                    color: color,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _showFeeSelectionDialog() async {
    await showDialog(
      context: context,
      builder: (BuildContext context) {
        int? tempCareFeeId = _selectedCareFeeOptionId;
        int? tempInsuranceFeeId = _selectedInsuranceFeeOptionId;

        return StatefulBuilder(
          builder: (context, setDialogState) {
            final numberFormat = NumberFormat('#,###', 'vi_VN');

            return AlertDialog(
              title: Text(AppLocalizations.of(context)!.plantPreOrderPageSelectFeePackageTitle),
              insetPadding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 24,
              ),
              content: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: 480,
                  maxHeight: MediaQuery.sizeOf(context).height * 0.68,
                ),
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (widget.product.feeOptions!.careFees.isNotEmpty) ...[
                        Text(
                          AppLocalizations.of(context)!.plantPreOrderPageCarePackage,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 8),
                        ...widget.product.feeOptions!.careFees
                            .where((fee) => fee.isActive)
                            .map((fee) {
                              final isSelected = tempCareFeeId == fee.id;
                              return _buildFeeOptionRadio(
                                fee: fee,
                                isSelected: isSelected,
                                icon: Icons.spa,
                                color: Colors.orange.shade600,
                                numberFormat: numberFormat,
                                onTap: () {
                                  setDialogState(() {
                                    tempCareFeeId = fee.id;
                                  });
                                },
                              );
                            }),
                        const SizedBox(height: 16),
                      ],

                      if (widget
                          .product
                          .feeOptions!
                          .insuranceFees
                          .isNotEmpty) ...[
                        Text(
                          AppLocalizations.of(context)!.plantPreOrderPageProtectionPackage,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 8),
                        ...widget.product.feeOptions!.insuranceFees
                            .where((fee) => fee.isActive)
                            .map((fee) {
                              final isSelected = tempInsuranceFeeId == fee.id;
                              return _buildFeeOptionRadio(
                                fee: fee,
                                isSelected: isSelected,
                                icon: Icons.shield,
                                color: Colors.blue.shade600,
                                numberFormat: numberFormat,
                                onTap: () {
                                  setDialogState(() {
                                    tempInsuranceFeeId = fee.id;
                                  });
                                },
                              );
                            }),
                      ],
                    ],
                  ),
                ),
              ),
              actions: [
                OverflowBar(
                  spacing: 8,
                  overflowSpacing: 8,
                  children: [
                    TextButton(
                      onPressed: () => Navigator.of(context).pop(),
                      child: Text(AppLocalizations.of(context)!.plantPreOrderPageCancel),
                    ),
                    ElevatedButton(
                      onPressed: () {
                        setState(() {
                          _selectedCareFeeOptionId = tempCareFeeId;
                          _selectedInsuranceFeeOptionId = tempInsuranceFeeId;
                        });
                        Navigator.of(context).pop();
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green,
                        foregroundColor: Colors.white,
                      ),
                      child: Text(AppLocalizations.of(context)!.plantPreOrderPageConfirm),
                    ),
                  ],
                ),
              ],
            );
          },
        );
      },
    );
  }

  Widget _buildFeeOptionRadio({
    required FeeOption? fee,
    required bool isSelected,
    required IconData icon,
    required Color color,
    required NumberFormat numberFormat,
    required VoidCallback onTap,
    String? title,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(12),
        margin: const EdgeInsets.only(bottom: 8),
        decoration: BoxDecoration(
          color:
              isSelected ? color.withValues(alpha: 0.1) : Colors.grey.shade50,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected ? color : Colors.grey.shade300,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              isSelected
                  ? Icons.radio_button_checked
                  : Icons.radio_button_unchecked,
              color: isSelected ? color : Colors.grey,
              size: 20,
            ),
            const SizedBox(width: 12),
            Icon(icon, color: color, size: 20),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title ?? (fee != null ? AppLocalizations.of(context)!.plantDetailScreenYears(fee.years) : ''),
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight:
                          isSelected ? FontWeight.w600 : FontWeight.w500,
                    ),
                  ),
                  if (fee != null && fee.price > 0) ...[
                    const SizedBox(height: 2),
                    Text(
                      '${numberFormat.format(fee.price)} VND',
                      style: TextStyle(
                        fontSize: 12,
                        color: color,
                        fontWeight: FontWeight.w500,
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
}
