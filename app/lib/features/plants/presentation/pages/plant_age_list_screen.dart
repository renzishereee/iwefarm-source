import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/features/plants/models/plant_age_group.dart';
import 'package:iwefarm/features/plants/services/plant_service.dart';
import 'package:iwefarm/features/plants/presentation/pages/plants_screen.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class PlantAgeListScreen extends StatefulWidget {
  const PlantAgeListScreen({super.key});

  @override
  State<PlantAgeListScreen> createState() => _PlantAgeListScreenState();
}

class _PlantAgeListScreenState extends State<PlantAgeListScreen> {
  List<PlantAgeGroup> _ageGroups = [];
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _loadAgeGroups();
  }

  Future<void> _loadAgeGroups({bool refresh = false}) async {
    if (_isLoading) return;

    setState(() {
      _isLoading = true;
      if (refresh) {
        _ageGroups.clear();
      }
    });

    try {
      final response = await PlantService.fetchPlantAges();
      setState(() {
        _ageGroups = response.ageGroups;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)!.plantAgeListScreenLoadError(
                e.toString().replaceAll('Exception: ', ''),
              ),
            ),
          ),
        );
      }
    }
  }

  void _navigateToPlantsByAge(int age, int totalStock) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => PlantsScreen(filterAge: age),
      ),
    );
  }

  String _formatNumber(int count) {
    final formatter = NumberFormat('#,###', 'vi_VN');
    return formatter.format(count);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.plantsScreenTitle,
        backgroundColor: AppColors.lightPrimary,
        showBackButton: true,
        showNotification: true,
        showCart: true,
      ),
      body: _isLoading && _ageGroups.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : _ageGroups.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.eco, size: 64, color: Colors.grey),
                      const SizedBox(height: 16),
                      Text(
                        AppLocalizations.of(context)!.plantsScreenEmptyState,
                        style: const TextStyle(
                            fontSize: 16, color: Colors.grey),
                      ),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: () => _loadAgeGroups(refresh: true),
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: Text(
                          AppLocalizations.of(context)!
                              .plantAgeListScreenHeader,
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Colors.black87,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      ..._ageGroups.map((group) => _buildAgeCard(group)),
                    ],
                  ),
                ),
    );
  }

  Widget _buildAgeCard(PlantAgeGroup group) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: InkWell(
        onTap: () => _navigateToPlantsByAge(group.age, group.totalStock),
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: AppColors.lightPrimary.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.eco,
                      color: AppColors.lightPrimary,
                      size: 28,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      AppLocalizations.of(context)!
                          .sellerSellOrderDetailPageAgeValue(group.age),
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        color: AppColors.lightPrimary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLocalizations.of(context)!
                          .plantAgeListScreenAgeCardTitle(group.age),
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: Colors.black87,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Icon(
                          Icons.inventory_2_outlined,
                          size: 16,
                          color: Colors.grey.shade600,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          AppLocalizations.of(context)!
                              .sellOrderDetailPageQuantityValue(
                                  _formatNumber(group.totalStock)),
                          style: TextStyle(
                            fontSize: 14,
                            color: Colors.grey.shade600,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Icon(
                Icons.chevron_right,
                color: Colors.grey.shade400,
                size: 28,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
