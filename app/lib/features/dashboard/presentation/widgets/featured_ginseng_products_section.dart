import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/models.dart';
import 'package:iwefarm/features/dashboard/services/processed_product_service.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/processed_product_detail_page.dart';

class FeaturedProductsSection extends StatefulWidget {
  final Function(VoidCallback)? onRefreshCallback;

  const FeaturedProductsSection({Key? key, this.onRefreshCallback})
    : super(key: key);

  @override
  State<FeaturedProductsSection> createState() =>
      _FeaturedProductsSectionState();
}

class _FeaturedProductsSectionState extends State<FeaturedProductsSection> {
  final List<ProcessedGinsengProduct> _featuredProducts = [];
  final ScrollController _scrollController = ScrollController();
  int _currentPage = 1;
  bool _isLoading = false;
  bool _hasMore = true;

  @override
  void initState() {
    super.initState();
    _fetchFeaturedProducts();
    _scrollController.addListener(_onScroll);

    if (widget.onRefreshCallback != null) {
      widget.onRefreshCallback!(refreshData);
    }
  }

  Future<void> refreshData() async {
    setState(() {
      _featuredProducts.clear();
      _currentPage = 1;
      _hasMore = true;
    });
    await _fetchFeaturedProducts();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    double max = 0.0;
    double pos = 0.0;
    try {
      final position = _scrollController.position;
      max = position.maxScrollExtent;
      pos = position.pixels;
    } catch (_) {
      return;
    }
    const threshold = 120.0;
    if (pos >= max - threshold && !_isLoading && _hasMore) {
      _fetchFeaturedProducts();
    }
  }

  Future<void> _fetchFeaturedProducts() async {
    if (_isLoading) return;
    setState(() => _isLoading = true);

    try {
      final products = await ProcessedProductService.fetchFeaturedProducts(
        page: _currentPage,
        limit: 10,
      );
      setState(() {
        _featuredProducts.addAll(products);
        _currentPage++;
        _hasMore = products.length >= 10;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!
                  .featuredGinsengProductsSectionLoadError,
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  void dispose() {
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.featuredGinsengProductsSectionTitle,
          style: AppTextStyle.kumbhSans(
            fontWeight: FontWeight.w600,
            fontSize: 24,
            height: 1,
            color: Color.fromRGBO(36, 36, 36, 1),
          ),
        ),
        const SizedBox(height: 12),

        SizedBox(
          height: 200,
          child:
              _featuredProducts.isEmpty && !_isLoading
                  ? Center(
                    child: Text(
                      AppLocalizations.of(context)!
                          .featuredGinsengProductsSectionEmpty,
                      style: TextStyle(
                        color: Colors.grey.shade600,
                        fontSize: 16,
                      ),
                    ),
                  )
                  : ListView.separated(
                    controller: _scrollController,
                    scrollDirection: Axis.horizontal,
                    itemCount: _featuredProducts.length + (_hasMore ? 1 : 0),
                    separatorBuilder: (_, __) => const SizedBox(width: 12),
                    itemBuilder: (context, index) {
                      if (index < _featuredProducts.length) {
                        return SizedBox(
                          width: 160,
                          child: _buildProductCard(_featuredProducts[index]),
                        );
                      }
                      return SizedBox(
                        width: 40,
                        child: Center(
                          child:
                              _isLoading
                                  ? const SizedBox(
                                    width: 20,
                                    height: 20,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                  : const SizedBox.shrink(),
                        ),
                      );
                    },
                  ),
        ),
      ],
    );
  }

  Widget _buildProductCard(ProcessedGinsengProduct product) {
    final rawImages = product.images;
    final imageUrl =
        rawImages is List && rawImages.isNotEmpty
            ? rawImages.first?.toString()
            : null;

    return LayoutBuilder(
      builder: (context, constraints) {
        final screenWidth = MediaQuery.of(context).size.width;

        final isSmallScreen = screenWidth < 360;
        final isLargeScreen = screenWidth > 420;

        final padding = isSmallScreen ? 6.0 : (isLargeScreen ? 12.0 : 8.0);
        final productNameFontSize =
            isSmallScreen ? 11.0 : (isLargeScreen ? 15.0 : 13.0);
        final priceFontSize =
            isSmallScreen ? 13.0 : (isLargeScreen ? 17.0 : 15.0);
        final iconSize = isSmallScreen ? 32.0 : (isLargeScreen ? 48.0 : 40.0);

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
          child: Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.05),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (imageUrl != null)
                  Expanded(
                    flex: 3,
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
                              Icons.shopping_bag_outlined,
                              size: iconSize,
                              color: Colors.grey.shade400,
                            ),
                          );
                        },
                      ),
                    ),
                  )
                else
                  Expanded(
                    flex: 3,
                    child: Container(
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: Colors.grey.shade200,
                        borderRadius: const BorderRadius.vertical(
                          top: Radius.circular(12),
                        ),
                      ),
                      child: Icon(
                        Icons.shopping_bag_outlined,
                        size: iconSize,
                        color: Colors.grey.shade400,
                      ),
                    ),
                  ),
                Expanded(
                  flex: 2,
                  child: Padding(
                    padding: EdgeInsets.all(padding),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Flexible(
                          child: Text(
                            product.displayName,
                            style: TextStyle(
                              fontSize: productNameFontSize,
                              fontWeight: FontWeight.w600,
                              color: Colors.black87,
                              height: 1.2,
                            ),
                            maxLines: isSmallScreen ? 1 : 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Flexible(
                              child: Text(
                                AppUtils.formatCurrency(product.price),
                                style: TextStyle(
                                  fontSize: priceFontSize,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.lightPrimary,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
