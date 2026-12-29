import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/dashboard/services/banner_service.dart';
import 'package:iwefarm/features/dashboard/services/campaign_service.dart';
import 'package:iwefarm/models/models.dart';
import 'package:iwefarm/features/dashboard/data_models/banner.dart' as bm;
import 'package:iwefarm/features/dashboard/services/category_service.dart';
import 'package:iwefarm/features/dashboard/services/product_service.dart';
import 'package:iwefarm/features/dashboard/presentation/widgets/farm_intro_section.dart';
import 'package:iwefarm/features/dashboard/presentation/widgets/contact_info_section.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/free_tree_campaign_page.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/invite_friends_page.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_shell_page.dart';
import 'package:iwefarm/features/bookings/presentation/pages/bookings_page.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/product_page.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/processed_product_page.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/blogs/services/blog_service.dart';
import 'package:iwefarm/features/blogs/presentation/pages/blog_page.dart';
import 'package:iwefarm/features/blogs/presentation/pages/blog_detail_page.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/features/settings/models/setting.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:url_launcher/url_launcher.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({Key? key}) : super(key: key);

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage>
    with WidgetsBindingObserver {
  final ScrollController _categoryScrollController = ScrollController();
  VoidCallback? _refreshFeaturedProducts;
  final List<Category> _categories = [];
  int _currentCategoryPage = 1;
  int _selectedCategory = 0;
  bool _isCategoryLoading = false;
  bool _hasCategoryMore = true;
  bool _showLeftIndicator = false;
  bool _showRightIndicator = false;

  final List<Product> _products = [];
  final ScrollController _productScrollController = ScrollController();
  int _currentProductPage = 1;
  bool _isProductLoading = false;
  bool _hasProductMore = true;

  final List<bm.Banner> _banners = [];
  PageController _bannerPageController = PageController();
  int _currentBannerIndex = 0;
  Timer? _bannerTimer;

  final List<Blog> _blogs = [];

  SettingsResponse? _settings;
  bool _isSettingsLoading = true;
  bool _isCheckingCampaignPopup = false;
  bool _isCampaignPopupVisible = false;
  FreeTreeCampaign? _freeTreeCampaign;
  Timer? _campaignPopupRetryTimer;

  static const String _freeTreePopupDismissedAtKey =
      'first_verified_free_tree_popup_dismissed_at';
  static const Duration _freeTreePopupDismissTtl = Duration(minutes: 1);

  bool get _shouldShowCampaignShortcut {
    final campaign = _freeTreeCampaign;
    if (campaign == null) return false;
    return campaign.hasAvailableRewards || campaign.remainingCount > 0;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _fetchCategories();
    _categoryScrollController.addListener(_onCategoryScroll);
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => _updateCategoryIndicators(),
    );

    _fetchProducts();
    _productScrollController.addListener(_onProductScroll);
    _fetchBanners();
    _fetchBlogs();
    _fetchSettings();
    _checkFreeTreeCampaignPopup();

    _startBannerAutoScroll();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _checkFreeTreeCampaignPopup();
    }
  }

  void _scheduleFreeTreeCampaignPopupCheck(Duration delay) {
    _campaignPopupRetryTimer?.cancel();
    _campaignPopupRetryTimer = Timer(delay, () {
      if (mounted) _checkFreeTreeCampaignPopup();
    });
  }

  bool get _isCurrentHomeRoute {
    final route = ModalRoute.of(context);
    return route?.isCurrent ?? false;
  }

  Future<void> _checkFreeTreeCampaignPopup() async {
    if (_isCheckingCampaignPopup || _isCampaignPopupVisible) return;
    if (!_isCurrentHomeRoute) return;
    _isCheckingCampaignPopup = true;
    _campaignPopupRetryTimer?.cancel();

    try {
      final prefs = await SharedPreferences.getInstance();

      final campaign =
          await CampaignService.fetchFirstVerifiedFreeTreeCampaign();
      if (mounted) {
        setState(() => _freeTreeCampaign = campaign);
      }
      if (!mounted || campaign == null) return;

      final dismissedAt = prefs.getInt(_freeTreePopupDismissedAtKey) ?? 0;
      if (dismissedAt > 0) {
        final elapsed = DateTime.now().millisecondsSinceEpoch - dismissedAt;
        if (elapsed < _freeTreePopupDismissTtl.inMilliseconds) {
          _scheduleFreeTreeCampaignPopupCheck(
            Duration(
              milliseconds:
                  _freeTreePopupDismissTtl.inMilliseconds - elapsed + 200,
            ),
          );
          return;
        }
      }

      if (!campaign.shouldShowPopup) return;

      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _showFreeTreeCampaignDialog(campaign);
      });
    } catch (e) {
      log('Failed to load free tree campaign popup: $e', 'error');
    } finally {
      _isCheckingCampaignPopup = false;
    }
  }

  Future<void> _dismissFreeTreeCampaignPopup() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(
      _freeTreePopupDismissedAtKey,
      DateTime.now().millisecondsSinceEpoch,
    );
    _scheduleFreeTreeCampaignPopupCheck(_freeTreePopupDismissTtl);
  }

  void _openFreeTreeCampaign() {
    _campaignPopupRetryTimer?.cancel();
    unawaited(_dismissFreeTreeCampaignPopup());
    Navigator.of(context).pop();
    Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => const FreeTreeCampaignPage()),
    ).then((_) {
      if (mounted) {
        _scheduleFreeTreeCampaignPopupCheck(_freeTreePopupDismissTtl);
      }
    });
  }

  void _showFreeTreeCampaignDialog(FreeTreeCampaign campaign) {
    if (_isCampaignPopupVisible) return;
    _isCampaignPopupVisible = true;

    final needsIdentityVerification =
        campaign.reason == 'identity_not_verified';

    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder:
          (dialogContext) => AlertDialog(
            insetPadding: const EdgeInsets.symmetric(
              horizontal: 18,
              vertical: 24,
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            titlePadding: EdgeInsets.zero,
            contentPadding: EdgeInsets.zero,
            actionsPadding: const EdgeInsets.fromLTRB(20, 0, 20, 18),
            title: InkWell(
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(16),
              ),
              onTap: _openFreeTreeCampaign,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 18),
                decoration: const BoxDecoration(
                  color: Color(0xFF2E7D32),
                  borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.16),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.park_rounded,
                        color: Colors.white,
                        size: 30,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            AppLocalizations.of(
                              context,
                            )!.dashboardPageOfferRemainingLabel,
                            style: const TextStyle(
                              color: Color(0xFFDFF5E1),
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            Localizations.localeOf(context).languageCode == 'en'
                                ? AppLocalizations.of(
                                  context,
                                )!.freeTreeCampaignPageHeaderTitle
                                : campaign.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 20,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            content: InkWell(
              onTap: _openFreeTreeCampaign,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      Localizations.localeOf(context).languageCode == 'en'
                          ? AppLocalizations.of(
                            context,
                          )!.freeTreeCampaignPageHeaderDescription
                          : campaign.description,
                      style: TextStyle(
                        color: Colors.grey.shade800,
                        fontSize: 15,
                        height: 1.4,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFEAF6EC),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(
                            Icons.card_giftcard_rounded,
                            color: Color(0xFF2E7D32),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  AppLocalizations.of(
                                    context,
                                  )!.dashboardPageGiftFirstCustomers,
                                  style: const TextStyle(
                                    color: Color(0xFF1B5E20),
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  needsIdentityVerification
                                      ? AppLocalizations.of(
                                        context,
                                      )!.dashboardPageVerifyIdentityPrompt(
                                        campaign.remainingCount,
                                      )
                                      : AppLocalizations.of(
                                        context,
                                      )!.dashboardPageClaimTreePrompt(
                                        campaign.remainingCount,
                                      ),
                                  style: const TextStyle(
                                    color: Color(0xFF2E7D32),
                                    fontSize: 13,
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
            actions: [
              TextButton(
                onPressed: () async {
                  await _dismissFreeTreeCampaignPopup();
                  if (dialogContext.mounted) Navigator.of(dialogContext).pop();
                },
                child: Text(
                  AppLocalizations.of(context)!.dashboardPageLaterButton,
                ),
              ),
              ElevatedButton(
                onPressed: _openFreeTreeCampaign,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF2E7D32),
                  foregroundColor: Colors.white,
                ),
                child: Text(
                  needsIdentityVerification
                      ? AppLocalizations.of(
                        context,
                      )!.dashboardPageVerifyToClaimButton
                      : (Localizations.localeOf(context).languageCode == 'en'
                          ? AppLocalizations.of(
                            context,
                          )!.freeTreeCampaignPageButtonReceive
                          : campaign.ctaLabel),
                ),
              ),
            ],
          ),
    ).whenComplete(() {
      _isCampaignPopupVisible = false;
    });
  }

  void _fetchBanners() async {
    try {
      final banners = await BannerService.fetchBanners();
      setState(() {
        _banners.addAll(banners);
      });
    } catch (e) {
      log('Failed to load banners: $e', 'error');
    }
  }

  void _fetchBlogs() async {
    try {
      final result = await BlogService.fetchBlogs(page: 1, limit: 3);
      setState(() {
        _blogs.clear();
        _blogs.addAll(result['blogs']);
      });
    } catch (e) {
      log('Failed to load blogs: $e', 'error');
    }
  }

  void _fetchSettings() async {
    try {
      final settings = await SettingsService.fetchPublicSettings();
      setState(() {
        _settings = settings;
        _isSettingsLoading = false;
      });
    } catch (e) {
      log('Failed to fetch settings: $e', 'error');
      setState(() {
        _isSettingsLoading = false;
      });
    }
  }

  void _onCategoryScroll() {
    if (!_categoryScrollController.hasClients) return;
    double max = 0.0;
    double pos = 0.0;
    try {
      final position = _categoryScrollController.position;
      max = position.maxScrollExtent;
      pos = position.pixels;
    } catch (_) {
      return;
    }
    const threshold = 120.0;
    if (pos >= max - threshold && !_isCategoryLoading && _hasCategoryMore) {
      _fetchCategories();
    }
    _updateCategoryIndicators();
  }

  void _onProductScroll() {
    if (!_productScrollController.hasClients) return;
    double max = 0.0;
    double pos = 0.0;
    try {
      final position = _productScrollController.position;
      max = position.maxScrollExtent;
      pos = position.pixels;
    } catch (_) {
      return;
    }
    const threshold = 120.0;
    if (pos >= max - threshold && !_isProductLoading && _hasProductMore) {
      _fetchProducts();
    }
  }

  void _updateCategoryIndicators() {
    if (!_categoryScrollController.hasClients) return;
    double max = 0.0;
    double pos = 0.0;
    try {
      final position = _categoryScrollController.position;
      max = position.maxScrollExtent;
      pos = position.pixels;
    } catch (_) {
      return;
    }
    final showLeft = pos > 8;
    final showRight = pos < (max - 8);
    if (showLeft != _showLeftIndicator || showRight != _showRightIndicator) {
      setState(() {
        _showLeftIndicator = showLeft;
        _showRightIndicator = showRight;
      });
    }
  }

  void _fetchCategories() async {
    if (_isCategoryLoading) return;
    setState(() => _isCategoryLoading = true);

    try {
      final categories = await CategoryService.fetchCategories(
        page: _currentCategoryPage,
      );
      if (!mounted) return;
      setState(() {
        _categories.addAll(categories);
        _currentCategoryPage++;
        _hasCategoryMore = categories.isNotEmpty;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.dashboardPageLoadCategoriesError,
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _isCategoryLoading = false);
    }
  }

  void _fetchProducts() async {
    if (_isProductLoading) return;
    setState(() => _isProductLoading = true);

    try {
      final products = await ProductService.fetchProducts(
        page: _currentProductPage,
        limit: 10,
        categoryId: _selectedCategory == 0 ? null : _selectedCategory,
      );
      if (!mounted) return;
      setState(() {
        _products.addAll(products);
        _currentProductPage++;
        _hasProductMore =
            products.length >= 10;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.dashboardPageLoadProductsError,
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _isProductLoading = false);
    }
  }

  Future<void> _onRefresh() async {
    setState(() {
      _categories.clear();
      _products.clear();
      _blogs.clear();
      _currentCategoryPage = 1;
      _currentProductPage = 1;
      _hasCategoryMore = true;
      _hasProductMore = true;
    });

    _fetchCategories();
    _fetchProducts();
    _fetchBlogs();

    if (_refreshFeaturedProducts != null) {
      _refreshFeaturedProducts!();
    }

    await Future.delayed(const Duration(milliseconds: 500));
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _campaignPopupRetryTimer?.cancel();
    _categoryScrollController.removeListener(_onCategoryScroll);
    _categoryScrollController.dispose();
    _productScrollController.removeListener(_onProductScroll);
    _productScrollController.dispose();
    _bannerTimer?.cancel();
    _bannerPageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: CommonAppBar(
        showBackButton: false,
        showNotification: true,
        showCart: true,
        titleWidget: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (_isSettingsLoading)
              const SizedBox(
                width: 48,
                height: 48,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            else if (_settings != null &&
                _settings!.byKey['logo']?.value != null)
              Image.network(
                _settings!.byKey['logo']!.value,
                width: 48,
                height: 48,
                fit: BoxFit.contain,
                errorBuilder: (context, error, stackTrace) {
                  return Image.asset(
                    'assets/images/logo_transparent.png',
                    width: 48,
                    height: 48,
                  );
                },
              )
            else
              Image.asset(
                'assets/images/logo_transparent.png',
                width: 48,
                height: 48,
              ),
            const SizedBox(width: 8),
            Text(
              AppStrings.appName,
              style: AppTextStyle.kumbhSans(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: AppColors.lightOnPrimary,
                height: 1,
                letterSpacing: 1.2,
              ),
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: RefreshIndicator(
              onRefresh: _onRefresh,
              color: AppColors.lightPrimary,
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.zero,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [const SizedBox(height: 8)],
                      ),
                    ),

                    Column(
                      children: [
                        SizedBox(
                          width: 390,
                          height: 143,
                          child: PageView(
                            controller: _bannerPageController,
                            onPageChanged: (index) {
                              setState(() {
                                _currentBannerIndex = index;
                              });
                            },
                            children: [
                              if (_banners.isEmpty) ...[
                                _buildImageBanner(
                                  'https://img.freepik.com/free-vector/hand-drawn-agriculture-company-sale-banner_23-2149696779.jpg',
                                ),
                                _buildImageBanner(
                                  'https://www.shutterstock.com/image-photo/potato-plantations-grow-field-vegetable-260nw-1357119974.jpg',
                                ),
                                _buildImageBanner(
                                  'https://media.istockphoto.com/id/1203777047/vector/farming-company-illustration-with-farm-animals.jpg?s=612x612&w=0&k=20&c=yGxPQRJ_6VbMMLEZD3fLSXF_zFmTmCo03-spU8WPMKQ=',
                                ),
                              ] else
                                ..._banners.map(
                                  (b) => _buildImageBanner(
                                    b.imageUrl,
                                    link: b.link,
                                  ),
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 20),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 8,
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: List.generate(
                              _banners.isEmpty ? 3 : _banners.length,
                              (index) => GestureDetector(
                                onTap: () {
                                  _bannerPageController.animateToPage(
                                    index,
                                    duration: const Duration(milliseconds: 400),
                                    curve: Curves.easeInOutCubic,
                                  );
                                },
                                child: AnimatedContainer(
                                  duration: const Duration(milliseconds: 400),
                                  curve: Curves.easeInOutCubic,
                                  margin: const EdgeInsets.symmetric(
                                    horizontal: 4,
                                  ),
                                  width: _currentBannerIndex == index ? 32 : 8,
                                  height: 8,
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(4),
                                    gradient:
                                        _currentBannerIndex == index
                                            ? LinearGradient(
                                              colors: [
                                                AppColors.buttonColor,
                                                AppColors.buttonColor
                                                    .withOpacity(0.8),
                                              ],
                                              begin: Alignment.centerLeft,
                                              end: Alignment.centerRight,
                                            )
                                            : null,
                                    color:
                                        _currentBannerIndex == index
                                            ? null
                                            : AppColors.buttonColor.withOpacity(
                                              0.2,
                                            ),
                                    boxShadow:
                                        _currentBannerIndex == index
                                            ? [
                                              BoxShadow(
                                                color: AppColors.buttonColor
                                                    .withOpacity(0.3),
                                                blurRadius: 8,
                                                offset: const Offset(0, 2),
                                              ),
                                            ]
                                            : null,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),

                    Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 20,
                      ),
                      child: LayoutBuilder(
                        builder: (context, constraints) {
                          final crossAxisCount =
                              constraints.maxWidth < 340 ? 2 : 4;

                          return GridView.count(
                            crossAxisCount: crossAxisCount,
                            shrinkWrap: true,
                            physics: const NeverScrollableScrollPhysics(),
                            crossAxisSpacing: 10,
                            mainAxisSpacing: 10,
                            childAspectRatio: 1.05,
                            children: [
                              _buildActionButton(
                                icon: 'assets/icons/lightLeaf.svg',
                                label:
                                    AppLocalizations.of(
                                      context,
                                    )!.dashboardPageBuyTreeAction,
                                onTap: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder: (context) => const ProductPage(),
                                    ),
                                  );
                                },
                              ),
                              _buildActionButton(
                                iconData: Icons.store,
                                label:
                                    AppLocalizations.of(
                                      context,
                                    )!.dashboardPageStoreAction,
                                onTap: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder:
                                          (context) =>
                                              const ProcessedProductPage(),
                                    ),
                                  );
                                },
                              ),
                              _buildActionButton(
                                iconData: Icons.calendar_month_outlined,
                                label:
                                    LanguageCubit.currentLanguageCode == 'en'
                                        ? 'My bookings'
                                        : 'Booking của tôi',
                                onTap: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder:
                                          (context) => const BookingsPage(),
                                    ),
                                  );
                                },
                              ),
                              if (_settings?.boolValue(
                                    'trading_page',
                                    defaultValue: false,
                                  ) ==
                                  true)
                                _buildActionButton(
                                  iconData: Icons.storefront,
                                  label:
                                      LanguageCubit.currentLanguageCode == 'en'
                                          ? 'Plant Trading'
                                          : 'Mua bán cây',
                                  onTap: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder:
                                            (context) =>
                                                const TradingShellPage(),
                                      ),
                                    );
                                  },
                                ),
                              if (_shouldShowCampaignShortcut)
                                _buildActionButton(
                                  iconData: Icons.card_giftcard_rounded,
                                  label:
                                      AppLocalizations.of(
                                        context,
                                      )!.dashboardPagePromotionAction,
                                  onTap: () {
                                    Navigator.push(
                                      context,
                                      MaterialPageRoute(
                                        builder:
                                            (context) =>
                                                const FreeTreeCampaignPage(),
                                      ),
                                    ).then((_) {
                                      if (mounted) {
                                        _scheduleFreeTreeCampaignPopupCheck(
                                          _freeTreePopupDismissTtl,
                                        );
                                      }
                                    });
                                  },
                                ),
                              _buildActionButton(
                                iconData: Icons.share,
                                label:
                                    AppLocalizations.of(
                                      context,
                                    )!.dashboardPageInviteFriendsAction,
                                onTap: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(
                                      builder:
                                          (context) =>
                                              const InviteFriendsPage(),
                                    ),
                                  );
                                },
                              ),
                            ],
                          );
                        },
                      ),
                    ),

                    const FarmIntroSection(),

                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const SizedBox(height: 28),

                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    AppLocalizations.of(
                                      context,
                                    )!.dashboardPageInformationTitle,
                                    style: AppTextStyle.kumbhSans(
                                      fontWeight: FontWeight.w600,
                                      fontSize: 24,
                                      height: 1,
                                      color: Color.fromRGBO(36, 36, 36, 1),
                                    ),
                                  ),
                                  TextButton(
                                    onPressed: () {
                                      Navigator.push(
                                        context,
                                        MaterialPageRoute(
                                          builder:
                                              (context) => const BlogListPage(),
                                        ),
                                      );
                                    },
                                    child: Text(
                                      AppLocalizations.of(
                                        context,
                                      )!.dashboardPageViewAll,
                                      style: TextStyle(
                                        color: AppColors.lightPrimary,
                                        fontSize: 14,
                                        fontWeight: FontWeight.w500,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 12),
                              ListView.builder(
                                shrinkWrap: true,
                                physics: const NeverScrollableScrollPhysics(),
                                itemCount:
                                    _blogs.length > 5 ? 5 : _blogs.length,
                                itemBuilder: (context, index) {
                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: 12),
                                    child: _buildBlogCard(_blogs[index]),
                                  );
                                },
                              ),
                            ],
                          ),

                          const SizedBox(height: 20),
                        ],
                      ),
                    ),
                    const ContactInfoSection(),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _openBannerLink(String link) async {
    final uri = Uri.tryParse(link.trim());
    if (uri == null ||
        !const {'http', 'https', 'iwefarm'}.contains(uri.scheme)) {
      log('Invalid banner link: $link', 'warning');
      return;
    }
    final mode =
        uri.scheme == 'iwefarm'
            ? LaunchMode.externalApplication
            : LaunchMode.platformDefault;
    if (!await launchUrl(uri, mode: mode)) {
      log('Cannot open banner link: $link', 'error');
    }
  }

  Widget _buildImageBanner(String imagePath, {String? link}) {
    final bool isNetwork =
        imagePath.startsWith('http://') || imagePath.startsWith('https://');

    ImageProvider imageProvider;
    if (isNetwork) {
      imageProvider = NetworkImage(imagePath);
    } else {
      imageProvider = AssetImage(imagePath);
    }

    final banner = Container(
      margin: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        color: Colors.grey.shade300,
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image(
              image: imageProvider,
              fit: BoxFit.cover,
              errorBuilder: (context, error, stackTrace) {
                return Container(
                  color: Colors.grey.shade300,
                  alignment: Alignment.center,
                  child: Icon(
                    Icons.broken_image,
                    size: 40,
                    color: Colors.grey.shade500,
                  ),
                );
              },
            ),
            Positioned.fill(
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [Colors.transparent, Colors.black.withOpacity(0.4)],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );

    final normalizedLink = link?.trim();
    if (normalizedLink == null || normalizedLink.isEmpty) return banner;
    return Semantics(
      button: true,
      label: 'Mở liên kết banner',
      child: GestureDetector(
        onTap: () => _openBannerLink(normalizedLink),
        child: banner,
      ),
    );
  }

  Widget _buildActionButton({
    String? icon,
    IconData? iconData,
    required String label,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: double.infinity,
        height: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [
              AppColors.lightBackground,
              AppColors.lightSurface.withOpacity(0.95),
            ],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.08),
              offset: const Offset(0, 6),
              blurRadius: 12,
            ),
            BoxShadow(
              color: Colors.black.withOpacity(0.04),
              offset: const Offset(0, 2),
              blurRadius: 4,
            ),
            BoxShadow(
              color: Colors.white.withOpacity(0.6),
              offset: const Offset(0, -2),
              blurRadius: 6,
              spreadRadius: -2,
            ),
          ],
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (iconData != null)
              Icon(iconData, size: 26, color: AppColors.lightPrimary)
            else if (icon != null && icon.isNotEmpty)
              SvgPicture.asset(
                icon,
                width: 26,
                height: 26,
                colorFilter: ColorFilter.mode(
                  Color(0xFF497F65),
                  BlendMode.srcIn,
                ),
              ),
            const SizedBox(height: 6),
            Text(
              label,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w500,
                color: Colors.black87,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBlogCard(Blog blog) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final screenWidth = MediaQuery.of(context).size.width;

        final isSmallScreen = screenWidth < 360;
        final isLargeScreen = screenWidth > 420;

        final cardHeight =
            isSmallScreen ? 100.0 : (isLargeScreen ? 140.0 : 120.0);
        final imageWidth =
            isSmallScreen ? 100.0 : (isLargeScreen ? 140.0 : 120.0);
        final horizontalPadding =
            isSmallScreen ? 8.0 : (isLargeScreen ? 16.0 : 12.0);
        final verticalPadding =
            isSmallScreen ? 6.0 : (isLargeScreen ? 12.0 : 8.0);
        final titleFontSize =
            isSmallScreen ? 14.0 : (isLargeScreen ? 18.0 : 16.0);
        final excerptFontSize =
            isSmallScreen ? 12.0 : (isLargeScreen ? 15.0 : 14.0);
        final spacingBetweenTexts =
            isSmallScreen ? 4.0 : (isLargeScreen ? 10.0 : 8.0);

        return SizedBox(
          width: double.infinity,
          height: cardHeight,
          child: InkWell(
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => BlogPage(article: blog),
                ),
              );
            },
            borderRadius: BorderRadius.circular(12),
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: const BorderRadius.horizontal(
                      left: Radius.circular(12),
                    ),
                    child: SizedBox(
                      width: imageWidth,
                      height: double.infinity,
                      child: Image.network(
                        blog.imageUrl,
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) {
                          return Container(
                            color: Colors.grey.shade200,
                            alignment: Alignment.center,
                            child: Icon(
                              Icons.broken_image,
                              size: isSmallScreen ? 24 : 32,
                              color: Colors.grey.shade400,
                            ),
                          );
                        },
                      ),
                    ),
                  ),
                  Expanded(
                    child: Padding(
                      padding: EdgeInsets.symmetric(
                        horizontal: horizontalPadding,
                        vertical: verticalPadding,
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Flexible(
                            child: Text(
                              blog.title,
                              maxLines: isSmallScreen ? 1 : 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: titleFontSize,
                                fontWeight: FontWeight.w600,
                                color: Colors.black87,
                                height: 1.2,
                              ),
                            ),
                          ),
                          SizedBox(height: spacingBetweenTexts),
                          Flexible(
                            child: Text(
                              blog.excerpt ?? '',
                              maxLines: isSmallScreen ? 1 : 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: Colors.grey.shade600,
                                fontSize: excerptFontSize,
                                height: 1.3,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  void _startBannerAutoScroll() {
    _bannerTimer = Timer.periodic(const Duration(seconds: 4), (timer) {
      final totalBanners = _banners.isEmpty ? 3 : _banners.length;
      final nextIndex = (_currentBannerIndex + 1) % totalBanners;

      if (_bannerPageController.hasClients) {
        _bannerPageController.animateToPage(
          nextIndex,
          duration: const Duration(milliseconds: 500),
          curve: Curves.easeInOut,
        );
      }
    });
  }
}
