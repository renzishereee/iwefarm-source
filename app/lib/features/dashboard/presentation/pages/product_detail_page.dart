import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:iwefarm/models/models.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:iwefarm/core/core.dart';
import 'package:flutter_html/flutter_html.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/dashboard/presentation/widgets/fee_selection_widget.dart';
import 'package:iwefarm/features/order/presentation/pages/plant_pre_order_page.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:iwefarm/features/dashboard/services/product_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ProductDetailScreen extends StatefulWidget {
  final Product product;

  ProductDetailScreen({required this.product});

  @override
  _ProductDetailScreenState createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );
  late final PageController _pageController;
  int _currentPage = 0;
  int _quantity = 1;
  int? _selectedCareFeeOptionId;
  int? _selectedInsuranceFeeOptionId;
  bool _isDescriptionExpanded = false;

  Product? _detailedProduct;
  bool _isLoading = false;
  bool _isSavingQr = false;

  Future<void> _fetchProductDetail() async {
    if (!mounted) return;
    setState(() {
      _isLoading = true;
    });
    try {
      final detailedProduct = await ProductService.fetchProductDetail(
        widget.product.slug,
      );
      if (detailedProduct != null && mounted) {
        setState(() {
          _detailedProduct = detailedProduct;
          _isLoading = false;
        });
      } else if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    } catch (e) {
      log('Error fetching product details: $e', 'error');
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  void _onRefresh() async {
    await _fetchProductDetail();
    _refreshController.refreshCompleted();
  }

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
    _fetchProductDetail();
  }

  Widget _buildQrCodeSection() {
    final qrData = _detailedProduct?.qrCodeBase64;

    return Container(
      margin: const EdgeInsets.symmetric(vertical: 16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withValues(alpha: 0.1),
            spreadRadius: 0,
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
        border: Border.all(color: Colors.grey[200]!),
      ),
      child:
          _isLoading
              ? const Center(
                child: Padding(
                  padding: EdgeInsets.all(20.0),
                  child: CircularProgressIndicator(color: Colors.green),
                ),
              )
              : qrData != null
              ? Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFF4CAF50).withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(
                          Icons.qr_code_2,
                          color: Color(0xFF4CAF50),
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        AppLocalizations.of(context)!.productDetailPageQrTitle,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF2E7D32),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Center(
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.grey[300]!),
                      ),
                      child: _buildQrImage(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Center(
                    child: Text(
                      AppLocalizations.of(context)!.productDetailPageQrScanHint,
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey[600],
                        fontStyle: FontStyle.italic,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: _isSavingQr ? null : _saveQrToGallery,
                          icon:
                              _isSavingQr
                                  ? const SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      valueColor: AlwaysStoppedAnimation<Color>(
                                        Colors.white,
                                      ),
                                    ),
                                  )
                                  : const Icon(Icons.download, size: 18),
                          label: Text(_isSavingQr ? AppLocalizations.of(context)!.productDetailPageSaving : AppLocalizations.of(context)!.productDetailPageDownload),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4CAF50),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _shareQrCode,
                          icon: const Icon(Icons.share, size: 18),
                          label: Text(AppLocalizations.of(context)!.productDetailPageShare),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFF4CAF50),
                            side: const BorderSide(color: Color(0xFF4CAF50)),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              )
              : Column(
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: Colors.orange.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(
                          Icons.qr_code,
                          color: Colors.orange,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        AppLocalizations.of(context)!.productDetailPageQrNotReady,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Colors.orange,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Icon(Icons.info_outline, size: 48, color: Colors.grey),
                  const SizedBox(height: 12),
                  Text(
                    AppLocalizations.of(context)!.productDetailPageQrGenerationFailed,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 13,
                      color: Colors.grey,
                      height: 1.4,
                    ),
                  ),
                ],
              ),
    );
  }

  Widget _buildQrImage() {
    final qrData = _detailedProduct?.qrCodeBase64;
    if (qrData == null) return const SizedBox.shrink();

    if (qrData.startsWith('data:image')) {
      final base64String = qrData.split(',').last;
      try {
        final bytes = base64Decode(base64String);
        return Image.memory(
          bytes,
          width: 180,
          height: 180,
          fit: BoxFit.contain,
          errorBuilder: (context, error, stackTrace) {
            return Container(
              width: 180,
              height: 180,
              color: Colors.grey[100],
              child: const Center(
                child: Icon(Icons.broken_image, size: 48, color: Colors.grey),
              ),
            );
          },
        );
      } catch (e) {
        return Container(
          width: 180,
          height: 180,
          color: Colors.grey[100],
          child: const Center(
            child: Icon(Icons.error_outline, size: 48, color: Colors.grey),
          ),
        );
      }
    } else {
      return Image.network(
        qrData,
        width: 180,
        height: 180,
        fit: BoxFit.contain,
        errorBuilder: (context, error, stackTrace) {
          return Container(
            width: 180,
            height: 180,
            color: Colors.grey[100],
            child: const Center(
              child: Icon(Icons.broken_image, size: 48, color: Colors.grey),
            ),
          );
        },
      );
    }
  }

  Uint8List? _getQrBytes() {
    final qrData = _detailedProduct?.qrCodeBase64;
    if (qrData == null) return null;

    if (qrData.startsWith('data:image')) {
      final base64String = qrData.split(',').last;
      try {
        return base64Decode(base64String);
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  Future<void> _saveQrToGallery() async {
    final bytes = _getQrBytes();
    if (bytes == null) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.productDetailPageQrLoadFailed);
      }
      return;
    }

    setState(() {
      _isSavingQr = true;
    });

    try {
      final directory = await getApplicationDocumentsDirectory();
      final name = _detailedProduct?.displayName ?? widget.product.displayName;
      final fileName =
          'QR_${name.replaceAll(' ', '_')}_${DateTime.now().millisecondsSinceEpoch}.png';
      final filePath = '${directory.path}/$fileName';

      final file = File(filePath);
      await file.writeAsBytes(bytes);

      if (mounted) {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.productDetailPageQrSaved(fileName));
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.productDetailPageQrSaveError(e.toString()));
      }
    } finally {
      if (mounted) {
        setState(() {
          _isSavingQr = false;
        });
      }
    }
  }

  Future<void> _shareQrCode() async {
    final bytes = _getQrBytes();
    if (bytes == null) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.productDetailPageQrShareFailed);
      }
      return;
    }

    try {
      final directory = await getTemporaryDirectory();
      final name = _detailedProduct?.displayName ?? widget.product.displayName;
      final fileName = 'QR_${name.replaceAll(' ', '_')}.png';
      final filePath = '${directory.path}/$fileName';

      final file = File(filePath);
      await file.writeAsBytes(bytes);

      if (!mounted) return;

      final RenderBox? box = context.findRenderObject() as RenderBox?;
      final Rect? sharePositionOrigin =
          box != null ? box.localToGlobal(Offset.zero) & box.size : null;

      await Share.shareXFiles(
        [XFile(filePath)],
        text: AppLocalizations.of(context)!.productDetailPageQrShareText(name),
        sharePositionOrigin: sharePositionOrigin,
      );
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.productDetailPageQrShareError(e.toString()));
      }
    }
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

  Widget _buildCareHistorySection(List<ProductCareHistory> histories) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.green.withValues(alpha: 0.04),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.green.withValues(alpha: 0.18)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFF4CAF50).withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(
                  Icons.fact_check_outlined,
                  color: Color(0xFF4CAF50),
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  AppLocalizations.of(context)!.productDetailPageCareHistoryTitle,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF2E7D32),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          ...histories.asMap().entries.map((entry) {
            return _buildCareHistoryItem(
              entry.value,
              entry.key,
              histories.length,
            );
          }),
        ],
      ),
    );
  }

  Widget _buildCareHistoryItem(
    ProductCareHistory history,
    int index,
    int total,
  ) {
    return Container(
      margin: EdgeInsets.only(bottom: index < total - 1 ? 12 : 0),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey[200]!),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  history.title,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    color: Color(0xFF2E7D32),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFF4CAF50),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  history.scopeName,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 10,
            runSpacing: 6,
            children: [
              if (history.formattedCareDate.isNotEmpty)
                _buildCareMeta(Icons.calendar_today, history.formattedCareDate),
              if (history.creatorName != null &&
                  history.creatorName!.isNotEmpty)
                _buildCareMeta(Icons.person_outline, history.creatorName!),
              if (history.status != null && history.status!.isNotEmpty)
                _buildCareMeta(Icons.verified_outlined, history.status!),
            ],
          ),
          if (history.description != null &&
              history.description!.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              history.description!,
              style: TextStyle(
                fontSize: 14,
                color: Colors.grey[700],
                height: 1.35,
              ),
            ),
          ],
          if (history.images.isNotEmpty) ...[
            const SizedBox(height: 10),
            SizedBox(
              height: 58,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: history.images.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder:
                    (context, imageIndex) => ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(
                        history.images[imageIndex],
                        width: 58,
                        height: 58,
                        fit: BoxFit.cover,
                        errorBuilder:
                            (_, __, ___) => Container(
                              width: 58,
                              height: 58,
                              color: Colors.grey[200],
                              child: const Icon(
                                Icons.broken_image,
                                color: Colors.grey,
                              ),
                            ),
                      ),
                    ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildCareMeta(IconData icon, String text) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: Colors.grey[600]),
        const SizedBox(width: 4),
        Text(text, style: TextStyle(color: Colors.grey[700], fontSize: 12)),
      ],
    );
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _promptQuantity() async {
    final controller = TextEditingController(text: '$_quantity');
    final int stock = widget.product.stock;
    final result = await showDialog<int>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: Text(AppLocalizations.of(ctx)!.productDetailPageEnterQuantityTitle),
            content: TextField(
              controller: controller,
              autofocus: true,
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(ctx)!.productDetailPageEnterQuantityHint,
                helperText: stock > 0 ? AppLocalizations.of(ctx)!.productDetailPageRemainingStock(stock) : null,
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
                child: Text(AppLocalizations.of(ctx)!.productDetailPageCancel),
              ),
              ElevatedButton(
                onPressed:
                    () => Navigator.pop(
                      ctx,
                      int.tryParse(controller.text.trim()) ?? 0,
                    ),
                child: Text(AppLocalizations.of(ctx)!.productDetailPageConfirm),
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
    final careHistories =
        _detailedProduct?.careHistories ?? widget.product.careHistories;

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
                    PageView.builder(
                      controller: _pageController,
                      itemCount: widget.product.images.length,
                      onPageChanged:
                          (index) => setState(() => _currentPage = index),
                      itemBuilder: (context, index) {
                        final imageUrl = widget.product.images[index];
                        return GestureDetector(
                          onTap: () => _openGalleryViewer(index),
                          child: Hero(
                            tag: '${widget.product.id}_img_$index',
                            child: Image.network(
                              imageUrl,
                              fit: BoxFit.cover,
                              errorBuilder:
                                  (context, error, stackTrace) => Image.asset(
                                    'assets/placeholder.png',
                                    fit: BoxFit.cover,
                                  ),
                            ),
                          ),
                        );
                      },
                    ),
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 12,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(
                          widget.product.images.length,
                          (index) => AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            margin: const EdgeInsets.symmetric(horizontal: 4.0),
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
                    Text(
                      AppLocalizations.of(context)!.productDetailPageDescriptionTitle,
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: Colors.grey[800],
                      ),
                    ),
                    const SizedBox(height: 8),
                    _buildDescriptionText(),
                    const SizedBox(height: 20),
                    if (widget.product.age != null)
                      _buildDetailRow(AppLocalizations.of(context)!.productDetailPageTreeAge, AppLocalizations.of(context)!.productDetailPageAgeYears(widget.product.age!)),
                    if (widget.product.stock > 0)
                      _buildDetailRow(
                        AppLocalizations.of(context)!.productDetailPageRemainingTrees,
                        '${widget.product.stock}',
                      ),
                    if (widget.product.gardenName != null)
                      _buildDetailRow(AppLocalizations.of(context)!.productDetailPageGarden, widget.product.gardenName!),
                    if (widget.product.bedName != null)
                      _buildDetailRow(AppLocalizations.of(context)!.productDetailPageBed, widget.product.bedName!),
                    if (widget.product.cellNumber != null)
                      _buildDetailRow(AppLocalizations.of(context)!.productDetailPageCell, '${widget.product.cellNumber}'),
                    if (widget.product.status != null)
                      _buildDetailRow(AppLocalizations.of(context)!.productDetailPageStatus, widget.product.status!),
                    if (widget.product.birthDate != null)
                      _buildDetailRow(
                        AppLocalizations.of(context)!.productDetailPagePlantingDate,
                        '${widget.product.birthDate!.day}/${widget.product.birthDate!.month}/${widget.product.birthDate!.year}',
                      ),
                    if (careHistories.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      _buildCareHistorySection(careHistories),
                    ],
                    const SizedBox(height: 16),
                    FeeSelectionWidget(
                      feeOptions: widget.product.feeOptions,
                      selectedCareFeeOptionId: _selectedCareFeeOptionId,
                      selectedInsuranceFeeOptionId:
                          _selectedInsuranceFeeOptionId,
                      onCareFeeSelected: (id) {
                        setState(() {
                          _selectedCareFeeOptionId = id;
                        });
                      },
                      onInsuranceFeeSelected: (id) {
                        setState(() {
                          _selectedInsuranceFeeOptionId = id;
                        });
                      },
                    ),
                    const SizedBox(height: 16),
                    _buildQrCodeSection(),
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
            Expanded(
              child: SizedBox(
                height: 56,
                child: ElevatedButton.icon(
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
                                      title: Text(AppLocalizations.of(context)!.productDetailPageLoginRequiredTitle),
                                      content: Text(
                                        AppLocalizations.of(context)!.productDetailPageLoginRequiredMessage,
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
                                              child: Text(AppLocalizations.of(context)!.productDetailPageCancel2),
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
                                              child: Text(AppLocalizations.of(context)!.productDetailPageLogin),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                              );
                              return;
                            }

                            final feeOptions = widget.product.feeOptions;
                            if (feeOptions != null) {
                              final hasActiveCare =
                                  feeOptions.careFees
                                      .where((f) => f.isActive)
                                      .isNotEmpty;
                              final hasActiveInsurance =
                                  feeOptions.insuranceFees
                                      .where((f) => f.isActive)
                                      .isNotEmpty;

                              if (hasActiveCare &&
                                  _selectedCareFeeOptionId == null) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      AppLocalizations.of(context)!.productDetailPageSelectCarePackage,
                                    ),
                                  ),
                                );
                                return;
                              }

                              if (hasActiveInsurance &&
                                  _selectedInsuranceFeeOptionId == null) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      AppLocalizations.of(context)!.productDetailPageSelectInsurancePackage,
                                    ),
                                  ),
                                );
                                return;
                              }
                            }

                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder:
                                    (context) => ProductPreOrderPage(
                                      product: widget.product,
                                      quantity: _quantity,
                                      selectedCareFeeOptionId:
                                          _selectedCareFeeOptionId,
                                      selectedInsuranceFeeOptionId:
                                          _selectedInsuranceFeeOptionId,
                                    ),
                              ),
                            );
                          }
                          : null,
                  icon: Icon(
                    Icons.flash_on,
                    color:
                        widget.product.stock > 0 ? Colors.white : Colors.grey,
                  ),
                  label: Text(
                    widget.product.stock > 0 ? AppLocalizations.of(context)!.productDetailPageBuyNow : AppLocalizations.of(context)!.productDetailPageOutOfStock,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color:
                          widget.product.stock > 0 ? Colors.white : Colors.grey,
                    ),
                  ),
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
    final description = widget.product.displayDescription ?? AppLocalizations.of(context)!.productDetailPageNoDescription;

    if (description.trim().isEmpty) {
      return Text(
        AppLocalizations.of(context)!.productDetailPageNoDescription,
        style: TextStyle(fontSize: 16, color: Colors.grey[600], height: 1.5),
      );
    }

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
          "p": Style(margin: Margins.only(top: 0, bottom: 8)),
          "ul": Style(margin: Margins.zero, padding: HtmlPaddings.only(left: 18)),
          "ol": Style(margin: Margins.zero, padding: HtmlPaddings.only(left: 18)),
          "li": Style(margin: Margins.only(bottom: 4)),
          "h1": Style(margin: Margins.only(top: 4, bottom: 6)),
          "h2": Style(margin: Margins.only(top: 4, bottom: 6)),
          "h3": Style(margin: Margins.only(top: 4, bottom: 6)),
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
              AppLocalizations.of(context)!.productDetailPageCollapse,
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
            AppLocalizations.of(context)!.productDetailPageShowMore,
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
    final imageWidget = _imageWidgetForSrc(src, fit: BoxFit.contain);
    final interactive = InteractiveViewer(
      panEnabled: true,
      minScale: 1.0,
      maxScale: 4.0,
      child: imageWidget,
    );

    showDialog(
      context: context,
      builder:
          (context) => Dialog(
            backgroundColor: Colors.black.withOpacity(0.85),
            insetPadding: const EdgeInsets.all(8),
            child: GestureDetector(
              onTap: () => Navigator.of(context).pop(),
              child: SizedBox.expand(child: interactive),
            ),
          ),
    );
  }

  void _openGalleryViewer(int initialIndex) {
    final raw = widget.product.images;
    final List<String> imageUrls = (raw is List) ? raw.cast<String>() : [];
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
