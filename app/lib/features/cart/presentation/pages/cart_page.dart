import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import '../widgets/widgets.dart';
import '../widgets/processed_product_cart_item_widget.dart';
import '../widgets/cart_fee_selection_dialog.dart';
import 'package:iwefarm/features/cart/services/cart_service.dart';
import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/features/order/presentation/pages/pre_order_page.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class CartPage extends StatefulWidget {
  const CartPage({super.key});

  static final ValueNotifier<int> refreshNotifier = ValueNotifier<int>(0);

  @override
  State<CartPage> createState() => _CartPageState();
}

class _CartPageState extends State<CartPage> {
  Cart? _cart;
  bool _isLoading = true;
  String? _error;
  bool _isLoggedIn = false;
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );

  Set<int> _selectedItems = {};
  bool _selectAll = false;
  bool _isUpdatingQuantity = false;
  bool _selectionInitialized = false;

  @override
  void initState() {
    super.initState();
    _checkAuthAndLoadCart();
    CartPage.refreshNotifier.addListener(_externalRefreshListener);
  }

  Future<void> _checkAuthAndLoadCart() async {
    final prefs = await SharedPreferences.getInstance();
    final accessToken = prefs.getString('access_token') ?? '';

    setState(() {
      _isLoggedIn = accessToken.isNotEmpty;
    });

    if (_isLoggedIn) {
      await _loadCartData();
    } else {
      setState(() {
        _isLoading = false;
      });
    }
  }

  Future<void> _loadCartData() async {
    try {
      if (!mounted) return;
      final previousSelectedItems = Set<int>.from(_selectedItems);

      setState(() {
        _isLoading = true;
        _error = null;
      });

      final response = await CartService.fetchCart();

      setState(() {
        _cart = response;
        _isLoading = false;
        if (_cart == null || _cart!.items.isEmpty) {
          _selectedItems.clear();
          _selectAll = false;
        } else if (!_selectionInitialized) {
          _selectionInitialized = true;
          _selectedItems = Set.from(_cart!.items.map((item) => item.id));
          _selectAll = true;
        } else {
          final currentItemIds = _cart!.items.map((item) => item.id).toSet();
          _selectedItems = previousSelectedItems.intersection(currentItemIds);
          _selectAll = _selectedItems.length == _cart!.items.length;
        }
      });
    } catch (e) {
      setState(() {
        _error = 'Error: $e';
        _isLoading = false;
      });
    }
  }

  Future<void> refresh() async {
    await _loadCartData();
  }

  void _externalRefreshListener() {
    _loadCartData();
  }

  Future<void> _onRefresh() async {
    try {
      await _loadCartData();
      _refreshController.refreshCompleted();
    } catch (_) {
      _refreshController.refreshFailed();
    }
  }

  Future<void> _updateQuantity(int cartItemId, int newQuantity) async {
    if (_isUpdatingQuantity) return;
    _isUpdatingQuantity = true;

    try {
      String result = await CartService.updateCartItemQuantity(
        cartItemId,
        newQuantity,
      );
      if (result != 'success') {
        if (mounted) {
          AppUtils.showErrorSnackBar(context, result);
        }
        return;
      }

      await _loadCartData();
    } catch (e) {
      final message =
          e is Exception
              ? e.toString().replaceFirst('Exception: ', '')
              : 'Error: $e';
      if (mounted) {
        AppUtils.showErrorSnackBar(context, message);
      }
    } finally {
      _isUpdatingQuantity = false;
    }
  }

  Future<void> _removeItem(int cartItemId) async {
    try {
      await CartService.removeCartItem(cartItemId);
      await _loadCartData();
    } catch (e) {
      final message =
          e is Exception
              ? e.toString().replaceFirst('Exception: ', '')
              : 'Error: $e';
      if (mounted) {
        AppUtils.showErrorSnackBar(context, message);
      }
    }
  }

  Future<void> _showFeeEditDialog(CartItem cartItem) async {
    if (!cartItem.hasFeeOptions) return;

    await showDialog<bool>(
      context: context,
      builder: (BuildContext context) {
        return CartFeeSelectionDialog(
          feeOptions: cartItem.feeOptions,
          currentCareFeeOptionId: cartItem.careFeeOptionId,
          currentInsuranceFeeOptionId: cartItem.insuranceFeeOptionId,
          onUpdated: (careFeeOptionId, insuranceFeeOptionId) async {
            Navigator.of(context).pop();
            await _updateFeeOptions(
              cartItem.id,
              careFeeOptionId,
              insuranceFeeOptionId,
            );
          },
        );
      },
    );
  }

  Future<void> _updateFeeOptions(
    int cartItemId,
    int? careFeeOptionId,
    int? insuranceFeeOptionId,
  ) async {
    try {
      String result = await CartService.updateCartItemFeeOptions(
        cartItemId,
        careFeeOptionId: careFeeOptionId,
        insuranceFeeOptionId: insuranceFeeOptionId,
      );

      if (result != 'success') {
        if (mounted) {
          AppUtils.showErrorSnackBar(context, result);
        }
        return;
      }

      if (mounted) {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.cartPageFeeUpdateSuccess);
      }

      await _loadCartData();
    } catch (e) {
      final message =
          e is Exception
              ? e.toString().replaceFirst('Exception: ', '')
              : 'Error: $e';
      if (mounted) {
        AppUtils.showErrorSnackBar(context, message);
      }
    }
  }

  void _onCheckout() {
    if (_cart == null || _cart!.items.isEmpty) {
      AppUtils.showInfoSnackBar(context, AppLocalizations.of(context)!.cartPageEmptyCartMessage);
      return;
    }

    if (_selectedItems.isEmpty) {
      AppUtils.showInfoSnackBar(context, AppLocalizations.of(context)!.cartPageSelectAtLeastOne);
      return;
    }

    final selectedCartItems =
        _cart!.items.where((item) => _selectedItems.contains(item.id)).toList();
    final selectedCart = Cart(
      items: selectedCartItems,
      total: Cart.selectedTotal(selectedCartItems),
    );

    Navigator.of(context).push(
      MaterialPageRoute(
        builder:
            (context) => PreOrderPage(
              cart: selectedCart,
              onOrderSuccess: () {
                CartPage.refreshNotifier.value++;
              },
            ),
      ),
    );
  }

  void _toggleSelectAll() {
    setState(() {
      _selectAll = !_selectAll;
      if (_selectAll) {
        _selectedItems = Set.from(_cart!.items.map((item) => item.id));
      } else {
        _selectedItems.clear();
      }
    });
  }

  void _toggleItemSelection(int itemId, bool? selected) {
    setState(() {
      if (selected == true) {
        _selectedItems.add(itemId);
      } else {
        _selectedItems.remove(itemId);
      }
      _selectAll = _selectedItems.length == _cart!.items.length;
    });
  }

  void _onContinueShopping() {
    Navigator.of(context).pushNamed('/home_with_index', arguments: 0);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F5F5),
      appBar: AppBar(
        backgroundColor: AppColors.lightPrimary,
        elevation: 0,
        title: Text(
          AppLocalizations.of(context)!.cartPageTitle,
          style: const TextStyle(
            color: Colors.black,
            fontSize: 18,
            fontWeight: FontWeight.w600,
          ),
        ),
        centerTitle: true,
        actions: [
          if (_cart != null && _cart!.items.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.refresh, color: Colors.black),
              onPressed: _loadCartData,
            ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (!_isLoggedIn) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.shopping_cart_outlined,
              size: 80,
              color: Colors.grey[400],
            ),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.cartPageLoginRequiredTitle,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w600,
                color: Colors.grey[700],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.cartPageLoginRequiredMessage,
              style: TextStyle(fontSize: 14, color: Colors.grey[600]),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => Navigator.of(context).pushNamed('/auth'),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(
                  horizontal: 32,
                  vertical: 12,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              child: Text(AppLocalizations.of(context)!.cartPageLoginNow),
            ),
          ],
        ),
      );
    }

    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF4CAF50)),
        ),
      );
    }

    if (_error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.error_outline, size: 64, color: Colors.red[400]),
            const SizedBox(height: 16),
            Text(
              _error!,
              style: TextStyle(fontSize: 16, color: Colors.red[600]),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _loadCartData,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
              ),
              child: const Text('Retry'),
            ),
          ],
        ),
      );
    }

    if (_cart == null || _cart!.items.isEmpty) {
      return EmptyCartWidget(onContinueShopping: _onContinueShopping);
    }

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          color: Colors.white,
          child: Row(
            children: [
              Checkbox(
                value: _selectAll,
                onChanged: (value) => _toggleSelectAll(),
                activeColor: const Color(0xFF4CAF50),
              ),
              Text(
                AppLocalizations.of(context)!.cartPageSelectAll,
                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500),
              ),
              const Spacer(),
              Text(
                AppLocalizations.of(context)!.cartPageItemCount(_selectedItems.length, _cart!.items.length),
                style: TextStyle(fontSize: 14, color: Colors.grey[600]),
              ),
            ],
          ),
        ),
        const Divider(height: 1),

        Expanded(
          child: SmartRefresher(
            controller: _refreshController,
            onRefresh: _onRefresh,
            header: const WaterDropHeader(
              waterDropColor: Color(0xFF4CAF50),
              complete: Icon(Icons.check, color: Color(0xFF4CAF50)),
            ),
            child: ListView.builder(
              padding: const EdgeInsets.only(top: 8),
              itemCount: _cart!.items.length,
              itemBuilder: (context, index) {
                final cartItem = _cart!.items[index];

                if (cartItem.itemType == 'processed_ginseng_product') {
                  return ProcessedProductCartItemWidget(
                    cartItem: cartItem,
                    isSelected: _selectedItems.contains(cartItem.id),
                    onSelectionChanged:
                        (selected) =>
                            _toggleItemSelection(cartItem.id, selected),
                    onIncrement:
                        () =>
                            _updateQuantity(cartItem.id, cartItem.quantity + 1),
                    onDecrement:
                        () =>
                            _updateQuantity(cartItem.id, cartItem.quantity - 1),
                    onRemove: () => _showRemoveDialog(cartItem),
                  );
                } else {
                  return CartItemWidget(
                    cartItem: cartItem,
                    isSelected: _selectedItems.contains(cartItem.id),
                    onSelectionChanged:
                        (selected) =>
                            _toggleItemSelection(cartItem.id, selected),
                    onIncrement:
                        () =>
                            _updateQuantity(cartItem.id, cartItem.quantity + 1),
                    onDecrement:
                        () =>
                            _updateQuantity(cartItem.id, cartItem.quantity - 1),
                    onRemove: () => _showRemoveDialog(cartItem),
                    onFeeEdit:
                        cartItem.itemType == 'product' && cartItem.hasFeeOptions
                            ? () => _showFeeEditDialog(cartItem)
                            : null,
                  );
                }
              },
            ),
          ),
        ),

        CartSummaryWidget(
          cart: Cart(
            items:
                _cart!.items
                    .where((item) => _selectedItems.contains(item.id))
                    .toList(),
            total: Cart.selectedTotal(
              _cart!.items
                  .where((item) => _selectedItems.contains(item.id))
                  .toList(),
            ),
          ),
          onCheckout: _onCheckout,
        ),
      ],
    );
  }

  @override
  void dispose() {
    _refreshController.dispose();
    CartPage.refreshNotifier.removeListener(_externalRefreshListener);
    super.dispose();
  }

  void _showRemoveDialog(CartItem cartItem) {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          insetPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 24,
          ),
          title: Text(
            AppLocalizations.of(context)!.cartPageRemoveDialogTitle,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
          content: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: SingleChildScrollView(
              child: Text(
                AppLocalizations.of(context)!.cartPageRemoveDialogMessage(cartItem.product.displayName),
              ),
            ),
          ),
          actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
          actions: [
            OverflowBar(
              spacing: 8,
              overflowSpacing: 8,
              children: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: Text(AppLocalizations.of(context)!.cartPageCancel),
                ),
                TextButton(
                  onPressed: () {
                    Navigator.pop(context);
                    _removeItem(cartItem.id);
                  },
                  child: Text(
                    AppLocalizations.of(context)!.cartPageDelete,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: Colors.red),
                  ),
                ),
              ],
            ),
          ],
        );
      },
    );
  }
}
