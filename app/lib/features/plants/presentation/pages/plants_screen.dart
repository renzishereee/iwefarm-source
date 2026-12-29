import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/features/plants/models/plant.dart';
import 'package:iwefarm/features/plants/services/plant_service.dart';
import 'package:iwefarm/features/plants/presentation/widgets/plant_card.dart';
import 'package:iwefarm/features/plants/presentation/widgets/transfer_plants_dialog.dart';
import 'package:iwefarm/features/plants/presentation/pages/plant_transfer_history_screen.dart';
import 'package:iwefarm/features/plants/presentation/pages/plant_detail_screen.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PlantsScreen extends StatefulWidget {
  final int? filterAge;

  const PlantsScreen({super.key, this.filterAge});

  @override
  State<PlantsScreen> createState() => _PlantsScreenState();
}

class _PlantsScreenState extends State<PlantsScreen> {
  List<Plant> _plants = [];
  final Set<int> _selectedPlantIds = {};
  PaginationInfo? _pagination;
  bool _isLoading = false;
  bool _isLoadingMore = false;
  int _currentPage = 1;
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _loadPlants();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 200) {
      _loadMorePlants();
    }
  }

  Future<void> _loadPlants({bool refresh = false}) async {
    if (_isLoading) return;

    setState(() {
      _isLoading = true;
      if (refresh) {
        _currentPage = 1;
        _plants.clear();
        _selectedPlantIds.clear();
      }
    });

    try {
      final response = await PlantService.fetchPlants(
        page: _currentPage,
        age: widget.filterAge,
      );
      setState(() {
        if (refresh || _currentPage == 1) {
          _plants = response.products;
        } else {
          _plants.addAll(response.products);
        }
        _pagination = response.pagination;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!.plantsScreenLoadError(e.toString().replaceAll('Exception: ', '')),
            ),
          ),
        );
      }
    }
  }

  Future<void> _loadMorePlants() async {
    if (_isLoadingMore ||
        _pagination == null ||
        _currentPage >= _pagination!.totalPages) {
      return;
    }

    setState(() => _isLoadingMore = true);
    _currentPage++;

    try {
      final response = await PlantService.fetchPlants(
        page: _currentPage,
        age: widget.filterAge,
      );
      setState(() {
        _plants.addAll(response.products);
        _pagination = response.pagination;
        _isLoadingMore = false;
      });
    } catch (e) {
      setState(() {
        _isLoadingMore = false;
        _currentPage--;
      });
    }
  }

  void _toggleSelection(int plantId) {
    final idx = _plants.indexWhere((p) => p.id == plantId);
    if (idx == -1) return;
    final plant = _plants[idx];
    if (plant.isLocked) return;

    setState(() {
      if (_selectedPlantIds.contains(plantId)) {
        _selectedPlantIds.remove(plantId);
      } else {
        _selectedPlantIds.add(plantId);
      }
    });
  }

  void _selectAll() {
    setState(() {
      final selectable =
          _plants.where((p) => !p.isLocked).map((p) => p.id).toList();
      if (_selectedPlantIds.length == selectable.length) {
        _selectedPlantIds.clear();
      } else {
        _selectedPlantIds.clear();
        _selectedPlantIds.addAll(selectable);
      }
    });
  }

  Future<void> _showTransferDialog() async {
    if (_selectedPlantIds.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.plantsScreenSelectAtLeastOne),
        ),
      );
      return;
    }

    final result = await showDialog<Map<String, dynamic>>(
      context: context,
      builder:
          (context) =>
              TransferPlantsDialog(selectedCount: _selectedPlantIds.length),
    );

    if (result != null && result['confirmed'] == true) {
      await _transferSelectedPlants(result['toUserId'], pin: result['pin']);
    }
  }

  Future<void> _transferSelectedPlants(int toUserId, {String? pin}) async {
    try {
      await PlantService.transferMultiplePlants(
        productIds: _selectedPlantIds.toList(),
        toUserId: toUserId,
        pin: pin,
      );

      if (mounted) {
        AppUtils.showSuccessSnackBar(
          context,
          AppLocalizations.of(context)!.plantsScreenTransferSuccessMessage(_selectedPlantIds.length),
        );
        final transferredCount = _selectedPlantIds.length;
        _selectedPlantIds.clear();
        _loadPlants(refresh: true);

        await showDialog<void>(
          context: context,
          barrierDismissible: true,
          builder:
              (context) => Dialog(
                insetPadding: const EdgeInsets.symmetric(horizontal: 40),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 20,
                    vertical: 18,
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(
                          color: Colors.green.shade50,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.check_circle,
                          size: 44,
                          color: Colors.green,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        AppLocalizations.of(context)!.plantsScreenTransferSuccessTitle,
                        style: Theme.of(context).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.bold),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        AppLocalizations.of(context)!.plantsScreenTransferSuccessDetail(transferredCount),
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.grey.shade700),
                      ),
                      const SizedBox(height: 16),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: () => Navigator.of(context).pop(),
                          style: ElevatedButton.styleFrom(
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                          child: Text(AppLocalizations.of(context)!.plantsScreenDoneButton),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!.plantsScreenTransferError(e.toString().replaceAll('Exception: ', '')),
            ),
          ),
        );
      }
    }
  }

  String _formatCurrency(int amount) {
    final formatter = NumberFormat('#,###', 'vi_VN');
    return '${formatter.format(amount)}đ';
  }

  void _navigateToPlantDetail(Plant plant) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder:
            (context) =>
                PlantDetailScreen(slug: plant.slug, plantName: plant.name),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      appBar: CommonAppBar(
        title:
            widget.filterAge != null
                ? AppLocalizations.of(context)!.plantsScreenTitleWithAge(widget.filterAge!)
                : AppLocalizations.of(context)!.plantsScreenTitle,
        backgroundColor: AppColors.lightPrimary,
        showBackButton: true,
        showNotification: true,
        showCart: true,
        additionalActions: [
          IconButton(
            icon: const Icon(Icons.history, color: Colors.black87),
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (context) => const PlantTransferHistoryScreen(),
                ),
              );
            },
            tooltip: AppLocalizations.of(context)!.plantsScreenTransactionHistoryTooltip,
          ),
          if (_plants.isNotEmpty)
            TextButton(
              onPressed: _selectAll,
              child: Text(
                _selectedPlantIds.length == _plants.length
                    ? AppLocalizations.of(context)!.plantsScreenDeselectAll
                    : AppLocalizations.of(context)!.plantsScreenSelectAll,
                style: TextStyle(color: AppColors.lightOnPrimary),
              ),
            ),
        ],
      ),
      body:
          _isLoading && _plants.isEmpty
              ? const Center(child: CircularProgressIndicator())
              : _plants.isEmpty
              ? Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.eco, size: 64, color: Colors.grey),
                    const SizedBox(height: 16),
                    Text(
                      AppLocalizations.of(context)!.plantsScreenEmptyState,
                      style: const TextStyle(fontSize: 16, color: Colors.grey),
                    ),
                  ],
                ),
              )
              : Column(
                children: [
                  if (_selectedPlantIds.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.all(16),
                      color: AppColors.lightPrimary.withOpacity(0.1),
                      child: Column(
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  AppLocalizations.of(context)!.plantsScreenSelectedCount(_selectedPlantIds.length),
                                  style: TextStyle(
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.lightPrimary,
                                  ),
                                ),
                              ),
                              ConstrainedBox(
                                constraints: const BoxConstraints(
                                  minWidth: 120,
                                  maxWidth: 200,
                                ),
                                child: ElevatedButton(
                                  onPressed: _showTransferDialog,
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: AppColors.lightPrimary,
                                    foregroundColor: Colors.white,
                                    padding: EdgeInsets.symmetric(
                                      horizontal: 12,
                                      vertical: 10,
                                    ),
                                  ),
                                  child: Text(
                                    AppLocalizations.of(context)!.plantsScreenTransferButton,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    softWrap: false,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),

                  Expanded(
                    child: RefreshIndicator(
                      onRefresh: () => _loadPlants(refresh: true),
                      child: ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(16),
                        itemCount: _plants.length + (_isLoadingMore ? 1 : 0),
                        itemBuilder: (context, index) {
                          if (index == _plants.length) {
                            return const Center(
                              child: Padding(
                                padding: EdgeInsets.all(16.0),
                                child: CircularProgressIndicator(),
                              ),
                            );
                          }

                          final plant = _plants[index];
                          final isSelected = _selectedPlantIds.contains(
                            plant.id,
                          );

                          return PlantCard(
                            plant: plant,
                            isSelected: isSelected,
                            onTap: () => _toggleSelection(plant.id),
                            onViewDetail: () => _navigateToPlantDetail(plant),
                            onHarvest:
                                plant.canHarvest
                                    ? () => _navigateToPlantDetail(plant)
                                    : null,
                            formatCurrency: _formatCurrency,
                          );
                        },
                      ),
                    ),
                  ),
                ],
              ),
    );
  }
}
