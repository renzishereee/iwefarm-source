import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/processed_ginseng_product.dart';
import 'package:iwefarm/features/dashboard/services/processed_product_service.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/processed_product_detail_page.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/cart/services/cart_service.dart';
import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:iwefarm/features/order/presentation/pages/pre_order_page.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ProcessedProductPage extends StatefulWidget {
  const ProcessedProductPage({Key? key}) : super(key: key);

  @override
  State<ProcessedProductPage> createState() => _ProcessedProductPageState();
}

class _ProcessedProductPageState extends State<ProcessedProductPage> {
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );
  final ScrollController _scrollController = ScrollController();

  final List<ProcessedGinsengProduct> _products = [];
  int _currentPage = 1;
  bool _isLoading = false;
  bool _hasMore = true;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _fetchProducts();
  }

  Color? _parseHexColor(String? hex) {
    if (hex == null) return null;
    try {
      var cleaned = hex.replaceAll('#', '').toUpperCase();
      if (cleaned.length == 6) cleaned = 'FF$cleaned';
      if (cleaned.length == 8) {
        final value = int.tryParse(cleaned, radix: 16);
        return value == null ? null : Color(value);
      }
    } catch (_) {}
    return null;
  }

  Color _textColorForBackground(Color background) {
    final lum = background.computeLuminance();
    return lum > 0.5 ? Colors.black : Colors.white;
  }

  @override
  void dispose() {
    _refreshController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _fetchProducts({bool isRefresh = false}) async {
    if (_isLoading) return;

    setState(() => _isLoading = true);

    try {
      final products = await ProcessedProductService.fetchProcessedProducts(
        page: isRefresh ? 1 : _currentPage,
        limit: 10,
      );

      setState(() {
        if (isRefresh) {
          _products.clear();
          _currentPage = 1;
        }
        _products.addAll(products);
        _currentPage++;
        _hasMore = products.length >= 10;
      });

      if (isRefresh) {
        _refreshController.refreshCompleted();
      } else {
        _refreshController.loadComplete();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!.processedProductPageLoadError,
            ),
          ),
        );
      }

      if (isRefresh) {
        _refreshController.refreshFailed();
      } else {
        _refreshController.loadFailed();
      }
    } finally {
      setState(() => _isLoading = false);
    }
  }

  void _onRefresh() async {
    _fetchProducts(isRefresh: true);
  }

  void _onLoading() async {
    if (_hasMore) {
      _fetchProducts();
    } else {
      _refreshController.loadNoData();
    }
  }

  List<ProcessedGinsengProduct> _filteredProducts() {
    if (_searchQuery.trim().isEmpty) return _products;
    final q = _searchQuery.toLowerCase();
    return _products.where((p) => p.name.toLowerCase().contains(q)).toList();
  }

  void _onBackPressed() {
    Navigator.pushNamedAndRemoveUntil(
      context,
      '/home_with_index',
      (route) => false,
      arguments: 0,
    );
  }

  Future<void> _addToCart(ProcessedGinsengProduct product) async {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF16A249)),
          ),
    );

    try {
      final (success, message) = await CartService.addToCart(
        'processed_ginseng_product',
        product.id,
        1,
      );

      if (!mounted) return;
      Navigator.of(context).pop();

      if (success) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(message),
            backgroundColor: Colors.green,
            duration: const Duration(seconds: 2),
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(message),
            backgroundColor: Colors.red,
            duration: const Duration(seconds: 2),
          ),
        );
      }
    } catch (e) {
      if (!mounted) return;
      Navigator.of(context).pop();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(
              context,
            )!.processedProductPageGenericError(e.toString()),
          ),
          backgroundColor: Colors.red,
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  Future<void> _buyNow(ProcessedGinsengProduct product) async {
    final prefs = await SharedPreferences.getInstance();
    if (!mounted) return;
    final accessToken = prefs.getString('access_token') ?? '';

    if (accessToken.isEmpty) {
      showDialog(
        context: context,
        builder:
            (context) => AlertDialog(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              title: Text(
                AppLocalizations.of(
                  context,
                )!.processedProductPageLoginRequiredTitle,
              ),
              content: Text(
                AppLocalizations.of(
                  context,
                )!.processedProductPageLoginRequiredContent,
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: Text(
                    AppLocalizations.of(context)!.processedProductPageCancel,
                  ),
                ),
                ElevatedButton(
                  onPressed: () {
                    Navigator.of(context).pop();
                    Navigator.of(context).pushNamed('/auth');
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green[600],
                    foregroundColor: Colors.white,
                  ),
                  child: Text(
                    AppLocalizations.of(context)!.processedProductPageLogin,
                  ),
                ),
              ],
            ),
      );
      return;
    }

    try {
      final (success, message) = await CartService.addToCart(
        'processed_ginseng_product',
        product.id,
        1,
        isFromBuyNow: true,
      );

      if (!success) {
        if (mounted) {
          AppUtils.showErrorSnackBar(context, message);
        }
        return;
      }

      final fullCart = await CartService.fetchCart();

      if (fullCart.items.isEmpty) {
        if (mounted) {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.processedProductPageCartFetchError,
          );
        }
        return;
      }

      final addedItem = fullCart.items.lastWhere(
        (item) =>
            item.productId == product.id &&
            item.itemType == 'processed_ginseng_product',
        orElse: () => fullCart.items.last,
      );

      final buyNowCart = Cart(
        items: [addedItem],
        total: addedItem.itemTotal.toDouble(),
      );

      if (mounted) {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder:
                (context) => PreOrderPage(
                  cart: buyNowCart,
                  buyNowMode: true,
                  onOrderSuccess: () {
                  },
                ),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(
            context,
          )!.processedProductPageGenericError(e.toString()),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.processedProductPageTitle,
        showBackButton: true,
        onBackPressed: _onBackPressed,
        showNotification: true,
        showCart: true,
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Container(
              height: 48,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
              ),
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(
                children: [
                  Icon(Icons.search, color: Colors.grey.shade600),
                  const SizedBox(width: 12),
                  Expanded(
                    child: TextField(
                      onChanged:
                          (value) => setState(() => _searchQuery = value),
                      style: TextStyle(
                        color: Colors.grey.shade800,
                        fontSize: 16,
                      ),
                      decoration: InputDecoration(
                        hintText:
                            AppLocalizations.of(
                              context,
                            )!.processedProductPageSearchHint,
                        hintStyle: TextStyle(
                          color: Colors.grey.shade600,
                          fontSize: 16,
                        ),
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                        isCollapsed: true,
                        isDense: true,
                        contentPadding: EdgeInsets.zero,
                      ),
                      cursorColor: AppColors.lightPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ),

          Expanded(
            child: NotificationListener<ScrollNotification>(
              onNotification: (scrollInfo) {
                if (scrollInfo.metrics.pixels >=
                        scrollInfo.metrics.maxScrollExtent - 300 &&
                    _hasMore &&
                    !_isLoading &&
                    _searchQuery.trim().isEmpty) {
                  _fetchProducts();
                }
                return false;
              },
              child: SmartRefresher(
                controller: _refreshController,
                enablePullDown: true,
                enablePullUp: true,
                onRefresh: _onRefresh,
                onLoading: _onLoading,
                header: const WaterDropHeader(
                  complete: Icon(Icons.check, color: Colors.green),
                  waterDropColor: Colors.green,
                ),
                footer: CustomFooter(
                  builder: (BuildContext context, LoadStatus? mode) {
                    if (mode != LoadStatus.loading)
                      return const SizedBox.shrink();
                    return const SizedBox(
                      height: 60.0,
                      child: Center(child: CircularProgressIndicator()),
                    );
                  },
                ),
                child:
                    _filteredProducts().isEmpty && !_isLoading
                        ? Center(
                          child: Text(
                            AppLocalizations.of(
                              context,
                            )!.processedProductPageEmpty,
                            style: const TextStyle(
                              color: Colors.grey,
                              fontSize: 16,
                            ),
                          ),
                        )
                        : Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          child: GridView.builder(
                            gridDelegate:
                                const SliverGridDelegateWithFixedCrossAxisCount(
                                  crossAxisCount: 2,
                                  crossAxisSpacing: 12,
                                  mainAxisSpacing: 12,
                                  childAspectRatio: 0.68,
                                ),
                            itemCount: _filteredProducts().length,
                            itemBuilder: (context, index) {
                              return _buildProductCard(
                                _filteredProducts()[index],
                              );
                            },
                          ),
                        ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductCard(ProcessedGinsengProduct product) {
    final rawImages = product.images;
    final imageUrl =
        rawImages is List && rawImages.isNotEmpty
            ? rawImages.first?.toString()
            : null;

    final bool isFeatured = product.isFeatured;

    return InkWell(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder:
                (context) => ProcessedProductDetailScreen(product: product),
          ),
        );
      },
      borderRadius: BorderRadius.circular(12),
      child: Stack(
        children: [
          Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              boxShadow:
                  isFeatured
                      ? [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.1),
                          blurRadius: 4,
                          offset: const Offset(0, 2),
                        ),
                      ]
                      : [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.1),
                          blurRadius: 4,
                          offset: const Offset(0, 2),
                        ),
                      ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (imageUrl != null)
                  Expanded(
                    flex: 5,
                    child: ClipRRect(
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(12),
                      ),
                      child: Image.network(
                        imageUrl,
                        width: double.infinity,
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) {
                          return Container(
                            color: Colors.grey.shade200,
                            alignment: Alignment.center,
                            child: Icon(
                              Icons.broken_image,
                              size: 48,
                              color: Colors.grey.shade400,
                            ),
                          );
                        },
                      ),
                    ),
                  )
                else
                  Expanded(
                    flex: 5,
                    child: Container(
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: Colors.grey.shade200,
                        borderRadius: const BorderRadius.vertical(
                          top: Radius.circular(12),
                        ),
                      ),
                      child: Icon(
                        Icons.local_florist,
                        size: 48,
                        color: Colors.grey.shade400,
                      ),
                    ),
                  ),
                Expanded(
                  flex: 4,
                  child: Padding(
                    padding: const EdgeInsets.all(6),
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.max,
                          children: [
                            Expanded(
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (product.tag != null &&
                                      product.tag!.isNotEmpty) ...[
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      margin: const EdgeInsets.only(right: 6),
                                      decoration: BoxDecoration(
                                        color:
                                            _parseHexColor(product.color) ??
                                            Colors.grey,
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: Text(
                                        product.displayTag!,
                                        style: TextStyle(
                                          fontSize: 9,
                                          fontWeight: FontWeight.w700,
                                          color: _textColorForBackground(
                                            _parseHexColor(product.color) ??
                                                Colors.grey,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                  Expanded(
                                    child: Text(
                                      product.displayName,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 10,
                                        fontWeight:
                                            isFeatured
                                                ? FontWeight.w700
                                                : FontWeight.w600,
                                        color: Colors.black87,
                                        height: 1.1,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 2),
                            SizedBox(
                              height: 34,
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Row(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.center,
                                    children: [
                                      Flexible(
                                        fit: FlexFit.loose,
                                        child: Text.rich(
                                          TextSpan(
                                            children: [
                                              TextSpan(
                                                text:
                                                    AppUtils.formatNumberWithDot(
                                                      product.price,
                                                    ),
                                                style: const TextStyle(
                                                  fontSize: 14,
                                                  fontWeight: FontWeight.w700,
                                                  color: Color(0xFF16A249),
                                                  height: 1.0,
                                                ),
                                              ),
                                              TextSpan(
                                                text: 'đ',
                                                style: const TextStyle(
                                                  fontSize: 10,
                                                  fontWeight: FontWeight.w700,
                                                  color: Color(0xFF16A249),
                                                  height: 1.0,
                                                ),
                                              ),
                                            ],
                                          ),
                                          maxLines: 1,
                                          softWrap: false,
                                          overflow: TextOverflow.visible,
                                        ),
                                      ),

                                      if (product.initSellingPrice > 0 &&
                                          product.percentDiscount > 0) ...[
                                        ConstrainedBox(
                                          constraints: BoxConstraints(
                                            maxWidth:
                                                constraints.maxWidth * 0.3,
                                          ),
                                          child: Align(
                                            alignment: Alignment.centerLeft,
                                            child: Text(
                                              AppUtils.formatNumberWithDot(
                                                product.initSellingPrice,
                                              ),
                                              style: TextStyle(
                                                fontSize: 12,
                                                fontWeight: FontWeight.w400,
                                                color: Colors.grey.shade600,
                                                decoration:
                                                    TextDecoration.lineThrough,
                                                decorationColor:
                                                    Colors.grey.shade600,
                                                height: 1.0,
                                              ),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              textAlign: TextAlign.right,
                                            ),
                                          ),
                                        ),
                                      ],

                                      if (product.percentDiscount > 0) ...[
                                        const SizedBox(width: 6),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 4,
                                            vertical: 2,
                                          ),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFFFF424E),
                                            borderRadius: BorderRadius.circular(
                                              4,
                                            ),
                                          ),
                                          child: Text(
                                            '-${product.percentDiscount.toStringAsFixed(0)}%',
                                            style: const TextStyle(
                                              fontSize: 8,
                                              fontWeight: FontWeight.w700,
                                              color: Colors.white,
                                              height: 1.0,
                                            ),
                                            textAlign: TextAlign.right,
                                          ),
                                        ),
                                      ],
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                ],
                              ),
                            ),
                            const SizedBox(height: 6),
                            SizedBox(
                              height: 26,
                              child: Row(
                                children: [
                                  Container(
                                    height: 26,
                                    width: 36,
                                    decoration: BoxDecoration(
                                      border: Border.all(
                                        color: Colors.grey.shade300,
                                      ),
                                      borderRadius: BorderRadius.circular(5),
                                    ),
                                    child: InkWell(
                                      onTap: () => _addToCart(product),
                                      borderRadius: BorderRadius.circular(5),
                                      child: Icon(
                                        Icons.shopping_cart_outlined,
                                        size: 15,
                                        color: Colors.grey.shade700,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: ElevatedButton(
                                      onPressed: () => _buyNow(product),
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: Color(0xFF16A249),
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(
                                            5,
                                          ),
                                        ),
                                        padding: EdgeInsets.symmetric(
                                          horizontal: 2,
                                          vertical: 0,
                                        ),
                                        minimumSize: Size(0, 26),
                                        tapTargetSize:
                                            MaterialTapTargetSize.shrinkWrap,
                                      ),
                                      child: FittedBox(
                                        fit: BoxFit.scaleDown,
                                        child: Text(
                                          AppLocalizations.of(
                                            context,
                                          )!.processedProductPageBuyNow,
                                          style: TextStyle(
                                            fontSize: 9,
                                            fontWeight: FontWeight.w600,
                                            color: Colors.white,
                                            height: 1.0,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ),
                ),
              ],
            ),
          ),
          if (isFeatured)
            Positioned(
              top: 8,
              right: 8,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFD700),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.star, size: 12, color: Colors.black),
                    const SizedBox(width: 2),
                    Text(
                      AppLocalizations.of(
                        context,
                      )!.processedProductPageFeatured,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: Colors.black,
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}
