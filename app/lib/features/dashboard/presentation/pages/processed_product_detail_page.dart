import 'package:flutter/material.dart';
import 'package:iwefarm/models/processed_ginseng_product.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:iwefarm/core/core.dart';
import 'package:flutter_html/flutter_html.dart';
import 'dart:convert';
import 'package:iwefarm/features/cart/services/cart_service.dart';
import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/order/presentation/pages/pre_order_page.dart';

class ProcessedProductDetailScreen extends StatefulWidget {
  final ProcessedGinsengProduct product;

  const ProcessedProductDetailScreen({Key? key, required this.product})
    : super(key: key);

  @override
  State<ProcessedProductDetailScreen> createState() =>
      _ProcessedProductDetailScreenState();
}

class _ProcessedProductDetailScreenState
    extends State<ProcessedProductDetailScreen> {
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );
  late final PageController _pageController;
  int _currentPage = 0;
  int _quantity = 1;
  bool _isDescriptionExpanded = false;

  Future<void> _buyNow() async {
    try {
      final (success, message) = await CartService.addToCart(
        'processed_ginseng_product',
        widget.product.id,
        _quantity,
        isFromBuyNow: true,
      );
      if (!context.mounted) return;

      if (!success) {
        if (mounted) {
          AppUtils.showErrorSnackBar(context, message);
        }
        return;
      }

      final fullCart = await CartService.fetchCart();
      if (!context.mounted) return;

      if (fullCart.items.isEmpty) {
        if (mounted) {
          AppUtils.showErrorSnackBar(
            context,
            AppLocalizations.of(context)!.processedProductDetailPageCartFetchError,
          );
        }
        return;
      }

      final addedItem = fullCart.items.lastWhere(
        (item) =>
            item.productId == widget.product.id &&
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
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.processedProductDetailPageGenericError(e.toString()));
      }
    }
  }

  void _onRefresh() async {
    await Future.delayed(const Duration(milliseconds: 1000));
    _refreshController.refreshCompleted();
  }

  Future<(bool, String)> _addToCart() async {
    final result = await CartService.addToCart(
      'processed_ginseng_product',
      widget.product.id,
      _quantity,
    );
    return result;
  }

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
  }

  Widget _imageWidgetForSrc(
    String src, {
    BoxFit fit = BoxFit.contain,
    double? height,
    double? width,
  }) {
    final trimmedSrc = src.trim();
    if (trimmedSrc.startsWith('data:')) {
      try {
        final base64Part = trimmedSrc.split(',').last;
        final bytes = base64Decode(base64Part);
        return Image.memory(bytes, fit: fit, width: width, height: height);
      } catch (e) {
      }
    }

    return Image.network(
      src,
      fit: fit,
      width: width,
      height: height,
      loadingBuilder: (context, child, progress) {
        if (progress == null) return child;
        return Center(
          child: CircularProgressIndicator(
            value:
                progress.expectedTotalBytes != null
                    ? progress.cumulativeBytesLoaded /
                        (progress.expectedTotalBytes ?? 1)
                    : null,
          ),
        );
      },
      errorBuilder:
          (context, error, stackTrace) => Container(
            color: Colors.black,
            child: const Center(
              child: Icon(Icons.broken_image, color: Colors.white, size: 48),
            ),
          ),
    );
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  List<String> get _imageUrls {
    final rawImages = widget.product.images;
    if (rawImages is! List) return [];
    return rawImages
        .map((image) => image?.toString() ?? '')
        .where((image) => image.isNotEmpty)
        .toList();
  }

  Future<void> _promptQuantity() async {
    final controller = TextEditingController(text: '$_quantity');
    final int stock = widget.product.stock;
    final result = await showDialog<int>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: Text(AppLocalizations.of(ctx)!.processedProductDetailPageQuantityDialogTitle),
            content: TextField(
              controller: controller,
              autofocus: true,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(ctx)!.processedProductDetailPageQuantityHint,
                helperText: stock > 0 ? AppLocalizations.of(ctx)!.processedProductDetailPageRemainingStock(stock) : null,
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
                child: Text(AppLocalizations.of(ctx)!.processedProductDetailPageCancel),
              ),
              ElevatedButton(
                onPressed:
                    () => Navigator.pop(
                      ctx,
                      int.tryParse(controller.text.trim()) ?? 0,
                    ),
                child: Text(AppLocalizations.of(ctx)!.processedProductDetailPageConfirm),
              ),
            ],
          ),
    );
    if (result == null) return;
    var q = result;
    if (q < 1) q = 1;
    if (stock > 0 && q > stock) q = stock;
    if (mounted) setState(() => _quantity = q);
  }

  @override
  Widget build(BuildContext context) {
    final imageUrls = _imageUrls;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: const CommonAppBar(
        title: '',
        showBackButton: true,
        showNotification: true,
        showCart: true,
      ),
      body: SmartRefresher(
        controller: _refreshController,
        onRefresh: _onRefresh,
        header: const WaterDropHeader(
          waterDropColor: Colors.green,
          complete: Icon(Icons.check, color: Colors.green),
        ),
        child: SingleChildScrollView(
          child: Column(
            children: [
              SizedBox(
                height: 300.0,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (imageUrls.isNotEmpty)
                      PageView.builder(
                        controller: _pageController,
                        itemCount: imageUrls.length,
                        onPageChanged:
                            (index) => setState(() => _currentPage = index),
                        itemBuilder: (context, index) {
                          return GestureDetector(
                            onTap: () => _openGalleryViewer(index),
                            child: Hero(
                              tag: '${widget.product.id}_img_$index',
                              child: _imageWidgetForSrc(
                                imageUrls[index],
                                fit: BoxFit.cover,
                              ),
                            ),
                          );
                        },
                      )
                    else
                      Container(
                        color: Colors.grey.shade200,
                        child: Icon(
                          Icons.local_florist,
                          size: 80,
                          color: Colors.grey.shade400,
                        ),
                      ),
                    if (imageUrls.length > 1)
                      Positioned(
                        left: 0,
                        right: 0,
                        bottom: 12,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: List.generate(
                            imageUrls.length,
                            (index) => AnimatedContainer(
                              duration: const Duration(milliseconds: 200),
                              margin: const EdgeInsets.symmetric(
                                horizontal: 4.0,
                              ),
                              width: _currentPage == index ? 10.0 : 8.0,
                              height: _currentPage == index ? 10.0 : 8.0,
                              decoration: BoxDecoration(
                                color:
                                    _currentPage == index
                                        ? Colors.white
                                        : Colors.white70,
                                shape: BoxShape.circle,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),

              Padding(
                padding: const EdgeInsets.all(24.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.product.displayName,
                      style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.bold,
                        color: Colors.grey[800],
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${widget.product.price.toStringAsFixed(0).replaceAllMapped(RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'), (Match m) => '${m[1]}.')} VND',
                      softWrap: true,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: Colors.green,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color:
                            widget.product.stock > 0
                                ? Colors.green.shade50
                                : Colors.red.shade50,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color:
                              widget.product.stock > 0
                                  ? Colors.green.shade200
                                  : Colors.red.shade200,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            widget.product.stock > 0
                                ? Icons.check_circle
                                : Icons.error,
                            color:
                                widget.product.stock > 0
                                    ? Colors.green
                                    : Colors.red,
                            size: 20,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            widget.product.stock > 0
                                ? AppLocalizations.of(context)!.processedProductDetailPageInStock(widget.product.stock)
                                : AppLocalizations.of(context)!.processedProductDetailPageOutOfStock,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              color:
                                  widget.product.stock > 0
                                      ? Colors.green.shade700
                                      : Colors.red.shade700,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      AppLocalizations.of(context)!.processedProductDetailPageDescriptionTitle,
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: Colors.grey[800],
                      ),
                    ),
                    const SizedBox(height: 8),
                    _buildDescriptionText(),
                    const SizedBox(height: 20),
                    if (widget.product.slug?.isNotEmpty == true)
                      _buildDetailRow(AppLocalizations.of(context)!.processedProductDetailPageProductCode, widget.product.slug!),
                    _buildDetailRow(
                      AppLocalizations.of(context)!.processedProductDetailPageStockStatus,
                      widget.product.stock > 0
                          ? AppLocalizations.of(context)!.processedProductDetailPageStockAvailable(widget.product.stock)
                          : AppLocalizations.of(context)!.processedProductDetailPageOutOfStock,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: Container(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          boxShadow: [
            BoxShadow(
              color: Colors.grey.withOpacity(0.2),
              spreadRadius: 2,
              blurRadius: 5,
              offset: const Offset(0, -3),
            ),
          ],
        ),
        child: SafeArea(
          top: false,
          child: Row(
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                GestureDetector(
                  onTap:
                      widget.product.stock > 0 && _quantity > 1
                          ? () {
                            setState(() {
                              _quantity--;
                            });
                          }
                          : null,
                  child: Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.1),
                          blurRadius: 4,
                          offset: const Offset(0, 1),
                        ),
                      ],
                    ),
                    child: Icon(
                      Icons.remove,
                      size: 18,
                      color:
                          widget.product.stock > 0 && _quantity > 1
                              ? Colors.grey.shade600
                              : Colors.grey.shade400,
                    ),
                  ),
                ),
                InkWell(
                  onTap: widget.product.stock > 0 ? _promptQuantity : null,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    child: Text(
                      _quantity.toString(),
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                        color:
                            widget.product.stock > 0
                                ? Colors.black87
                                : Colors.grey,
                      ),
                    ),
                  ),
                ),
                GestureDetector(
                  onTap:
                      widget.product.stock > 0 &&
                              _quantity < widget.product.stock
                          ? () {
                            setState(() {
                              _quantity++;
                            });
                          }
                          : null,
                  child: Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.1),
                          blurRadius: 4,
                          offset: const Offset(0, 1),
                        ),
                      ],
                    ),
                    child: Icon(
                      Icons.add,
                      size: 18,
                      color:
                          widget.product.stock > 0 &&
                                  _quantity < widget.product.stock
                              ? Colors.green.shade600
                              : Colors.grey.shade400,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(width: 16),
            Container(
              width: 56,
              height: 56,
              child: ElevatedButton(
                onPressed:
                    widget.product.stock > 0
                        ? () async {
                          final prefs = await SharedPreferences.getInstance();
                          final accessToken =
                              prefs.getString('access_token') ?? '';
                          if (!context.mounted) return;

                          if (accessToken.isEmpty) {
                            showDialog(
                              context: context,
                              builder:
                                  (context) => AlertDialog(
                                    insetPadding: const EdgeInsets.symmetric(
                                      horizontal: 16,
                                      vertical: 24,
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    title: Text(AppLocalizations.of(context)!.processedProductDetailPageLoginRequiredTitle),
                                    content: Text(
                                      AppLocalizations.of(context)!.processedProductDetailPageLoginRequiredAddToCart,
                                    ),
                                    actions: [
                                      OverflowBar(
                                        spacing: 8,
                                        overflowSpacing: 8,
                                        children: [
                                          TextButton(
                                            onPressed:
                                                () =>
                                                    Navigator.of(context).pop(),
                                            child: Text(AppLocalizations.of(context)!.processedProductDetailPageCancel),
                                          ),
                                          ElevatedButton(
                                            onPressed: () {
                                              Navigator.of(context).pop();
                                              Navigator.of(
                                                context,
                                              ).pushNamed('/auth');
                                            },
                                            style: ElevatedButton.styleFrom(
                                              backgroundColor:
                                                  Colors.green[600],
                                              foregroundColor: Colors.white,
                                            ),
                                            child: Text(AppLocalizations.of(context)!.processedProductDetailPageLogin),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                            );
                            return;
                          }

                          final (success, message) = await _addToCart();
                          if (success) {
                            AppUtils.showSuccessSnackBar(
                              context,
                              AppLocalizations.of(context)!.processedProductDetailPageAddedToCart(widget.product.displayName, _quantity),
                            );
                          } else {
                            AppUtils.showErrorSnackBar(context, message);
                          }
                        }
                        : null,
                style: ElevatedButton.styleFrom(
                  backgroundColor:
                      widget.product.stock > 0
                          ? Colors.orange[600]
                          : Colors.grey[300],
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                  padding: EdgeInsets.zero,
                  elevation: 0,
                ),
                child: Icon(
                  Icons.shopping_cart,
                  color: widget.product.stock > 0 ? Colors.white : Colors.grey,
                  size: 24,
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: SizedBox(
                height: 56,
                child: ElevatedButton(
                  onPressed:
                      widget.product.stock > 0
                          ? () async {
                            final prefs = await SharedPreferences.getInstance();
                            final accessToken =
                                prefs.getString('access_token') ?? '';
                            if (!context.mounted) return;

                            if (accessToken.isEmpty) {
                              showDialog(
                                context: context,
                                builder:
                                    (context) => AlertDialog(
                                      insetPadding: const EdgeInsets.symmetric(
                                        horizontal: 16,
                                        vertical: 24,
                                      ),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      title: Text(AppLocalizations.of(context)!.processedProductDetailPageLoginRequiredTitle),
                                      content: Text(
                                        AppLocalizations.of(context)!.processedProductDetailPageLoginRequiredBuy,
                                      ),
                                      actions: [
                                        OverflowBar(
                                          spacing: 8,
                                          overflowSpacing: 8,
                                          children: [
                                            TextButton(
                                              onPressed:
                                                  () =>
                                                      Navigator.of(
                                                        context,
                                                      ).pop(),
                                              child: Text(AppLocalizations.of(context)!.processedProductDetailPageCancel),
                                            ),
                                            ElevatedButton(
                                              onPressed: () {
                                                Navigator.of(context).pop();
                                                Navigator.of(
                                                  context,
                                                ).pushNamed('/auth');
                                              },
                                              style: ElevatedButton.styleFrom(
                                                backgroundColor:
                                                    Colors.green[600],
                                                foregroundColor: Colors.white,
                                              ),
                                              child: Text(AppLocalizations.of(context)!.processedProductDetailPageLogin),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                              );
                              return;
                            }

                            _buyNow();
                          }
                          : null,
                  style: ElevatedButton.styleFrom(
                    backgroundColor:
                        widget.product.stock > 0
                            ? AppColors.buttonColor
                            : Colors.grey[300],
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                    elevation: 0,
                  ),
                  child: Text(
                    widget.product.stock > 0 ? AppLocalizations.of(context)!.processedProductDetailPageBuyNow : AppLocalizations.of(context)!.processedProductDetailPageOutOfStock,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color:
                          widget.product.stock > 0 ? Colors.white : Colors.grey,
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

  Widget _buildDescriptionText() {
    final description = widget.product.displayDescription ?? AppLocalizations.of(context)!.processedProductDetailPageNoDescription;

    Widget _buildHtml({double? imageHeight}) {
      return Html(
        data: description,
        style: {
          "body": Style(
            margin: Margins.zero,
            padding: HtmlPaddings.zero,
            fontSize: FontSize(16),
            color: Colors.grey[600],
            lineHeight: const LineHeight(1.5),
          ),
        },
        extensions: [
          TagExtension(
            tagsToExtend: {"img"},
            builder: (extensionContext) {
              final src = extensionContext.attributes['src'] ?? '';
              final trimmedSrc = src.trim();
              if (src.isEmpty) return const SizedBox.shrink();
              if (trimmedSrc.startsWith('data:')) {
                try {
                  final base64Part = trimmedSrc.split(',').last;
                  final bytes = base64Decode(base64Part);
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8.0),
                    child: GestureDetector(
                      onTap: () => _openImageViewer(trimmedSrc),
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.memory(
                          bytes,
                          fit: BoxFit.cover,
                          width: double.infinity,
                          height: imageHeight ?? 180,
                        ),
                      ),
                    ),
                  );
                } catch (e) {
                  return const SizedBox.shrink();
                }
              }
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 8.0),
                child: GestureDetector(
                  onTap: () => _openImageViewer(src),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network(
                      src,
                      fit: BoxFit.cover,
                      width: double.infinity,
                      height: imageHeight ?? 180,
                      loadingBuilder: (context, child, loadingProgress) {
                        if (loadingProgress == null) return child;
                        return Container(
                          height: (imageHeight ?? 180) * 0.7,
                          color: Colors.grey[200],
                          child: const Center(
                            child: CircularProgressIndicator(strokeWidth: 2),
                          ),
                        );
                      },
                      errorBuilder:
                          (context, error, stackTrace) => Container(
                            height: (imageHeight ?? 180) * 0.7,
                            color: Colors.grey[200],
                            child: const Center(
                              child: Icon(
                                Icons.broken_image,
                                color: Colors.grey,
                              ),
                            ),
                          ),
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      );
    }

    if (_isDescriptionExpanded) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildHtml(imageHeight: 180),
          const SizedBox(height: 8),
          GestureDetector(
            onTap: () => setState(() => _isDescriptionExpanded = false),
            child: Text(
              AppLocalizations.of(context)!.processedProductDetailPageCollapse,
              style: TextStyle(
                fontSize: 14,
                color: Colors.blue[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ClipRect(
          child: SizedBox(
            height: 160,
            child: SingleChildScrollView(
              physics: const NeverScrollableScrollPhysics(),
              child: _buildHtml(imageHeight: 120),
            ),
          ),
        ),
        const SizedBox(height: 8),
        GestureDetector(
          onTap: () => setState(() => _isDescriptionExpanded = true),
          child: Text(
            AppLocalizations.of(context)!.processedProductDetailPageSeeMore,
            style: TextStyle(
              fontSize: 14,
              color: Colors.blue[600],
              fontWeight: FontWeight.w500,
            ),
          ),
        ),
      ],
    );
  }

  void _openImageViewer(String src) {
    showDialog(
      context: context,
      builder:
          (context) => Dialog(
            backgroundColor: Colors.black.withOpacity(0.85),
            insetPadding: const EdgeInsets.all(8),
            child: GestureDetector(
              onTap: () => Navigator.of(context).pop(),
              child: SizedBox(
                width: double.infinity,
                height: double.infinity,
                child: InteractiveViewer(
                  panEnabled: true,
                  minScale: 1.0,
                  maxScale: 4.0,
                  child: _imageWidgetForSrc(src, fit: BoxFit.contain),
                ),
              ),
            ),
          ),
    );
  }

  void _openGalleryViewer(int initialIndex) {
    final imageUrls = _imageUrls;
    if (imageUrls.isEmpty) return;
    final pageController = PageController(initialPage: initialIndex);

    int current = initialIndex;

    showDialog(
      context: context,
      barrierColor: Colors.black.withOpacity(0.9),
      builder:
          (context) => StatefulBuilder(
            builder: (context, setState) {
              return Dialog(
                backgroundColor: Colors.transparent,
                insetPadding: const EdgeInsets.all(0),
                child: SafeArea(
                  child: Container(
                    color: Colors.black,
                    child: Stack(
                      children: [
                        Positioned.fill(
                          child: PageView.builder(
                            controller: pageController,
                            itemCount: imageUrls.length,
                            onPageChanged:
                                (idx) => setState(() => current = idx),
                            itemBuilder: (context, index) {
                              final src = imageUrls[index];
                              return Center(
                                child: InteractiveViewer(
                                  panEnabled: true,
                                  minScale: 1.0,
                                  maxScale: 4.0,
                                  child: Hero(
                                    tag: '${widget.product.id}_img_$index',
                                    child: Hero(
                                      tag: '${widget.product.id}_img_$index',
                                      child: _imageWidgetForSrc(
                                        src,
                                        fit: BoxFit.contain,
                                      ),
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),
                        ),

                        Positioned(
                          left: 0,
                          right: 0,
                          top: 8,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12.0,
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Container(
                                  decoration: BoxDecoration(
                                    color: Colors.black.withOpacity(0.45),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: IconButton(
                                    icon: const Icon(
                                      Icons.close,
                                      color: Colors.white,
                                    ),
                                    onPressed:
                                        () => Navigator.of(context).pop(),
                                  ),
                                ),

                                Expanded(
                                  child: Center(
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          '${current + 1} / ${imageUrls.length}',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 14,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                        if (widget.product.name.isNotEmpty)
                                          Padding(
                                            padding: const EdgeInsets.only(
                                              top: 4.0,
                                            ),
                                            child: Text(
                                              widget.product.displayName,
                                              style: const TextStyle(
                                                color: Colors.white70,
                                                fontSize: 12,
                                              ),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                                ),

                                SizedBox(width: 48),
                              ],
                            ),
                          ),
                        ),

                        Positioned(
                          bottom: 24,
                          left: 0,
                          right: 0,
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: List.generate(imageUrls.length, (i) {
                              final active = i == current;
                              return AnimatedContainer(
                                duration: const Duration(milliseconds: 200),
                                margin: const EdgeInsets.symmetric(
                                  horizontal: 4.0,
                                ),
                                width: active ? 28 : 8,
                                height: 8,
                                decoration: BoxDecoration(
                                  color: active ? Colors.white : Colors.white38,
                                  borderRadius: BorderRadius.circular(8),
                                ),
                              );
                            }),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.check_circle_outline, color: Colors.green, size: 20),
          const SizedBox(width: 8),
          Expanded(
            flex: 1,
            child: Text(
              '$label:',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Colors.grey[800],
              ),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            flex: 2,
            child: Text(
              value,
              style: TextStyle(fontSize: 16, color: Colors.grey[600]),
              softWrap: true,
            ),
          ),
        ],
      ),
    );
  }
}
