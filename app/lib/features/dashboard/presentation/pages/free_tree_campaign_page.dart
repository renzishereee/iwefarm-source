import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/dashboard/services/campaign_service.dart';
import 'package:iwefarm/features/dashboard/services/product_service.dart';
import 'package:iwefarm/features/order/presentation/pages/plant_pre_order_page.dart';
import 'package:iwefarm/features/profile/presentation/pages/document_page.dart';
import 'package:iwefarm/models/models.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';

class FreeTreeCampaignPage extends StatefulWidget {
  const FreeTreeCampaignPage({super.key});

  @override
  State<FreeTreeCampaignPage> createState() => _FreeTreeCampaignPageState();
}

class _FreeTreeCampaignPageState extends State<FreeTreeCampaignPage> {
  final RefreshController _refreshController = RefreshController();
  final List<Product> _products = [];
  int _currentPage = 1;
  bool _isLoading = false;
  bool _hasMore = true;
  FreeTreeCampaign? _campaign;
  int? _openingProductId;

  bool get _isEligible => _campaign?.eligible == true;

  bool get _campaignEnded => _campaign != null && _campaign!.reason == 'disabled';

  @override
  void initState() {
    super.initState();
    _fetchCampaign();
    _fetchProducts();
  }

  @override
  void dispose() {
    _refreshController.dispose();
    super.dispose();
  }

  Future<FreeTreeCampaign?> _fetchCampaign() async {
    try {
      final campaign =
          await CampaignService.fetchFirstVerifiedFreeTreeCampaign();
      if (mounted) setState(() => _campaign = campaign);
      return campaign;
    } catch (e) {
      log('Failed to load free tree campaign: $e', 'error');
      return null;
    }
  }

  Future<void> _fetchProducts({bool isRefresh = false}) async {
    if (_isLoading) return;

    setState(() => _isLoading = true);
    try {
      if (isRefresh) {
        _refreshController.resetNoData();
        _currentPage = 1;
      }

      final products = await ProductService.fetchProducts(
        page: _currentPage,
        limit: 10,
        age: '1',
      );

      if (!mounted) return;
      setState(() {
        if (isRefresh) _products.clear();
        _products.addAll(products);
        _currentPage++;
        _hasMore = products.length >= 10;
      });

      isRefresh
          ? _refreshController.refreshCompleted()
          : _refreshController.loadComplete();
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.freeTreeCampaignPageLoadListError,
        );
      }
      isRefresh
          ? _refreshController.refreshFailed()
          : _refreshController.loadFailed();
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _openReceiveFlow(Product product) async {
    if (_openingProductId != null) return;

    setState(() => _openingProductId = product.id);
    final freshCampaign = await _fetchCampaign();
    if (!mounted) return;
    setState(() => _openingProductId = null);

    final canReceive = freshCampaign?.eligible == true;
    final reason = freshCampaign?.reason ?? _campaign?.reason;
    if (!canReceive) {
      if (reason == 'identity_not_verified') {
        AppUtils.showErrorSnackBar(context, _ineligibleMessage());
        await Navigator.push(
          context,
          MaterialPageRoute(builder: (context) => const DocumentPage()),
        );
        _fetchCampaign();
        return;
      }
      AppUtils.showErrorSnackBar(context, _ineligibleMessage());
      return;
    }

    setState(() => _openingProductId = product.id);
    Product detailedProduct = product;
    try {
      if (product.slug.isNotEmpty) {
        detailedProduct =
            await ProductService.fetchProductDetail(product.slug) ?? product;
      }
    } catch (e) {
      log('Failed to load campaign product detail: $e', 'error');
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.freeTreeCampaignPageOpenFlowError,
        );
      }
      setState(() => _openingProductId = null);
      return;
    }

    if (!mounted) return;
    setState(() => _openingProductId = null);

    final feeOptions = detailedProduct.feeOptions;
    final activeCareFees =
        feeOptions?.careFees.where((fee) => fee.isActive).toList() ?? [];
    final activeInsuranceFees =
        feeOptions?.insuranceFees.where((fee) => fee.isActive).toList() ?? [];
    final careFeeOptionId =
        activeCareFees.isNotEmpty ? activeCareFees.first.id : null;
    final insuranceFeeOptionId =
        activeInsuranceFees.isNotEmpty ? activeInsuranceFees.first.id : null;

    await Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (context) => ProductPreOrderPage(
              product: detailedProduct,
              quantity: 1,
              selectedCareFeeOptionId: careFeeOptionId,
              selectedInsuranceFeeOptionId: insuranceFeeOptionId,
              freeTreeCampaign: canReceive,
            ),
      ),
    );
    _fetchCampaign();
  }

  String _ineligibleMessage([BuildContext? ctx]) {
    final l = AppLocalizations.of(ctx ?? context)!;
    switch (_campaign?.reason) {
      case 'disabled':
        return l.freeTreeCampaignPageEndedMessage;
      case 'identity_not_verified':
        return l.freeTreeCampaignPageIneligibleIdentityNotVerified;
      case 'already_used':
        return l.freeTreeCampaignPageIneligibleAlreadyUsed;
      case 'outside_first_100':
        return l.freeTreeCampaignPageIneligibleOutsideFirst100;
      case 'login_required':
        return l.freeTreeCampaignPageIneligibleLoginRequired;
      default:
        return l.freeTreeCampaignPageIneligibleDefault;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.freeTreeCampaignPageTitle,
        showBackButton: true,
        showNotification: true,
        showCart: true,
      ),
      body: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: SmartRefresher(
              controller: _refreshController,
              enablePullDown: true,
              enablePullUp: true,
              footer: CustomFooter(
                builder: (context, mode) {
                  if (mode == LoadStatus.loading) {
                    return const SizedBox(
                      height: 56,
                      child: Center(child: CircularProgressIndicator()),
                    );
                  }
                  return const SizedBox.shrink();
                },
              ),
              onRefresh: () => _fetchProducts(isRefresh: true),
              onLoading:
                  () =>
                      _hasMore
                          ? _fetchProducts()
                          : _refreshController.loadNoData(),
              child:
                  _products.isEmpty && !_isLoading
                      ? Center(
                        child: Text(
                          AppLocalizations.of(
                            context,
                          )!.freeTreeCampaignPageEmpty,
                        ),
                      )
                      : GridView.builder(
                        padding: const EdgeInsets.all(16),
                        gridDelegate:
                            const SliverGridDelegateWithFixedCrossAxisCount(
                              crossAxisCount: 2,
                              crossAxisSpacing: 12,
                              mainAxisSpacing: 12,
                              childAspectRatio: 0.66,
                            ),
                        itemCount: _products.length,
                        itemBuilder:
                            (context, index) =>
                                _buildTreeCard(_products[index]),
                      ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
      color: const Color(0xFF2E7D32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.freeTreeCampaignPageHeaderTitle,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 22,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            Localizations.localeOf(context).languageCode == 'en'
                ? AppLocalizations.of(
                  context,
                )!.freeTreeCampaignPageHeaderDescription
                : (_campaign?.description ??
                    AppLocalizations.of(
                      context,
                    )!.freeTreeCampaignPageHeaderDescription),
            style: const TextStyle(color: Color(0xFFE8F5E9), height: 1.4),
          ),
          if (_campaign != null && !_isEligible) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.white24),
              ),
              child: Text(
                _ineligibleMessage(),
                style: const TextStyle(
                  color: Colors.white,
                  height: 1.35,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
          if (_campaign?.remainingCount != null && !_campaignEnded) ...[
            const SizedBox(height: 10),
            Text(
              AppLocalizations.of(
                context,
              )!.freeTreeCampaignPageRemainingCount(_campaign!.remainingCount),
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildTreeCard(Product product) {
    final imageUrl =
        product.images.isNotEmpty ? product.images.first?.toString() : null;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: ClipRRect(
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(12),
              ),
              child:
                  imageUrl != null
                      ? Image.network(
                        imageUrl,
                        width: double.infinity,
                        fit: BoxFit.cover,
                        errorBuilder:
                            (_, __, ___) => const ColoredBox(
                              color: Color(0xFFE8F5E9),
                              child: Center(child: Icon(Icons.park_rounded)),
                            ),
                      )
                      : const ColoredBox(
                        color: Color(0xFFE8F5E9),
                        child: Center(child: Icon(Icons.park_rounded)),
                      ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product.displayName,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  AppLocalizations.of(context)!.freeTreeCampaignPageTreeLabel,
                  style: const TextStyle(
                    color: Color(0xFF2E7D32),
                    fontSize: 12,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  '${AppUtils.formatNumberWithDot(product.price)} đ',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF2E7D32),
                  ),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed:
                        !_campaignEnded &&
                                product.stock > 0 &&
                                _openingProductId == null
                            ? () => _openReceiveFlow(product)
                            : null,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF2E7D32),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 10),
                    ),
                    child: Text(
                      _campaignEnded
                          ? AppLocalizations.of(
                            context,
                          )!.freeTreeCampaignPageButtonEnded
                          : product.stock > 0
                          ? (_openingProductId == product.id
                              ? AppLocalizations.of(
                                context,
                              )!.freeTreeCampaignPageButtonOpening
                              : _isEligible
                              ? AppLocalizations.of(
                                context,
                              )!.freeTreeCampaignPageButtonReceive
                              : _campaign?.reason == 'identity_not_verified'
                              ? AppLocalizations.of(
                                context,
                              )!.freeTreeCampaignPageButtonVerify
                              : AppLocalizations.of(
                                context,
                              )!.freeTreeCampaignPageButtonIneligible)
                          : AppLocalizations.of(
                            context,
                          )!.freeTreeCampaignPageButtonOutOfStock,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
