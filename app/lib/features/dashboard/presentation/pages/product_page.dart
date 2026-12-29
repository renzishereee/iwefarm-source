import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/models.dart';
import 'package:iwefarm/features/dashboard/services/product_service.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/product_detail_page.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/order/presentation/pages/buy_area_page.dart';

class ProductPage extends StatefulWidget {
  const ProductPage({Key? key}) : super(key: key);

  @override
  State<ProductPage> createState() => _ProductPageState();
}

class _ProductPageState extends State<ProductPage> {
  final List<Map<String, dynamic>> _ageGroups = [
    {
      'age': 1,
      'label': 'Nhóm cây trồng\n1 Tuổi',
      'asset': 'assets/images/sam1tuoi.png',
    },
    {
      'age': 2,
      'label': 'Nhóm cây trồng\n2 Tuổi',
      'asset': 'assets/images/sam2tuoi.png',
    },
    {
      'age': 3,
      'label': 'Nhóm cây trồng\n3 Tuổi',
      'asset': 'assets/images/sam3tuoi.png',
    },
    {
      'age': 4,
      'label': 'Nhóm cây trồng\n4 Tuổi',
      'asset': 'assets/images/sam4tuoi.png',
    },
    {
      'age': 5,
      'label': 'Nhóm cây trồng\n5 Tuổi',
      'asset': 'assets/images/sam5tuoi.png',
    },
  ];

  void _onBackPressed() {
    Navigator.pushNamedAndRemoveUntil(
      context,
      '/home_with_index',
      (route) => false,
      arguments: 0,
    );
  }

  void _navigateToAgeProducts(int age) {
    String ageList = age.toString();
    if (age == 5) {
      ageList = '5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20';
    }
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => ProductListByAgePage(age: age, ageList: ageList),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.productPageTitle,
        showBackButton: true,
        onBackPressed: _onBackPressed,
        showNotification: true,
        showCart: true,
      ),
      body: ListView.builder(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        itemCount: _ageGroups.length + 1,
        itemBuilder: (context, index) {
          if (index == 0) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton.icon(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const BuyAreaPage()),
                  ),
                  icon: const Icon(Icons.grass),
                  label: Text(
                    AppLocalizations.of(context)!.buyAreaOpenButton,
                    style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1F6F45),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ),
            );
          }
          final index0 = index - 1;
          return _buildAgeGroupCard(_ageGroups[index0]);
        },
      ),
    );
  }

  Widget _buildAgeGroupCard(Map<String, dynamic> ageGroup) {
    final String asset = ageGroup['asset'] as String;
    final String localizedAsset =
        LanguageCubit.currentLanguageCode == 'en'
            ? asset.replaceFirst('.png', '_en.png')
            : asset;
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      child: InkWell(
        onTap: () => _navigateToAgeProducts(ageGroup['age']),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(55),
          child: Image.asset(
            localizedAsset,
            fit: BoxFit.contain,
            width: double.infinity,
            height: 180,
            errorBuilder:
                (context, error, stackTrace) => Container(
                  height: 180,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade200,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Center(
                    child: Icon(
                      Icons.broken_image,
                      size: 48,
                      color: Colors.grey,
                    ),
                  ),
                ),
          ),
        ),
      ),
    );
  }
}

class ProductListByAgePage extends StatefulWidget {
  final int age;
  final String ageList;

  const ProductListByAgePage({
    Key? key,
    required this.age,
    required this.ageList,
  }) : super(key: key);

  @override
  State<ProductListByAgePage> createState() => _ProductListByAgePageState();
}

class _ProductListByAgePageState extends State<ProductListByAgePage> {
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );

  final List<Product> _products = [];
  int _currentPage = 1;
  bool _isLoading = false;
  bool _hasMore = true;

  String _calculateAgeFromBirthDate(BuildContext context, DateTime? birthDate) {
    if (birthDate == null) return '';

    final now = DateTime.now();

    final totalMonths =
        (now.year - birthDate.year) * 12 + (now.month - birthDate.month);

    final ageInYears = (totalMonths ~/ 12) + 1;

    return AppLocalizations.of(context)!.productPageAgeYears(ageInYears);
  }

  @override
  void initState() {
    super.initState();
    _fetchProducts();
  }

  @override
  void dispose() {
    _refreshController.dispose();
    super.dispose();
  }

  void _fetchProducts({bool isRefresh = false}) async {
    if (_isLoading) return;

    if (mounted) {
      setState(() => _isLoading = true);
    }

    try {
      if (isRefresh) {
        _refreshController.resetNoData();
      }

      final products = await ProductService.fetchProducts(
        page: isRefresh ? 1 : _currentPage,
        limit: 10,
        age: widget.ageList,
      );

      if (mounted) {
        setState(() {
          if (isRefresh) {
            _products.clear();
            _currentPage = 1;
          }
          _products.addAll(products);
          _currentPage++;
          _hasMore = products.length >= 10;
        });
      }

      if (isRefresh) {
        _refreshController.refreshCompleted();
      } else {
        _refreshController.loadComplete();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppLocalizations.of(context)!.productPageLoadError),
          ),
        );
      }

      if (isRefresh) {
        _refreshController.refreshFailed();
      } else {
        _refreshController.loadFailed();
      }
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.productPageAgeTitle(widget.age),
        showBackButton: true,
        showNotification: true,
        showCart: true,
      ),
      body: NotificationListener<ScrollNotification>(
        onNotification: (scrollInfo) {
          if (scrollInfo.metrics.pixels >=
                  scrollInfo.metrics.maxScrollExtent - 300 &&
              _hasMore &&
              !_isLoading) {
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
              if (mode != LoadStatus.loading) return const SizedBox.shrink();
              return const SizedBox(
                height: 60.0,
                child: Center(child: CircularProgressIndicator()),
              );
            },
          ),
          child:
              _products.isEmpty && !_isLoading
                  ? Center(
                    child: Text(
                      AppLocalizations.of(context)!.productPageEmpty,
                      style: const TextStyle(color: Colors.grey, fontSize: 16),
                    ),
                  )
                  : Padding(
                    padding: const EdgeInsets.all(16),
                    child: GridView.builder(
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 12,
                            mainAxisSpacing: 12,
                            childAspectRatio: 0.75,
                          ),
                      itemCount: _products.length,
                      itemBuilder: (context, index) {
                        return _buildProductCard(_products[index]);
                      },
                    ),
                  ),
        ),
      ),
    );
  }

  Widget _buildProductCard(Product product) {
    final rawImages = product.images;
    final imageUrl =
        rawImages is List && rawImages.isNotEmpty
            ? rawImages.first?.toString()
            : null;

    return InkWell(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => ProductDetailScreen(product: product),
          ),
        );
      },
      borderRadius: BorderRadius.circular(12),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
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
                    Icons.local_florist,
                    size: 48,
                    color: Colors.grey.shade400,
                  ),
                ),
              ),
            Expanded(
              flex: 2,
              child: Padding(
                padding: const EdgeInsets.all(6),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const SizedBox.shrink(),
                    const SizedBox(height: 4),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Expanded(
                          child: Text(
                            product.displayName,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: Colors.black87,
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF4D785E),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            AppUtils.formatCurrency(product.price),
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (product.birthDate != null) ...[
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Icon(
                            Icons.calendar_today,
                            size: 11,
                            color: Colors.orange.shade600,
                          ),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(
                              _calculateAgeFromBirthDate(
                                context,
                                product.birthDate,
                              ),
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w500,
                                color: Colors.orange.shade600,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ] else if (product.age != null) ...[
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Icon(
                            Icons.calendar_today,
                            size: 11,
                            color: Colors.orange.shade600,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            AppLocalizations.of(
                              context,
                            )!.productPageAgeYears(product.age ?? 0),
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w500,
                              color: Colors.orange.shade600,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
