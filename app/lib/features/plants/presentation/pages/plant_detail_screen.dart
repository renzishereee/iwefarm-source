import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/order/presentation/widgets/qr_payment_dialog.dart';
import 'package:iwefarm/features/plants/models/plant_detail.dart';
import 'package:iwefarm/features/plants/services/plant_service.dart';
import 'package:iwefarm/features/plants/utils/plant_age_image.dart';
import 'package:flutter_html/flutter_html.dart';
import 'package:iwefarm/features/plants/presentation/pages/plant_cell_location_page.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

class PlantDetailScreen extends StatefulWidget {
  final String slug;
  final String plantName;

  const PlantDetailScreen({
    super.key,
    required this.slug,
    required this.plantName,
  });

  @override
  State<PlantDetailScreen> createState() => _PlantDetailScreenState();
}

class _PlantDetailScreenState extends State<PlantDetailScreen> {
  PlantDetail? _plantDetail;
  bool _isLoading = true;
  String? _errorMessage;
  int _currentImageIndex = 0;
  bool _isDescriptionExpanded = false;
  bool _isExtending = false;
  bool _isSavingQr = false;
  bool _isHarvesting = false;
  List<Map<String, dynamic>> _feeOptions = [];

  bool get _canHarvest {
    final plant = _plantDetail;
    if (plant == null) return false;

    return plant.age >= 4 &&
        plant.status?.toLowerCase() != 'harvested' &&
        !plant.isLocked;
  }

  DateTime? _getRenewalWindowStart(String endDate) {
    final parsedEndDate = DateTime.tryParse(endDate);
    if (parsedEndDate == null) return null;

    return DateTime(
      parsedEndDate.year,
      parsedEndDate.month - 2,
      parsedEndDate.day,
      parsedEndDate.hour,
      parsedEndDate.minute,
      parsedEndDate.second,
      parsedEndDate.millisecond,
      parsedEndDate.microsecond,
    );
  }

  bool _canExtendServiceNow(ProductService service) {
    final renewalWindowStart = _getRenewalWindowStart(service.endDate);
    if (renewalWindowStart == null) return true;
    return !DateTime.now().isBefore(renewalWindowStart);
  }

  String? _getRenewalWindowNotice(ProductService service) {
    final renewalWindowStart = _getRenewalWindowStart(service.endDate);
    if (renewalWindowStart == null || _canExtendServiceNow(service)) {
      return null;
    }

    final formattedDate =
        '${renewalWindowStart.day.toString().padLeft(2, '0')}/'
        '${renewalWindowStart.month.toString().padLeft(2, '0')}/'
        '${renewalWindowStart.year}';
    return AppLocalizations.of(context)!
        .plantDetailScreenRenewalWindowNotice(formattedDate);
  }

  @override
  void initState() {
    super.initState();
    _loadPlantDetail();
  }

  Future<void> _loadPlantDetail() async {
    try {
      setState(() {
        _isLoading = true;
        _errorMessage = null;
      });

      final plantDetail = await PlantService.fetchPlantDetail(widget.slug);

      try {
        final servicesData = await PlantService.fetchProductServices(
          plantDetail.id,
        );
        setState(() {
          _feeOptions = servicesData['fee_options'];
        });
      } catch (e) {
        log('Error fetching product services: $e', 'error');
      }

      setState(() {
        _plantDetail = plantDetail;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = AppLocalizations.of(context)!.plantDetailScreenLoadError(e.toString());
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child:
            _isLoading
                ? _buildLoadingState()
                : _errorMessage != null
                ? _buildErrorState()
                : _buildContent(),
      ),
    );
  }

  Widget _buildLoadingState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const CircularProgressIndicator(
            valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF4CAF50)),
          ),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context)!.plantDetailScreenLoading,
            style: TextStyle(color: Color(0xFF2E7D32), fontSize: 16),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.error_outline, color: Colors.red[400], size: 64),
            const SizedBox(height: 16),
            Text(
              _errorMessage ?? AppLocalizations.of(context)!.plantDetailScreenGenericError,
              style: const TextStyle(color: Color(0xFF2E7D32), fontSize: 16),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: _loadPlantDetail,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 12,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: Text(AppLocalizations.of(context)!.plantDetailScreenRetry),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildContent() {
    if (_plantDetail == null) return const SizedBox.shrink();

    return CustomScrollView(
      slivers: [
        _buildAppBar(),
        SliverToBoxAdapter(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildImageSection(),
              const SizedBox(height: 20),
              _buildBasicInfo(),
              if (_canHarvest) ...[
                const SizedBox(height: 20),
                _buildHarvestAction(),
              ],
              const SizedBox(height: 20),
              _buildLocationInfo(),
              if (_plantDetail!.careHistories.isNotEmpty) ...[
                const SizedBox(height: 20),
                _buildCareHistorySection(),
              ],
              const SizedBox(height: 20),
              _buildDetailInfo(),
              const SizedBox(height: 20),
              _buildAdditionalInfo(),
              const SizedBox(height: 30),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildAppBar() {
    return SliverAppBar(
      backgroundColor: const Color(0xFF4CAF50),
      foregroundColor: Colors.white,
      title: Text(
        _plantDetail?.displayName ?? widget.plantName,
        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 18),
      ),
      centerTitle: true,
      floating: true,
      leading: IconButton(
        icon: const Icon(Icons.arrow_back_ios_new, size: 20),
        onPressed: () => Navigator.of(context).pop(),
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.refresh),
          onPressed: _loadPlantDetail,
        ),
      ],
    );
  }

  Widget _buildImageSection() {
    final images = _plantDetail!.images;

    if (images.isEmpty) {
      return Container(
        height: 250,
        margin: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.grey[100],
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.grey[300]!),
        ),
        clipBehavior: Clip.antiAlias,
        child: Image.asset(
          plantAgeImageAsset(_plantDetail!.age),
          fit: BoxFit.contain,
          errorBuilder: (context, error, stackTrace) => Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.image_not_supported, size: 64, color: Colors.grey),
                const SizedBox(height: 8),
                Text(
                  AppLocalizations.of(context)!.plantDetailScreenNoImages,
                  style: TextStyle(color: Colors.grey, fontSize: 16),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Column(
      children: [
        Container(
          height: 250,
          margin: const EdgeInsets.symmetric(horizontal: 16),
          child: PageView.builder(
            itemCount: images.length,
            onPageChanged: (index) {
              setState(() {
                _currentImageIndex = index;
              });
            },
            itemBuilder: (context, index) {
              return Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.1),
                      spreadRadius: 0,
                      blurRadius: 10,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: Image.network(
                    images[index],
                    fit: BoxFit.cover,
                    loadingBuilder: (context, child, loadingProgress) {
                      if (loadingProgress == null) return child;
                      return Container(
                        color: Colors.grey[100],
                        child: const Center(
                          child: CircularProgressIndicator(
                            valueColor: AlwaysStoppedAnimation<Color>(
                              Color(0xFF4CAF50),
                            ),
                          ),
                        ),
                      );
                    },
                    errorBuilder: (context, error, stackTrace) {
                      return Container(
                        color: Colors.grey[100],
                        child: const Center(
                          child: Icon(
                            Icons.broken_image,
                            size: 64,
                            color: Colors.grey,
                          ),
                        ),
                      );
                    },
                  ),
                ),
              );
            },
          ),
        ),
        if (images.length > 1) ...[
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children:
                images.asMap().entries.map((entry) {
                  return Container(
                    width: 8,
                    height: 8,
                    margin: const EdgeInsets.symmetric(horizontal: 2),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color:
                          _currentImageIndex == entry.key
                              ? const Color(0xFF4CAF50)
                              : Colors.grey[300],
                    ),
                  );
                }).toList(),
          ),
        ],
      ],
    );
  }

  Widget _buildBasicInfo() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
                  Icons.local_florist,
                  color: Color(0xFF4CAF50),
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Text(
                AppLocalizations.of(context)!.plantDetailScreenBasicInfo,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF2E7D32),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenPlantName, _plantDetail!.name),
          _buildExpandableDescription(AppLocalizations.of(context)!.plantDetailScreenDescription, _plantDetail!.displayDescription),
          _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenAge, _plantDetail!.ageText),
          _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenCurrentValue, '${_plantDetail!.formattedPrice}đ'),
          if ((_plantDetail!.serviceFeeTotal ?? 0) > 0) ...[
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenBasePrice, _formatCurrency(_plantDetail!.basePrice)),
            _buildInfoRow(
              AppLocalizations.of(context)!.plantDetailScreenServiceFee,
              _formatCurrency(_plantDetail!.serviceFeeTotal),
            ),
          ],
          _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenQuantity, '${_plantDetail!.stock}'),
          _buildInfoRow(
            AppLocalizations.of(context)!.plantDetailScreenStatus,
            _plantDetail!.isActive ? AppLocalizations.of(context)!.plantDetailScreenStatusActive : AppLocalizations.of(context)!.plantDetailScreenStatusInactive,
          ),
        ],
      ),
    );
  }

  Widget _buildHarvestAction() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
        border: Border.all(
          color: const Color(0xFF4CAF50).withValues(alpha: 0.25),
        ),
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
                  Icons.agriculture,
                  color: Color(0xFF4CAF50),
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  AppLocalizations.of(context)!.plantDetailScreenHarvestPlant,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF2E7D32),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: _isHarvesting ? null : _showHarvestDialog,
              icon:
                  _isHarvesting
                      ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Colors.white,
                          ),
                        ),
                      )
                      : const Icon(Icons.inventory_2_outlined, size: 18),
              label: Text(_isHarvesting ? AppLocalizations.of(context)!.plantDetailScreenProcessing : AppLocalizations.of(context)!.plantDetailScreenHarvest),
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
        ],
      ),
    );
  }

  Widget _buildLocationInfo() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
                  Icons.location_on,
                  color: Color(0xFF4CAF50),
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Text(
                AppLocalizations.of(context)!.plantDetailScreenPlantingLocation,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF2E7D32),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_plantDetail!.gardenName != null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenGarden, _plantDetail!.gardenName!)
          else
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenGarden, AppLocalizations.of(context)!.plantDetailScreenNoInfo),
          if (_plantDetail!.bedName != null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenBed, _plantDetail!.bedName!)
          else
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenBed, AppLocalizations.of(context)!.plantDetailScreenNoInfo),
          if (_plantDetail!.cellNumber != null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenCell, _plantDetail!.cellNumber.toString())
          else
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenCell, AppLocalizations.of(context)!.plantDetailScreenNoCellSelected),
          if (_plantDetail!.gardenId != null &&
              _plantDetail!.bedId != null &&
              _plantDetail!.cellNumber != null) ...[
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder:
                          (context) => PlantCellLocationPage(
                            gardenId: _plantDetail!.gardenId!,
                            bedId: _plantDetail!.bedId!,
                            gardenName: _plantDetail!.gardenName,
                            bedName: _plantDetail!.bedName,
                            plantCellNumber: _plantDetail!.cellNumber,
                          ),
                    ),
                  );
                },
                icon: const Icon(Icons.map, size: 18),
                label: Text(AppLocalizations.of(context)!.plantDetailScreenViewLocationOnMap),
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
          ],
        ],
      ),
    );
  }

  Widget _buildDetailInfo() {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
                  Icons.info_outline,
                  color: Color(0xFF4CAF50),
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Text(
                AppLocalizations.of(context)!.plantDetailScreenDetailInfo,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF2E7D32),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (_plantDetail!.code != null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenPlantCode, _plantDetail!.code!),
          if (_plantDetail!.code == null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenPlantCode, _plantDetail!.id.toString()),
          if (_plantDetail!.status != null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenDetailedStatus, _plantDetail!.status!),
          if (_plantDetail!.formattedBirthDate != null)
            _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenBirthDate, _plantDetail!.formattedBirthDate!),
          _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenCreatedAt, _plantDetail!.formattedCreatedAt),
          _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenUpdatedAt, _plantDetail!.formattedUpdatedAt),
        ],
      ),
    );
  }

  Widget _buildCareHistorySection() {
    final histories = _plantDetail!.careHistories;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
                  AppLocalizations.of(context)!.plantDetailScreenCareHistory,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF2E7D32),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          ...histories.asMap().entries.map((entry) {
            return _buildCareHistoryCard(entry.value, entry.key);
          }),
        ],
      ),
    );
  }

  Widget _buildCareHistoryCard(PlantCareHistory history, int index) {
    return Container(
      margin: EdgeInsets.only(
        bottom: index < _plantDetail!.careHistories.length - 1 ? 12 : 0,
      ),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFF4CAF50).withValues(alpha: 0.04),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: const Color(0xFF4CAF50).withValues(alpha: 0.18),
        ),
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
                    color: Color(0xFF2E7D32),
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              _buildCareScopeBadge(history.scopeName),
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
                color: Colors.grey[700],
                fontSize: 14,
                height: 1.35,
              ),
            ),
          ],
          if (history.note != null && history.note!.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.plantDetailScreenNote(history.note!),
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 13,
                height: 1.35,
              ),
            ),
          ],
          if (history.images.isNotEmpty) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 64,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: history.images.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, imageIndex) {
                  return ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network(
                      history.images[imageIndex],
                      width: 64,
                      height: 64,
                      fit: BoxFit.cover,
                      errorBuilder:
                          (_, __, ___) => Container(
                            width: 64,
                            height: 64,
                            color: Colors.grey[200],
                            child: const Icon(
                              Icons.broken_image,
                              color: Colors.grey,
                            ),
                          ),
                    ),
                  );
                },
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildCareScopeBadge(String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: const Color(0xFF4CAF50),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  Widget _buildCareMeta(IconData icon, String text) {
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 260),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: Colors.grey[600]),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              text,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(color: Colors.grey[700], fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAdditionalInfo() {
    return Column(
      children: [
        _buildQrCodeSection(),
        const SizedBox(height: 20),
        Container(
          margin: const EdgeInsets.symmetric(horizontal: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: Colors.grey.withOpacity(0.1),
                spreadRadius: 0,
                blurRadius: 10,
                offset: const Offset(0, 2),
              ),
            ],
            border: Border.all(color: Colors.grey[200]!),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: const Color(0xFF4CAF50).withOpacity(0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Icon(
                      Icons.videocam,
                      color: Color(0xFF4CAF50),
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    AppLocalizations.of(context)!.plantDetailScreenSurveillanceCamera,
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF2E7D32),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              if (_plantDetail!.cameraUrl != null) ...[
                _buildInfoRow('Camera URL', _plantDetail!.cameraUrl!),
                if (_plantDetail!.cameraUsername != null)
                  _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenUsername, _plantDetail!.cameraUsername!),
              ] else
                _buildInfoRow(AppLocalizations.of(context)!.plantDetailScreenStatus, AppLocalizations.of(context)!.plantDetailScreenNoCamera),
            ],
          ),
        ),

        if (_plantDetail!.productServices.isNotEmpty) ...[
          const SizedBox(height: 20),
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: [
                BoxShadow(
                  color: Colors.grey.withOpacity(0.1),
                  spreadRadius: 0,
                  blurRadius: 10,
                  offset: const Offset(0, 2),
                ),
              ],
              border: Border.all(color: Colors.grey[200]!),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF4CAF50).withOpacity(0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Icon(
                        Icons.miscellaneous_services,
                        color: Color(0xFF4CAF50),
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      AppLocalizations.of(context)!.plantDetailScreenServicesInUse,
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF2E7D32),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                ...(_plantDetail!.productServices.asMap().entries.map((entry) {
                  final index = entry.key;
                  final service = entry.value;
                  return _buildServiceCard(service, index);
                }).toList()),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildServiceCard(service, int index) {
    final canExtendNow = _canExtendServiceNow(service);
    final renewalWindowNotice = _getRenewalWindowNotice(service);

    return Container(
      margin: EdgeInsets.only(
        bottom: index < _plantDetail!.productServices.length - 1 ? 16 : 0,
      ),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF4CAF50).withOpacity(0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFF4CAF50).withOpacity(0.2)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  service.serviceTypeName,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF2E7D32),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 120),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: _getStatusColor(service.status),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    service.statusName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Icon(Icons.calendar_today, size: 16, color: Colors.grey[600]),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  AppLocalizations.of(context)!.plantDetailScreenServiceFrom(service.formattedStartDate),
                  style: TextStyle(fontSize: 14, color: Colors.grey[700]),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Icon(Icons.event, size: 16, color: Colors.grey[600]),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  AppLocalizations.of(context)!.plantDetailScreenServiceTo(service.formattedEndDate),
                  style: TextStyle(fontSize: 14, color: Colors.grey[700]),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Icon(
                service.isExpired ? Icons.timer_off_outlined : Icons.hourglass_bottom,
                size: 16,
                color: service.isExpired
                    ? Colors.red[600]
                    : (service.isExpiringSoon
                        ? Colors.orange[700]
                        : const Color(0xFF2E7D32)),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  service.isExpired
                      ? AppLocalizations.of(context)!.plantDetailScreenExpired
                      : AppLocalizations.of(context)!.plantDetailScreenRemainingTime(service.remainingText.replaceFirst('Còn ', '')),
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: service.isExpired
                        ? Colors.red[600]
                        : (service.isExpiringSoon
                            ? Colors.orange[800]
                            : const Color(0xFF2E7D32)),
                  ),
                ),
              ),
            ],
          ),
          if (service.amount != null) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(Icons.monetization_on, size: 16, color: Colors.grey[600]),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    AppLocalizations.of(context)!.plantDetailScreenAmount(_formatCurrency(service.amount)),
                    style: TextStyle(fontSize: 14, color: Colors.grey[700]),
                  ),
                ),
              ],
            ),
          ],
          if (renewalWindowNotice != null) ...[
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: const Color(0xFFFFF3E0),
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: const Color(0xFFFFCC80)),
              ),
              child: Text(
                renewalWindowNotice,
                style: const TextStyle(
                  fontSize: 12,
                  height: 1.35,
                  color: Color(0xFF8A4B08),
                ),
              ),
            ),
          ],
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed:
                  _isExtending || !canExtendNow
                      ? null
                      : () {
                        final serviceFeeOptions =
                            _feeOptions
                                .where(
                                  (option) =>
                                      option['fee_type'] == service.serviceType,
                                )
                                .toList();
                        _showExtendServiceDialog(service, serviceFeeOptions);
                      },
              icon: const Icon(Icons.autorenew, size: 16),
              label: Text(AppLocalizations.of(context)!.plantDetailScreenRenewService),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status.toLowerCase()) {
      case 'active':
        return const Color(0xFF4CAF50);
      case 'expired':
        return Colors.red;
      case 'cancelled':
        return Colors.grey;
      case 'extended':
        return Colors.orange;
      default:
        return Colors.grey;
    }
  }

  Widget _buildExpandableDescription(String label, String description) {
    const int maxLines = 3;

    final strippedContent = description
        .replaceAll(RegExp(r'<[^>]*>'), '')
        .replaceAll('&nbsp;', ' ')
        .trim();

    final displayDescription = strippedContent.isEmpty
        ? '<p style="color: #999">${AppLocalizations.of(context)!.plantDetailScreenNoDescription}</p>'
        : description;

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          const Text(
            ': ',
            style: TextStyle(
              color: Color(0xFF2E7D32),
              fontSize: 14,
              fontWeight: FontWeight.w500,
            ),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                LayoutBuilder(
                  builder: (context, constraints) {
                    final plainText =
                        displayDescription
                            .replaceAll(RegExp(r'<[^>]*>'), '')
                            .replaceAll('&nbsp;', ' ')
                            .trim();

                    final span = TextSpan(
                      text: plainText,
                      style: const TextStyle(
                        color: Color(0xFF2E7D32),
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    );

                    final tp = TextPainter(
                      text: span,
                      maxLines: maxLines,
                      textDirection: TextDirection.ltr,
                    );
                    tp.layout(maxWidth: constraints.maxWidth);

                    final isTextOverflowing = tp.didExceedMaxLines;

                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        AnimatedCrossFade(
                          firstChild: Text(
                            plainText,
                            style: const TextStyle(
                              color: Color(0xFF2E7D32),
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                            maxLines: maxLines,
                            overflow: TextOverflow.ellipsis,
                          ),
                          secondChild: Html(
                            data: displayDescription,
                            style: {
                              'body': Style(
                                color: const Color(0xFF2E7D32),
                                fontSize: FontSize(14),
                                fontWeight: FontWeight.w600,
                              ),
                            },
                          ),
                          crossFadeState:
                              _isDescriptionExpanded
                                  ? CrossFadeState.showSecond
                                  : CrossFadeState.showFirst,
                          duration: const Duration(milliseconds: 300),
                        ),
                        if (isTextOverflowing) ...[
                          const SizedBox(height: 8),
                          InkWell(
                            onTap: () {
                              setState(() {
                                _isDescriptionExpanded =
                                    !_isDescriptionExpanded;
                              });
                            },
                            borderRadius: BorderRadius.circular(12),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFF4CAF50).withOpacity(0.1),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(
                                  color: const Color(
                                    0xFF4CAF50,
                                  ).withOpacity(0.3),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    _isDescriptionExpanded
                                        ? AppLocalizations.of(context)!.plantDetailScreenCollapse
                                        : AppLocalizations.of(context)!.plantDetailScreenShowMore,
                                    style: const TextStyle(
                                      color: Color(0xFF4CAF50),
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                  AnimatedRotation(
                                    turns: _isDescriptionExpanded ? 0.5 : 0,
                                    duration: const Duration(milliseconds: 300),
                                    child: const Icon(
                                      Icons.keyboard_arrow_down,
                                      color: Color(0xFF4CAF50),
                                      size: 16,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    if (label == 'Camera URL') {
      log('Value: $value', 'debug');
    }
    final displayValue = _wrapLongInlineText(
      value == 'null' ? AppLocalizations.of(context)!.plantDetailScreenNotAvailable : value,
    );

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          const Text(
            ': ',
            style: TextStyle(
              color: Color(0xFF2E7D32),
              fontSize: 14,
              fontWeight: FontWeight.w500,
            ),
          ),
          Expanded(
            child: Text(
              displayValue,
              softWrap: true,
              style: const TextStyle(
                color: Color(0xFF2E7D32),
                fontSize: 14,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _wrapLongInlineText(String value) {
    return value.replaceAllMapped(
      RegExp(r'([/_.\-:?=&])'),
      (match) => '${match.group(1)}\u200B',
    );
  }

  Widget _buildQrCodeSection() {
    final qrData = _plantDetail?.productDetailQr;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
          qrData != null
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
                        AppLocalizations.of(context)!.plantDetailScreenQrCode,
                        style: TextStyle(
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
                      AppLocalizations.of(context)!.plantDetailScreenScanQrHint,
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
                          label: Text(_isSavingQr ? AppLocalizations.of(context)!.plantDetailScreenSaving : AppLocalizations.of(context)!.plantDetailScreenDownload),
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
                          label: Text(AppLocalizations.of(context)!.plantDetailScreenShare),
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
                        AppLocalizations.of(context)!.plantDetailScreenQrNotReady,
                        style: TextStyle(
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
                    AppLocalizations.of(context)!.plantDetailScreenQrNotReadyHint,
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
    final qrData = _plantDetail!.productDetailQr!;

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
    final qrData = _plantDetail?.productDetailQr;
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
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.plantDetailScreenCannotLoadQr);
      }
      return;
    }

    setState(() {
      _isSavingQr = true;
    });

    try {
      final directory = await getApplicationDocumentsDirectory();
      final fileName =
          'QR_${_plantDetail!.name.replaceAll(' ', '_')}_${DateTime.now().millisecondsSinceEpoch}.png';
      final filePath = '${directory.path}/$fileName';

      final file = File(filePath);
      await file.writeAsBytes(bytes);

      if (mounted) {
        AppUtils.showSuccessSnackBar(context, AppLocalizations.of(context)!.plantDetailScreenQrSaved(fileName));
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.plantDetailScreenQrSaveError(e.toString()));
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
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.plantDetailScreenCannotShareQr);
      }
      return;
    }

    try {
      final RenderBox? box = context.findRenderObject() as RenderBox?;
      final Rect? sharePositionOrigin =
          box != null ? box.localToGlobal(Offset.zero) & box.size : null;

      final directory = await getTemporaryDirectory();
      final fileName = 'QR_${_plantDetail!.name.replaceAll(' ', '_')}.png';
      final filePath = '${directory.path}/$fileName';

      final file = File(filePath);
      await file.writeAsBytes(bytes);

      await Share.shareXFiles(
        [XFile(filePath)],
        text: AppLocalizations.of(context)!.plantDetailScreenShareQrText(_plantDetail!.name),
        sharePositionOrigin: sharePositionOrigin,
      );
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.plantDetailScreenQrShareError(e.toString()));
      }
    }
  }

  String _formatCurrency(int? amount) {
    if (amount == null) {
      return AppLocalizations.of(context)!.plantDetailScreenNotAvailable;
    }
    final formatted = amount.toString().replaceAllMapped(
      RegExp(r'\B(?=(\d{3})+(?!\d))'),
      (match) => '.',
    );
    return '$formattedđ';
  }

  Future<void> _showHarvestDialog() async {
    final formKey = GlobalKey<FormState>();
    final nameController = TextEditingController();
    final phoneController = TextEditingController();
    final emailController = TextEditingController();
    final addressController = TextEditingController();
    final shippingFeeController = TextEditingController(text: '0');
    final noteController = TextEditingController();

    Widget buildField({
      required TextEditingController controller,
      required String label,
      required IconData icon,
      TextInputType keyboardType = TextInputType.text,
      int maxLines = 1,
      String? Function(String?)? validator,
    }) {
      return Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          maxLines: maxLines,
          validator: validator,
          decoration: InputDecoration(
            labelText: label,
            prefixIcon: Icon(icon),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
              borderSide: const BorderSide(color: Color(0xFF4CAF50)),
            ),
          ),
        ),
      );
    }

    Map<String, dynamic>? harvestData;
    try {
      harvestData = await showDialog<Map<String, dynamic>>(
        context: context,
        builder: (dialogContext) {
          return AlertDialog(
            insetPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 24,
            ),
            title: Text(AppLocalizations.of(dialogContext)!.plantDetailScreenReceiveInfoTitle),
            content: ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.sizeOf(dialogContext).height * 0.68,
              ),
              child: Form(
                key: formKey,
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      buildField(
                        controller: nameController,
                        label: AppLocalizations.of(dialogContext)!.plantDetailScreenRecipientName,
                        icon: Icons.person_outline,
                        validator:
                            (value) =>
                                value == null || value.trim().isEmpty
                                    ? AppLocalizations.of(dialogContext)!.plantDetailScreenRecipientNameRequired
                                    : null,
                      ),
                      buildField(
                        controller: phoneController,
                        label: AppLocalizations.of(dialogContext)!.plantDetailScreenPhoneNumber,
                        icon: Icons.phone_outlined,
                        keyboardType: TextInputType.phone,
                        validator:
                            (value) =>
                                value == null || value.trim().isEmpty
                                    ? AppLocalizations.of(dialogContext)!.plantDetailScreenPhoneNumberRequired
                                    : null,
                      ),
                      buildField(
                        controller: emailController,
                        label: AppLocalizations.of(dialogContext)!.plantDetailScreenEmail,
                        icon: Icons.email_outlined,
                        keyboardType: TextInputType.emailAddress,
                        validator: (value) {
                          final email = value?.trim() ?? '';
                          if (email.isEmpty) return null;
                          return email.contains('@')
                              ? null
                              : AppLocalizations.of(dialogContext)!.plantDetailScreenInvalidEmail;
                        },
                      ),
                      buildField(
                        controller: addressController,
                        label: AppLocalizations.of(dialogContext)!.plantDetailScreenDeliveryAddress,
                        icon: Icons.location_on_outlined,
                        keyboardType: TextInputType.streetAddress,
                        maxLines: 2,
                        validator:
                            (value) =>
                                value == null || value.trim().isEmpty
                                    ? AppLocalizations.of(dialogContext)!.plantDetailScreenDeliveryAddressRequired
                                    : null,
                      ),
                      buildField(
                        controller: shippingFeeController,
                        label: AppLocalizations.of(dialogContext)!.plantDetailScreenShippingFee,
                        icon: Icons.local_shipping_outlined,
                        keyboardType: TextInputType.number,
                        validator: (value) {
                          final raw = value?.trim().replaceAll('.', '') ?? '';
                          if (raw.isEmpty) return null;
                          final amount = int.tryParse(raw);
                          return amount != null && amount >= 0
                              ? null
                              : AppLocalizations.of(dialogContext)!.plantDetailScreenInvalidShippingFee;
                        },
                      ),
                      buildField(
                        controller: noteController,
                        label: AppLocalizations.of(dialogContext)!.plantDetailScreenNoteField,
                        icon: Icons.note_alt_outlined,
                        keyboardType: TextInputType.multiline,
                        maxLines: 3,
                      ),
                    ],
                  ),
                ),
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(dialogContext).pop(),
                child: Text(AppLocalizations.of(dialogContext)!.plantDetailScreenCancel),
              ),
              ElevatedButton(
                onPressed: () {
                  if (!(formKey.currentState?.validate() ?? false)) return;

                  Navigator.of(dialogContext).pop({
                    'customerName': nameController.text.trim(),
                    'customerPhone': phoneController.text.trim(),
                    'customerEmail': emailController.text.trim(),
                    'shippingAddress': addressController.text.trim(),
                    'shippingFee':
                        int.tryParse(
                          shippingFeeController.text.trim().replaceAll('.', ''),
                        ) ??
                        0,
                    'note': noteController.text.trim(),
                  });
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4CAF50),
                  foregroundColor: Colors.white,
                ),
                child: Text(AppLocalizations.of(dialogContext)!.plantDetailScreenConfirm),
              ),
            ],
          );
        },
      );
    } finally {
      nameController.dispose();
      phoneController.dispose();
      emailController.dispose();
      addressController.dispose();
      shippingFeeController.dispose();
      noteController.dispose();
    }

    if (harvestData != null && mounted) {
      await _handleHarvestPlant(harvestData);
    }
  }

  Future<void> _handleHarvestPlant(Map<String, dynamic> harvestData) async {
    final plant = _plantDetail;
    if (plant == null) return;

    setState(() {
      _isHarvesting = true;
    });

    try {
      final result = await PlantService.harvestPlant(
        plantId: plant.id,
        customerName: harvestData['customerName']?.toString() ?? '',
        customerPhone: harvestData['customerPhone']?.toString() ?? '',
        shippingAddress: harvestData['shippingAddress']?.toString() ?? '',
        customerEmail: harvestData['customerEmail']?.toString(),
        shippingFee:
            harvestData['shippingFee'] is num
                ? (harvestData['shippingFee'] as num).toInt()
                : int.tryParse(harvestData['shippingFee']?.toString() ?? '') ??
                    0,
        note: harvestData['note']?.toString(),
      );

      if (mounted) {
        AppUtils.showSuccessSnackBar(
          context,
          result['message'] ?? AppLocalizations.of(context)!.plantDetailScreenHarvestRequestCreated,
        );
        await _loadPlantDetail();
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.plantDetailScreenHarvestRequestError(e.toString().replaceAll('Exception: ', '')),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isHarvesting = false;
        });
      }
    }
  }

  void _showExtendServiceDialog(
    ProductService service,
    List<Map<String, dynamic>> feeOptions,
  ) {
    showDialog(
      context: context,
      builder:
          (context) => _ExtendServiceDialog(
            service: service,
            feeOptions: feeOptions,
            onExtend: (feeOptionId, paymentMethodId) async {
              await _handleExtendService(
                service.id,
                feeOptionId,
                paymentMethodId,
              );
            },
          ),
    );
  }

  Future<void> _handleExtendService(
    int serviceId,
    int feeOptionId,
    int paymentMethodId,
  ) async {
    setState(() {
      _isExtending = true;
    });

    try {
      final result = await PlantService.extendService(
        serviceId: serviceId,
        feeOptionId: feeOptionId,
        paymentMethodId: paymentMethodId,
      );

      if (mounted) {
        final data = result['data'];

        if (data != null && data['vietqrLink'] != null) {
          await _showVNPayQRDialog(data);
        } else {
          AppUtils.showSuccessSnackBar(
            context,
            result['message'] ?? AppLocalizations.of(context)!.plantDetailScreenExtendSuccess,
          );
          await _loadPlantDetail();
        }
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.plantDetailScreenExtendError(e.toString().replaceAll('Exception: ', '')),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isExtending = false;
        });
      }
    }
  }

  Future<void> _showVNPayQRDialog(Map<String, dynamic> data) async {
    await showQrPaymentDialog(
      context,
      data,
      title: AppLocalizations.of(context)!.plantDetailScreenExtendPaymentTitle,
    );
    if (mounted && Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    }
  }
}

class _ExtendServiceDialog extends StatefulWidget {
  final ProductService service;
  final List<Map<String, dynamic>> feeOptions;
  final Function(int feeOptionId, int paymentMethodId) onExtend;

  const _ExtendServiceDialog({
    required this.service,
    required this.feeOptions,
    required this.onExtend,
  });

  @override
  State<_ExtendServiceDialog> createState() => _ExtendServiceDialogState();
}

class _ExtendServiceDialogState extends State<_ExtendServiceDialog> {
  int? _selectedFeeOptionId;
  int? _selectedPaymentMethodId;
  bool _isLoading = false;
  bool _isLoadingData = true;
  List<Map<String, dynamic>> _paymentMethods = [];
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      setState(() {
        _isLoadingData = true;
        _errorMessage = null;
      });

      final paymentMethods = await PlantService.fetchPaymentMethods();

      setState(() {
        _paymentMethods =
            paymentMethods.where((pm) => pm['active'] == true).toList();
        _isLoadingData = false;
      });
    } catch (e) {
      setState(() {
        _errorMessage = AppLocalizations.of(context)!.plantDetailScreenLoadDataError(e.toString());
        _isLoadingData = false;
      });
    }
  }

  IconData _getPaymentIcon(String code) {
    switch (code) {
      case 'point':
        return Icons.account_balance_wallet;
      case 'vnpay':
        return Icons.qr_code;
      case 'cod':
        return Icons.local_shipping;
      default:
        return Icons.payment;
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(AppLocalizations.of(context)!.plantDetailScreenExtendServiceTitle(widget.service.serviceTypeName)),
      content:
          _isLoadingData
              ? const Center(
                child: Padding(
                  padding: EdgeInsets.all(20.0),
                  child: CircularProgressIndicator(
                    valueColor: AlwaysStoppedAnimation<Color>(
                      Color(0xFF4CAF50),
                    ),
                  ),
                ),
              )
              : _errorMessage != null
              ? Center(
                child: Padding(
                  padding: const EdgeInsets.all(20.0),
                  child: Text(
                    _errorMessage!,
                    style: const TextStyle(color: Colors.red),
                    textAlign: TextAlign.center,
                  ),
                ),
              )
              : SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.plantDetailScreenSelectRenewalPackage,
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 8),
                    ...widget.feeOptions.map(
                      (option) => _buildFeeOptionTile(
                        option['id'],
                        AppLocalizations.of(context)!.plantDetailScreenYears(option['years'].toString()),
                        option['price'] ?? 0,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      AppLocalizations.of(context)!.plantDetailScreenPaymentMethod,
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 8),
                    ..._paymentMethods.map(
                      (method) => _buildPaymentMethodTile(
                        method['id'],
                        method['name'] ?? '',
                        _getPaymentIcon(method['code'] ?? ''),
                      ),
                    ),
                  ],
                ),
              ),
      actions: [
        TextButton(
          onPressed: _isLoading ? null : () => Navigator.of(context).pop(),
          child: Text(AppLocalizations.of(context)!.plantDetailScreenCancel),
        ),
        ElevatedButton(
          onPressed:
              _isLoading ||
                      _isLoadingData ||
                      _selectedFeeOptionId == null ||
                      _selectedPaymentMethodId == null
                  ? null
                  : () async {
                    setState(() {
                      _isLoading = true;
                    });
                    try {
                      await widget.onExtend(
                        _selectedFeeOptionId!,
                        _selectedPaymentMethodId!,
                      );
                      if (context.mounted) {
                        Navigator.of(context).pop();
                      }
                    } finally {
                      if (mounted) {
                        setState(() {
                          _isLoading = false;
                        });
                      }
                    }
                  },
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF4CAF50),
            foregroundColor: Colors.white,
          ),
          child:
              _isLoading
                  ? const SizedBox(
                    height: 16,
                    width: 16,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                    ),
                  )
                  : Text(AppLocalizations.of(context)!.plantDetailScreenConfirm),
        ),
      ],
    );
  }

  Widget _buildFeeOptionTile(int id, String label, int price) {
    final isSelected = _selectedFeeOptionId == id;
    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedFeeOptionId = id;
        });
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color:
              isSelected
                  ? const Color(0xFF4CAF50).withOpacity(0.1)
                  : Colors.grey[100],
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected ? const Color(0xFF4CAF50) : Colors.grey[300]!,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              label,
              style: TextStyle(
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                color: isSelected ? const Color(0xFF4CAF50) : Colors.black87,
              ),
            ),
            Text(
              '${price.toString().replaceAllMapped(RegExp(r'\\B(?=(\\d{3})+(?!\\d))'), (match) => '.')}đ',
              style: TextStyle(
                fontWeight: FontWeight.w600,
                color: isSelected ? const Color(0xFF4CAF50) : Colors.black87,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentMethodTile(int id, String label, IconData icon) {
    final isSelected = _selectedPaymentMethodId == id;
    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedPaymentMethodId = id;
        });
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color:
              isSelected
                  ? const Color(0xFF4CAF50).withOpacity(0.1)
                  : Colors.grey[100],
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected ? const Color(0xFF4CAF50) : Colors.grey[300]!,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              icon,
              color: isSelected ? const Color(0xFF4CAF50) : Colors.grey[600],
            ),
            const SizedBox(width: 12),
            Text(
              label,
              style: TextStyle(
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                color: isSelected ? const Color(0xFF4CAF50) : Colors.black87,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
