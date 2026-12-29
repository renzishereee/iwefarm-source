import 'package:flutter/material.dart';
import 'package:iwefarm/features/order/presentation/widgets/order_tree_breakdown.dart';
import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:iwefarm/features/order/services/order_service.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/features/profile/models/address.dart';
import 'package:iwefarm/models/shipping_fee.dart';
import 'package:iwefarm/features/order/services/shipping_service.dart';
import 'package:iwefarm/features/order/services/payment_method_service.dart';
import 'package:iwefarm/features/order/presentation/pages/order_success_page.dart';
import 'package:iwefarm/features/order/presentation/widgets/order_terms_confirmation.dart';
import 'package:iwefarm/features/cart/services/cart_service.dart';
import 'package:iwefarm/features/profile/services/wallet_service.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PreOrderPage extends StatefulWidget {
  final Cart cart;
  final VoidCallback? onOrderSuccess;
  final bool buyNowMode;

  const PreOrderPage({
    super.key,
    required this.cart,
    this.onOrderSuccess,
    this.buyNowMode = false,
  });

  @override
  State<PreOrderPage> createState() => _PreOrderPageState();
}

class _PreOrderPageState extends State<PreOrderPage> {
  final _formKey = GlobalKey<FormState>();
  final _customerNameController = TextEditingController();
  final _customerPhoneController = TextEditingController();
  final _customerEmailController = TextEditingController();
  final _shippingAddressController = TextEditingController();
  final _noteController = TextEditingController();

  bool _isLoading = false;
  double _shippingFee = 0;
  List<ShippingFee> _shippingFees = [];
  ShippingFee? _selectedShippingFee;
  bool _loadingShippingFees = false;

  List<PaymentMethod> _paymentMethods = [];
  PaymentMethod? _selectedPaymentMethod;
  bool _loadingPaymentMethods = false;
  double? _walletBalance;

  List<Address> _addresses = [];
  Address? _selectedAddress;
  bool _isCustomAddress = false;
  bool _isConfirmed = false;
  bool _updatingQuantity = false;
  Cart _currentCart;
  bool _navigatedAfterSubmit = false;
  final Set<int> _checkoutCartItemIds = <int>{};

  _PreOrderPageState() : _currentCart = Cart(items: [], total: 0);

  bool _hasUsableAddress(Address address) => address.address.trim().isNotEmpty;

  String _addressValue(Address address) => address.id ?? address.generatedId;

  @override
  void initState() {
    super.initState();
    _currentCart = widget.cart;
    _checkoutCartItemIds.addAll(widget.cart.items.map((item) => item.id));
    _loadUserProfile();
    _loadShippingFees();
    _loadPaymentMethods();
  }

  double get _totalAmount =>
      Cart.selectedTotal(_currentCart.items) +
      _shippingFee +
      _totalPlantVat +
      _totalCareVat +
      _totalInsuranceVat;

  bool get _isPointPaymentUnavailable {
    return _walletBalance != null && _walletBalance! < _totalAmount;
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
        AppLocalizations.of(context)!.preOrderPageInsufficientPointsSwitched(fallback.name),
      );
    });
  }

  Future<void> _loadShippingFees() async {
    setState(() {
      _loadingShippingFees = true;
    });

    try {
      final fees = await ShippingService.fetchShippingFees();
      if (mounted) {
        setState(() {
          _shippingFees = fees;
          if (_shippingFees.isNotEmpty) {
            _selectedShippingFee = _shippingFees.first;
            _shippingFee = _selectedShippingFee!.price;
          }
        });
        _syncPaymentMethodSelection();
      }
    } catch (e) {
      log('Failed to load shipping fees: $e', 'error');
    } finally {
      if (mounted) {
        setState(() {
          _loadingShippingFees = false;
        });
      }
    }
  }

  Future<void> _loadPaymentMethods() async {
    setState(() {
      _loadingPaymentMethods = true;
    });

    try {
      final methods = await PaymentMethodService.getPaymentMethods(
        allowPoints: canPayWithPoints(
          _currentCart.items.map((item) => item.itemType),
        ),
      );
      double? walletBalance;
      if (methods.any((method) => method.code == 'point')) {
        walletBalance = await _fetchWalletBalance();
      }
      if (mounted) {
        setState(() {
          _paymentMethods = methods;
          _walletBalance = walletBalance;
          _selectedPaymentMethod = _defaultPaymentMethod(
            methods,
            walletBalance,
          );
        });
        _syncPaymentMethodSelection();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppLocalizations.of(context)!.preOrderPageErrorLoadingPaymentMethods(e.toString()))),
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

  Future<void> _updateCartItemQuantity(int cartItemId, int newQuantity) async {
    if (newQuantity < 1) return;

    setState(() {
      _updatingQuantity = true;
    });

    try {
      await CartService.updateCartItemQuantity(cartItemId, newQuantity);

      final updatedCart = await CartService.fetchCart();

      if (mounted) {
        setState(() {
          _currentCart = _cartForCurrentFlow(updatedCart, cartItemId);
        });
        _syncPaymentMethodSelection();
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.preOrderPageQuantityUpdated);
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showInfoSnackBar(context, AppLocalizations.of(context)!.preOrderPageUpdateError(e.toString()));
      }
    } finally {
      if (mounted) {
        setState(() {
          _updatingQuantity = false;
        });
      }
    }
  }

  Future<void> _promptQuantity(dynamic item) async {
    final controller = TextEditingController(text: '${item.quantity}');
    final int? stock = item.product?.stock as int?;
    final result = await showDialog<int>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: Text(AppLocalizations.of(context)!.preOrderPageEnterQuantity),
            content: TextField(
              controller: controller,
              autofocus: true,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.preOrderPageEnterQuantity,
                helperText:
                    (stock != null && stock > 0) ? AppLocalizations.of(context)!.preOrderPageStockRemaining(stock) : null,
              ),
              onSubmitted:
                  (_) => Navigator.pop(
                    ctx,
                    int.tryParse(controller.text.trim()) ?? 0,
                  ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: Text(AppLocalizations.of(context)!.preOrderPageCancel),
              ),
              ElevatedButton(
                onPressed:
                    () => Navigator.pop(
                      ctx,
                      int.tryParse(controller.text.trim()) ?? 0,
                    ),
                child: Text(AppLocalizations.of(context)!.preOrderPageConfirm),
              ),
            ],
          ),
    );
    if (result == null) return;
    var q = result;
    if (q < 1) q = 1;
    if (stock != null && stock > 0 && q > stock) q = stock;
    if (q != item.quantity) {
      await _updateCartItemQuantity(item.id, q);
    }
  }

  Cart _cartForCurrentFlow(Cart updatedCart, int changedCartItemId) {
    if (!widget.buyNowMode) {
      final flowItems =
          updatedCart.items
              .where((item) => _checkoutCartItemIds.contains(item.id))
              .toList();
      return Cart(items: flowItems, total: Cart.selectedTotal(flowItems));
    }

    CartItem? changedItem;
    for (final item in updatedCart.items) {
      if (item.id == changedCartItemId) {
        changedItem = item;
        break;
      }
    }

    if (changedItem == null) return _currentCart;

    return Cart(items: [changedItem], total: Cart.selectedTotal([changedItem]));
  }

  double get totalCareFeePerYear {
    return _currentCart.items
        .where((item) => item.careFeeOption != null)
        .fold(
          0.0,
          (sum, item) => sum + (item.careFeeOption!.price * item.quantity),
        );
  }

  double get totalInsuranceFeePerYear {
    return _currentCart.items
        .where((item) => item.insuranceFeeOption != null)
        .fold(
          0.0,
          (sum, item) => sum + (item.insuranceFeeOption!.price * item.quantity),
        );
  }

  double get totalLegacyCareFeePerYear {
    return _currentCart.items
        .where(
          (item) =>
              item.careFeeOption == null && item.product.careFeePerYear != null,
        )
        .fold(
          0.0,
          (sum, item) => sum + (item.product.careFeePerYear! * item.quantity),
        );
  }

  double get totalLegacyInsuranceFeePerYear {
    return _currentCart.items
        .where(
          (item) =>
              item.insuranceFeeOption == null &&
              item.product.insuranceFeePerYear != null,
        )
        .fold(
          0.0,
          (sum, item) =>
              sum + (item.product.insuranceFeePerYear! * item.quantity),
        );
  }

  double get totalAllCareFees {
    return totalCareFeePerYear + totalLegacyCareFeePerYear;
  }

  double get totalAllInsuranceFees {
    return totalInsuranceFeePerYear + totalLegacyInsuranceFeePerYear;
  }

  double get _totalCareVat {
    return _currentCart.items.fold(0.0, (sum, item) => sum + item.careVatTotal);
  }

  double get _totalPlantVat {
    final discounts = Cart.campaignDiscountsForItems(_currentCart.items);
    return _currentCart.items.fold(
      0.0,
      (sum, item) =>
          sum + item.plantVatWithCampaignDiscount(discounts[item.id] ?? 0),
    );
  }

  bool get _hasProcessedProductItems => _currentCart.items.any(
    (item) => item.itemType == 'processed_ginseng_product',
  );

  bool get _hasPlantProductItems => _currentCart.items.any(
    (item) => item.itemType != 'processed_ginseng_product',
  );

  String get _baseVatLabel {
    final servicePct = AppContent.get('vat_service_percent', '8');
    final plantPct = AppContent.get('vat_plant_percent', '5');
    if (_hasProcessedProductItems && !_hasPlantProductItems) {
      return AppLocalizations.of(context)!.orderSuccessPageVatProduct(servicePct);
    }
    if (_hasProcessedProductItems && _hasPlantProductItems) {
      return AppLocalizations.of(context)!.preOrderPageVatProductPlant;
    }
    return AppLocalizations.of(context)!.orderSuccessPageVatPlant(plantPct);
  }

  double get _totalInsuranceVat {
    return _currentCart.items.fold(
      0.0,
      (sum, item) => sum + item.insuranceVatTotal,
    );
  }

  Future<void> _loadUserProfile() async {
    try {
      final profile = await ProfileService.fetchMyProfile();
      if (mounted && profile != null) {
        setState(() {
          _addresses = profile.addresses ?? [];
          final usableAddresses = _addresses.where(_hasUsableAddress).toList();

          if (usableAddresses.isNotEmpty) {
            _selectedAddress = usableAddresses.firstWhere(
              (addr) => addr.isDefault,
              orElse: () => usableAddresses.first,
            );
            _isCustomAddress = false;
            _customerNameController.text =
                _selectedAddress!.name ?? profile.fullName;
            _customerPhoneController.text =
                _selectedAddress!.phone ?? profile.phone ?? '';
            _shippingAddressController.text = _selectedAddress!.address;
          } else {
            _selectedAddress = null;
            _isCustomAddress = true;
            _customerNameController.text = profile.fullName;
            _customerPhoneController.text = profile.phone ?? '';
            _shippingAddressController.clear();
          }

          _customerEmailController.text = profile.email ?? '';
        });
      }
    } catch (e) {
      log('Failed to load user profile: $e', 'error');
    }
  }

  @override
  void dispose() {
    _customerNameController.dispose();
    _customerPhoneController.dispose();
    _customerEmailController.dispose();
    _shippingAddressController.dispose();
    _noteController.dispose();
    super.dispose();
  }

  Future<void> _submitOrder() async {
    if (_isLoading) return;

    final pageContext = context;

    if (!_formKey.currentState!.validate()) {
      return;
    }

    final shippingAddress = _shippingAddressController.text.trim();
    if (shippingAddress.isEmpty) {
      AppUtils.showInfoSnackBar(context, AppLocalizations.of(context)!.preOrderPageEnterShippingAddress);
      return;
    }

    if (_hasPlantProductItems && !_isConfirmed) {
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.preOrderPageReadAndAgreeContract,
      );
      return;
    }

    if (_selectedPaymentMethod == null) {
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.preOrderPageSelectPaymentMethod,
      );
      return;
    }

    if (_selectedPaymentMethod!.code == 'point' && _isPointPaymentUnavailable) {
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.preOrderPageInsufficientPointsSelectOther,
      );
      return;
    }

    if (_selectedShippingFee == null) {
      AppUtils.showInfoSnackBar(
        context,
        AppLocalizations.of(context)!.preOrderPageSelectShippingMethod,
      );

      return;
    }

    String? verifiedPin;
    if (_selectedPaymentMethod!.code == 'point') {
      try {
        final pinStatus = await PinService.getPinStatus();
        if (!pageContext.mounted) return;

        if (pinStatus.data.pinEnabled) {
          bool pinVerified = false;

          while (!pinVerified) {
            if (!pageContext.mounted) return;
            final pin = await showPinDialog(
              context: pageContext,
              title: AppLocalizations.of(pageContext)!.preOrderPageConfirmPayment,
              message: AppLocalizations.of(pageContext)!.preOrderPageEnterPinForPointPayment,
              pinLength: AppStrings.pinLength,
              confirmButtonText: AppLocalizations.of(pageContext)!.preOrderPageConfirm,
            );

            if (pin == null) {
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
                    AppLocalizations.of(context)!.preOrderPageIncorrectPin,
                  );
                }
              }
            } catch (e) {
              if (mounted) {
                AppUtils.showErrorSnackBar(
                  context,
                  AppLocalizations.of(context)!.preOrderPageIncorrectPin,
                );
              }
            }
          }
        }
      } catch (e) {
        log('Error checking PIN status: $e', 'error');
      }
    }

    _isLoading = true;

    try {
      final cartItemIds =
          _currentCart.items
              .where((item) => _checkoutCartItemIds.contains(item.id))
              .map((item) => item.id)
              .toList();

      final order = await OrderService.createOrderFromCartItems(
        cartItemIds: cartItemIds,
        shippingAddress: shippingAddress,
        paymentMethodId: _selectedPaymentMethod!.id,
        shippingFeeId: _selectedShippingFee!.id,
        customerName: _customerNameController.text.trim(),
        customerPhone: _customerPhoneController.text.trim(),
        customerEmail:
            _customerEmailController.text.trim().isNotEmpty
                ? _customerEmailController.text.trim()
                : null,
        note:
            _noteController.text.trim().isNotEmpty
                ? _noteController.text.trim()
                : null,
        termsAccepted: _isConfirmed,
      );

      if (!mounted) return;

      _navigatedAfterSubmit = true;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder:
              (context) => OrderSuccessPage(
                orderId: order.id.toString(),
                onBackToCart: widget.onOrderSuccess,
                verifiedPin: verifiedPin,
              ),
        ),
      );
      return;
    } catch (e) {
      if (mounted) {
        final raw = e.toString();
        final cleaned = raw.replaceFirst(
          RegExp(r'^(Exception:|Error:)\s*'),
          '',
        );
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.preOrderPageOrderFailed(cleaned));
      }
    } finally {
      if (mounted && !_navigatedAfterSubmit) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Widget _buildAmountRow({
    required String label,
    required String value,
    IconData? icon,
    Color? iconColor,
    TextStyle? labelStyle,
    TextStyle? valueStyle,
    String? subtitle,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (icon != null) ...[
          Icon(icon, size: 16, color: iconColor),
          const SizedBox(width: 4),
        ] else ...[
          const SizedBox(width: 20),
        ],
        Expanded(
          child: Text(
            label,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: labelStyle ?? const TextStyle(fontWeight: FontWeight.w500),
          ),
        ),
        const SizedBox(width: 12),
        Flexible(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                value,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.end,
                style:
                    valueStyle ?? const TextStyle(fontWeight: FontWeight.w500),
              ),
              if (subtitle != null && subtitle.isNotEmpty) ...[
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.end,
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final campaignDiscounts = Cart.campaignDiscountsForItems(
      _currentCart.items,
    );
    final usableAddresses = _addresses.where(_hasUsableAddress).toList();
    final double itemsTotal = Cart.selectedTotal(_currentCart.items);
    final numberFormat = NumberFormat('#,###', 'vi_VN');

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.preOrderPageTitle),
        backgroundColor: Colors.green,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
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
                      AppLocalizations.of(context)!.preOrderPageOrderSummary,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 12),
                    ..._currentCart.items.map(
                      (item) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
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
                                    item.product.images.isNotEmpty
                                        ? Image.network(
                                          item.product.images.first,
                                          fit: BoxFit.cover,
                                          errorBuilder:
                                              (context, error, stackTrace) =>
                                                  Icon(
                                                    Icons.image,
                                                    color: Colors.grey[400],
                                                  ),
                                        )
                                        : Icon(
                                          Icons.image,
                                          color: Colors.grey[400],
                                        ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    item.product.displayName,
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w500,
                                    ),
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  const SizedBox(height: 8),
                                  Row(
                                    mainAxisAlignment:
                                        MainAxisAlignment.spaceBetween,
                                    children: [
                                      Container(
                                        decoration: BoxDecoration(
                                          border: Border.all(
                                            color: Colors.grey.shade300,
                                          ),
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                        ),
                                        child: Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            InkWell(
                                              onTap:
                                                  _updatingQuantity
                                                      ? null
                                                      : () {
                                                        if (item.quantity > 1) {
                                                          _updateCartItemQuantity(
                                                            item.id,
                                                            item.quantity - 1,
                                                          );
                                                        }
                                                      },
                                              child: Container(
                                                padding: const EdgeInsets.all(
                                                  6,
                                                ),
                                                child: Icon(
                                                  Icons.remove,
                                                  size: 16,
                                                  color:
                                                      item.quantity > 1
                                                          ? Colors.black
                                                          : Colors.grey,
                                                ),
                                              ),
                                            ),
                                            InkWell(
                                              onTap:
                                                  _updatingQuantity
                                                      ? null
                                                      : () => _promptQuantity(item),
                                              child: Container(
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                      horizontal: 12,
                                                      vertical: 6,
                                                    ),
                                                decoration: BoxDecoration(
                                                  color: Colors.grey.shade50,
                                                ),
                                                child: Text(
                                                  '${item.quantity}',
                                                  style: const TextStyle(
                                                    fontSize: 14,
                                                    fontWeight: FontWeight.w600,
                                                  ),
                                                ),
                                              ),
                                            ),
                                            InkWell(
                                              onTap:
                                                  _updatingQuantity
                                                      ? null
                                                      : () {
                                                        _updateCartItemQuantity(
                                                          item.id,
                                                          item.quantity + 1,
                                                        );
                                                      },
                                              child: Container(
                                                padding: const EdgeInsets.all(
                                                  6,
                                                ),
                                                child: const Icon(
                                                  Icons.add,
                                                  size: 16,
                                                  color: Colors.green,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                      Text(
                                        '${numberFormat.format(item.totalWithCampaignDiscount(campaignDiscounts[item.id] ?? 0))} VND',
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w600,
                                          color: Color(0xFF4CAF50),
                                        ),
                                      ),
                                    ],
                                  ),
                                  if (item.careFeeOption != null) ...[
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        const SizedBox(width: 16),
                                        Icon(
                                          Icons.spa_outlined,
                                          size: 14,
                                          color: Colors.orange.shade600,
                                        ),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            AppLocalizations.of(context)!.preOrderPageCareFeeLine(item.careFeeOption!.years, numberFormat.format(item.careFeeOption!.price), item.quantity),
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.orange.shade600,
                                              fontWeight: FontWeight.w500,
                                            ),
                                          ),
                                        ),
                                        Text(
                                          '${numberFormat.format(item.careFeeOption!.price * item.quantity)} VND',
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: Colors.orange.shade600,
                                            fontWeight: FontWeight.w500,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                  if (item.insuranceFeeOption != null) ...[
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        const SizedBox(width: 16),
                                        Icon(
                                          Icons.shield_outlined,
                                          size: 14,
                                          color: Colors.blue.shade600,
                                        ),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            AppLocalizations.of(context)!.preOrderPageInsuranceFeeLine(item.insuranceFeeOption!.years, numberFormat.format(item.insuranceFeeOption!.price), item.quantity),
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.blue.shade600,
                                              fontWeight: FontWeight.w500,
                                            ),
                                          ),
                                        ),
                                        Text(
                                          '${numberFormat.format(item.insuranceFeeOption!.price * item.quantity)} VND',
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: Colors.blue.shade600,
                                            fontWeight: FontWeight.w500,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                  if ((campaignDiscounts[item.id] ?? 0) >
                                      0) ...[
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        const SizedBox(width: 16),
                                        Icon(
                                          Icons.card_giftcard_outlined,
                                          size: 14,
                                          color: Colors.green.shade700,
                                        ),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            AppLocalizations.of(context)!.preOrderPageGiftOnePlantPromo,
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.green.shade700,
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ),
                                        Text(
                                          '-${numberFormat.format(campaignDiscounts[item.id] ?? 0)} VND',
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: Colors.green.shade700,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                  if (item.careFeeOption == null &&
                                      item.product.careFeePerYear != null &&
                                      item.product.careFeePerYear! > 0) ...[
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        const SizedBox(width: 16),
                                        Icon(
                                          Icons.health_and_safety,
                                          size: 14,
                                          color: Colors.orange.shade600,
                                        ),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            AppLocalizations.of(context)!.preOrderPageFeePerYearLine(AppContent.get('fee_care_label', 'Phí chăm sóc'), numberFormat.format(item.product.careFeePerYear!), item.quantity),
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.grey.shade600,
                                            ),
                                          ),
                                        ),
                                        Text(
                                          '${numberFormat.format(item.product.careFeePerYear! * item.quantity)} VND',
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: Colors.grey.shade600,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                  if (item.insuranceFeeOption == null &&
                                      item.product.insuranceFeePerYear !=
                                          null &&
                                      item.product.insuranceFeePerYear! >
                                          0) ...[
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        const SizedBox(width: 16),
                                        Icon(
                                          Icons.health_and_safety,
                                          size: 14,
                                          color: Colors.blue.shade600,
                                        ),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            AppLocalizations.of(context)!.preOrderPageFeePerYearLine(AppContent.get('fee_protection_label', 'Phí bảo vệ cây'), numberFormat.format(item.product.insuranceFeePerYear!), item.quantity),
                                            style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.grey.shade600,
                                            ),
                                          ),
                                        ),
                                        Text(
                                          '${numberFormat.format(item.product.insuranceFeePerYear! * item.quantity)} VND',
                                          style: TextStyle(
                                            fontSize: 12,
                                            color: Colors.grey.shade600,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const Divider(),
                    _buildAmountRow(
                      label: AppLocalizations.of(context)!.preOrderPageSubtotalLabel,
                      value: '${numberFormat.format(itemsTotal)} VND',
                      valueStyle: const TextStyle(fontWeight: FontWeight.w500),
                    ),
                    if (_totalPlantVat > 0) ...[
                      const SizedBox(height: 4),
                      _buildAmountRow(
                        label: _baseVatLabel,
                        value: '${numberFormat.format(_totalPlantVat)} VND',
                        valueStyle: const TextStyle(
                          color: Colors.grey,
                          fontWeight: FontWeight.w400,
                          fontSize: 13,
                        ),
                      ),
                    ],
                    const SizedBox(height: 8),
                    _buildAmountRow(
                      label: AppLocalizations.of(context)!.preOrderPageShippingFeeLabel,
                      value: '${numberFormat.format(_shippingFee)} VND',
                      labelStyle: TextStyle(
                        color:
                            _selectedShippingFee != null
                                ? Colors.black
                                : Colors.grey.shade600,
                      ),
                      valueStyle: TextStyle(
                        color:
                            _selectedShippingFee != null
                                ? Colors.black
                                : Colors.grey.shade600,
                      ),
                      subtitle: _selectedShippingFee?.displayName,
                    ),
                    const SizedBox(height: 8),
                    if (totalAllCareFees > 0) ...[
                      _buildAmountRow(
                        icon: Icons.spa_outlined,
                        iconColor: Colors.orange.shade600,
                        label: AppLocalizations.of(context)!.preOrderPageTotalFeeLabel(AppContent.get('fee_care_label', 'Phí chăm sóc')),
                        value: '${numberFormat.format(totalAllCareFees)} VND',
                        valueStyle: TextStyle(
                          color: Colors.orange.shade600,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      if (_totalCareVat > 0) ...[
                        const SizedBox(height: 4),
                        _buildAmountRow(
                          label: AppLocalizations.of(context)!.preOrderPageVatLabelWithPercent(AppContent.get('fee_care_vat_label', 'VAT chăm sóc')),
                          value: '${numberFormat.format(_totalCareVat)} VND',
                          valueStyle: const TextStyle(
                            color: Colors.grey,
                            fontWeight: FontWeight.w400,
                            fontSize: 13,
                          ),
                        ),
                      ],
                      const SizedBox(height: 8),
                    ],
                    if (totalAllInsuranceFees > 0) ...[
                      _buildAmountRow(
                        icon: Icons.shield_outlined,
                        iconColor: Colors.blue.shade600,
                        label: AppLocalizations.of(context)!.preOrderPageTotalFeeLabel(AppContent.get('fee_protection_label', 'Phí bảo vệ cây')),
                        value:
                            '${numberFormat.format(totalAllInsuranceFees)} VND',
                        valueStyle: TextStyle(
                          color: Colors.blue.shade600,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      if (_totalInsuranceVat > 0) ...[
                        const SizedBox(height: 4),
                        _buildAmountRow(
                          label: AppLocalizations.of(context)!.preOrderPageVatLabelWithPercent(AppContent.get('fee_protection_vat_label', 'VAT bảo vệ')),
                          value:
                              '${numberFormat.format(_totalInsuranceVat)} VND',
                          valueStyle: const TextStyle(
                            color: Colors.grey,
                            fontWeight: FontWeight.w400,
                            fontSize: 13,
                          ),
                        ),
                      ],
                      const SizedBox(height: 8),
                    ],
                    const Divider(),
                    _buildAmountRow(
                      label: AppLocalizations.of(context)!.preOrderPageGrandTotalLabel,
                      value: '${numberFormat.format(_totalAmount)} VND',
                      labelStyle: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                      valueStyle: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF4CAF50),
                      ),
                    ),
                    OrderTreeBreakdown(
                      total: _totalAmount,
                      lines: _currentCart.items
                          .where((it) => it.itemType == 'product')
                          .map((it) => TreeLine(
                                age: it.product.age,
                                qty: it.quantity,
                                unitPaid: it.product.price,
                              ))
                          .toList(),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              Text(
                AppLocalizations.of(context)!.preOrderPageCustomerInfo,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _customerNameController,
                decoration: InputDecoration(
                  labelText: AppLocalizations.of(context)!.preOrderPageFullNameLabel,
                  border: const OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return AppLocalizations.of(context)!.preOrderPageEnterFullName;
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _customerPhoneController,
                decoration: InputDecoration(
                  labelText: AppLocalizations.of(context)!.preOrderPagePhoneLabel,
                  border: const OutlineInputBorder(),
                ),
                keyboardType: TextInputType.phone,
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return AppLocalizations.of(context)!.preOrderPageEnterPhone;
                  }
                  if (!PhoneUtils.isValidVietnamPhoneNumber(value)) {
                    return AppLocalizations.of(context)!.preOrderPageInvalidPhone;
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              TextFormField(
                controller: _customerEmailController,
                decoration: const InputDecoration(
                  labelText: 'Email',
                  border: OutlineInputBorder(),
                ),
                keyboardType: TextInputType.emailAddress,
                validator: (value) {
                  if (value != null && value.trim().isNotEmpty) {
                    if (!RegExp(
                      r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$',
                    ).hasMatch(value.trim())) {
                      return AppLocalizations.of(context)!.preOrderPageInvalidEmail;
                    }
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),

              DropdownButtonFormField<String>(
                initialValue:
                    _isCustomAddress
                        ? 'custom'
                        : (_selectedAddress != null &&
                                _hasUsableAddress(_selectedAddress!)
                            ? _addressValue(_selectedAddress!)
                            : (usableAddresses.isNotEmpty
                                ? _addressValue(usableAddresses.first)
                                : 'custom')),
                decoration: InputDecoration(
                  labelText: AppLocalizations.of(context)!.preOrderPageShippingAddressLabel,
                  border: const OutlineInputBorder(),
                ),
                isExpanded: true,
                items: [
                  if (usableAddresses.isNotEmpty)
                    ...usableAddresses.map(
                      (address) => DropdownMenuItem<String>(
                        value: _addressValue(address),
                        child: Text(
                          address.isDefault ? AppLocalizations.of(context)!.preOrderPageAddressDefaultSuffix(address.address) : address.address,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ),
                  DropdownMenuItem<String>(
                    value: 'custom',
                    child: Text(AppLocalizations.of(context)!.preOrderPageEnterNewAddress),
                  ),
                ],
                onChanged: (value) {
                  setState(() {
                    if (value == 'custom') {
                      _isCustomAddress = true;
                      _selectedAddress = null;
                      _shippingAddressController.clear();
                      _customerNameController.clear();
                      _customerPhoneController.clear();
                    } else {
                      _isCustomAddress = false;
                      _selectedAddress = usableAddresses.firstWhere(
                        (addr) => _addressValue(addr) == value,
                      );
                      _customerNameController.text =
                          _selectedAddress!.name ?? '';
                      _customerPhoneController.text =
                          _selectedAddress!.phone ?? '';
                      _shippingAddressController.text =
                          _selectedAddress!.address;
                    }
                  });
                },
                validator: (value) {
                  if (value == null || value.isEmpty) {
                    return AppLocalizations.of(context)!.preOrderPageSelectShippingAddress;
                  }
                  if (_shippingAddressController.text.trim().isEmpty) {
                    return AppLocalizations.of(context)!.preOrderPageEnterShippingAddress;
                  }
                  return null;
                },
              ),
              if (_isCustomAddress) ...[
                const SizedBox(height: 8),
                TextFormField(
                  controller: _shippingAddressController,
                  decoration: InputDecoration(
                    labelText: AppLocalizations.of(context)!.preOrderPageNewAddressLabel,
                    border: const OutlineInputBorder(),
                  ),
                  maxLines: 3,
                  validator: (value) {
                    if (value == null || value.trim().isEmpty) {
                      return AppLocalizations.of(context)!.preOrderPageEnterShippingAddress;
                    }
                    return null;
                  },
                ),
              ],
              const SizedBox(height: 16),

              Text(
                AppLocalizations.of(context)!.preOrderPageShippingMethod,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.grey.shade400),
                  borderRadius: BorderRadius.circular(4),
                ),
                child:
                    _loadingShippingFees
                        ? const Center(
                          child: Padding(
                            padding: EdgeInsets.all(16),
                            child: CircularProgressIndicator(),
                          ),
                        )
                        : _shippingFees.isEmpty
                        ? Padding(
                          padding: const EdgeInsets.all(16),
                          child: Text(
                            AppLocalizations.of(context)!.preOrderPageNoShippingMethods,
                            style: const TextStyle(color: Colors.grey),
                          ),
                        )
                        : DropdownButtonHideUnderline(
                          child: DropdownButton<ShippingFee>(
                            value: _selectedShippingFee,
                            isExpanded: true,
                            hint: Text(AppLocalizations.of(context)!.preOrderPageSelectShippingMethod),
                            items:
                                _shippingFees.map((fee) {
                                  return DropdownMenuItem<ShippingFee>(
                                    value: fee,
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          fee.displayName,
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w500,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        const SizedBox(height: 2),
                                        Row(
                                          mainAxisAlignment:
                                              MainAxisAlignment.spaceBetween,
                                          children: [
                                            Flexible(
                                              child: Text(
                                                AppLocalizations.of(context)!.preOrderPageShippingDuration(fee.displayDuration),
                                                style: TextStyle(
                                                  fontSize: 12,
                                                  color: Colors.grey.shade600,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                            const SizedBox(width: 8),
                                            Text(
                                              '${NumberFormat('#,###', 'vi_VN').format(fee.price)} VND',
                                              style: const TextStyle(
                                                fontSize: 12,
                                                color: Color(0xFF4CAF50),
                                                fontWeight: FontWeight.w500,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  );
                                }).toList(),
                            onChanged: (ShippingFee? selected) {
                              setState(() {
                                _selectedShippingFee = selected;
                                _shippingFee = selected?.price ?? 0;
                              });
                              _syncPaymentMethodSelection();
                            },
                          ),
                        ),
              ),
              const SizedBox(height: 16),

              Text(
                AppLocalizations.of(context)!.preOrderPagePaymentMethod,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 4,
                ),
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
                            AppLocalizations.of(context)!.preOrderPageNoPaymentMethods,
                            style: const TextStyle(color: Colors.grey),
                          ),
                        )
                        : DropdownButtonHideUnderline(
                          child: DropdownButton<PaymentMethod>(
                            value: _selectedPaymentMethod,
                            isExpanded: true,
                            hint: Text(AppLocalizations.of(context)!.preOrderPageSelectPaymentMethod),
                            items:
                                _paymentMethods.map((method) {
                                  final isPointMethod = method.code == 'point';
                                  final isPointDisabled =
                                      isPointMethod &&
                                      _isPointPaymentUnavailable;
                                  return DropdownMenuItem<PaymentMethod>(
                                    value: method,
                                    enabled: !isPointDisabled,
                                    child: Row(
                                      children: [
                                        Icon(
                                          method.code == 'point'
                                              ? Icons.account_balance_wallet
                                              : Icons.qr_code,
                                          color:
                                              method.code == 'point'
                                                  ? Colors.green
                                                  : Colors.blue,
                                          size: 20,
                                        ),
                                        const SizedBox(width: 12),
                                        Expanded(
                                          child: Text(
                                            method.displayName,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              fontWeight: FontWeight.w500,
                                            ),
                                          ),
                                        ),
                                        if (isPointDisabled) ...[
                                          const SizedBox(width: 8),
                                          Text(
                                            AppLocalizations.of(context)!.preOrderPageInsufficientPoints,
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
                                    AppLocalizations.of(context)!.preOrderPageInsufficientPointsSwitched(fallback.name),
                                  );
                                } else {
                                  AppUtils.showInfoSnackBar(
                                    context,
                                    AppLocalizations.of(context)!.preOrderPageInsufficientPointsForOrder,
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
                          AppLocalizations.of(context)!.preOrderPageInsufficientPointsWarning,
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
              const SizedBox(height: 16),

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
                    Icon(
                      Icons.schedule,
                      size: 18,
                      color: Colors.orange.shade700,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        AppLocalizations.of(context)!.preOrderPagePaymentSameDayReminder,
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
              const SizedBox(height: 16),

              TextFormField(
                controller: _noteController,
                decoration: InputDecoration(
                  labelText: AppLocalizations.of(context)!.preOrderPageNoteLabel,
                  border: const OutlineInputBorder(),
                ),
                maxLines: 2,
              ),

              const SizedBox(height: 24),

              if (_hasPlantProductItems) ...[
                OrderTermsConfirmation(
                  confirmed: _isConfirmed,
                  onChanged: (value) {
                    setState(() {
                      _isConfirmed = value;
                    });
                  },
                ),
                const SizedBox(height: 24),
              ],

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
                            AppLocalizations.of(context)!.preOrderPageCheckout,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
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
