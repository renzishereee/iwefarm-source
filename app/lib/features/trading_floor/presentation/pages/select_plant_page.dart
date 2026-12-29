import 'package:flutter/material.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class SelectPlantPage extends StatefulWidget {
  const SelectPlantPage({super.key});

  @override
  State<SelectPlantPage> createState() => _SelectPlantPageState();
}

class _SelectPlantPageState extends State<SelectPlantPage> {
  List<dynamic>? _allPlants;
  List<dynamic> _filteredPlants = [];
  bool _loading = true;
  final _searchController = TextEditingController();

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  String _normalizeSearchText(String value) {
    const vietnameseMap = {
      'à': 'a',
      'á': 'a',
      'ạ': 'a',
      'ả': 'a',
      'ã': 'a',
      'â': 'a',
      'ầ': 'a',
      'ấ': 'a',
      'ậ': 'a',
      'ẩ': 'a',
      'ẫ': 'a',
      'ă': 'a',
      'ằ': 'a',
      'ắ': 'a',
      'ặ': 'a',
      'ẳ': 'a',
      'ẵ': 'a',
      'è': 'e',
      'é': 'e',
      'ẹ': 'e',
      'ẻ': 'e',
      'ẽ': 'e',
      'ê': 'e',
      'ề': 'e',
      'ế': 'e',
      'ệ': 'e',
      'ể': 'e',
      'ễ': 'e',
      'ì': 'i',
      'í': 'i',
      'ị': 'i',
      'ỉ': 'i',
      'ĩ': 'i',
      'ò': 'o',
      'ó': 'o',
      'ọ': 'o',
      'ỏ': 'o',
      'õ': 'o',
      'ô': 'o',
      'ồ': 'o',
      'ố': 'o',
      'ộ': 'o',
      'ổ': 'o',
      'ỗ': 'o',
      'ơ': 'o',
      'ờ': 'o',
      'ớ': 'o',
      'ợ': 'o',
      'ở': 'o',
      'ỡ': 'o',
      'ù': 'u',
      'ú': 'u',
      'ụ': 'u',
      'ủ': 'u',
      'ũ': 'u',
      'ư': 'u',
      'ừ': 'u',
      'ứ': 'u',
      'ự': 'u',
      'ử': 'u',
      'ữ': 'u',
      'ỳ': 'y',
      'ý': 'y',
      'ỵ': 'y',
      'ỷ': 'y',
      'ỹ': 'y',
      'đ': 'd',
    };

    return value.toLowerCase().split('').map((char) {
      return vietnameseMap[char] ?? char;
    }).join().trim();
  }

  @override
  void initState() {
    super.initState();
    _loadPlants();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadPlants() async {
    setState(() => _loading = true);
    final plants = await TradingFloorService.fetchMyPlants();
    if (mounted) {
      setState(() {
        _allPlants = plants ?? [];
        _filteredPlants = List.from(_allPlants!);
        _loading = false;
      });
    }
  }

  void _filterPlants(String query) {
    if (_allPlants == null) return;
    final q = _normalizeSearchText(query);
    setState(() {
      if (q.isEmpty) {
        _filteredPlants = List.from(_allPlants!);
      } else {
        _filteredPlants =
            _allPlants!.where((p) {
              final map = _asMap(p);
              if (map.isEmpty) return false;
              final searchableText =
                  [
                    map['name'],
                    map['slug'],
                    map['garden_name'],
                    map['bed_name'],
                    map['cell_number'] != null ? 'ô ${map['cell_number']}' : '',
                    map['status'],
                  ].where((value) => value != null).join(' ');
              return _normalizeSearchText(searchableText).contains(q);
            }).toList();
      }
    });
  }

  List<Map<String, dynamic>> _getAllServices(Map<String, dynamic> plant) {
    final services = plant['product_services'];
    if (services is List) {
      return services
          .whereType<Map>()
          .map((item) => Map<String, dynamic>.from(item))
          .toList();
    }
    return [];
  }

  bool _hasInvalidServices(Map<String, dynamic> plant) {
    final services = _getAllServices(plant);
    return services.any((s) {
      final status = s['status']?.toString();
      return status == 'expired' || status == 'cancelled';
    });
  }

  String _getServiceLabel(String serviceType) {
    switch (serviceType) {
      case 'care':
        return AppLocalizations.of(context)!.createSellOrderPageServiceCare;
      case 'insurance':
        return AppLocalizations.of(
          context,
        )!.createSellOrderPageServiceInsurance;
      default:
        return serviceType;
    }
  }

  int _getDaysRemaining(String? endDateStr) {
    if (endDateStr == null) return 0;
    final endDate = DateTime.tryParse(endDateStr);
    if (endDate == null) return 0;
    final now = DateTime.now();
    return (endDate.difference(now).inMinutes / 1440).ceil();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.selectPlantPageTitle,
        showBackButton: true,
      ),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: TextField(
                controller: _searchController,
                onChanged: _filterPlants,
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  hintText: AppLocalizations.of(context)!.selectPlantPageSearchHint,
                  hintStyle: TextStyle(color: Colors.grey[400]),
                  prefixIcon: const Icon(Icons.search, color: Colors.grey),
                  suffixIcon:
                      _searchController.text.isNotEmpty
                          ? IconButton(
                            icon: const Icon(Icons.clear, color: Colors.grey),
                            onPressed: () {
                              _searchController.clear();
                              _filterPlants('');
                            },
                          )
                          : null,
                  filled: true,
                  fillColor: const Color(0xFF0F2B3E),
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 14,
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(
                      color: Color.fromRGBO(255, 255, 255, 0.1),
                    ),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                    borderSide: const BorderSide(color: Color(0xFF4CAF50)),
                  ),
                ),
              ),
            ),

            if (_loading)
              const Expanded(
                child: Center(
                  child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
                ),
              )
            else if (_filteredPlants.isEmpty)
              Expanded(
                child: Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.eco_outlined,
                        size: 64,
                        color: Colors.grey[600],
                      ),
                      const SizedBox(height: 16),
                      Text(
                        _searchController.text.isEmpty
                            ? AppLocalizations.of(context)!.selectPlantPageNoPlants
                            : AppLocalizations.of(context)!.selectPlantPageNoMatch,
                        style: TextStyle(color: Colors.grey[400], fontSize: 16),
                      ),
                    ],
                  ),
                ),
              )
            else
              Expanded(
                child: ListView.builder(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: _filteredPlants.length,
                  itemBuilder: (context, index) {
                    final plant = _asMap(_filteredPlants[index]);
                    if (plant.isEmpty) return const SizedBox.shrink();
                    return _buildPlantTile(plant);
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildPlantTile(Map<String, dynamic> plant) {
    final name =
        plant['name']?.toString() ??
        AppLocalizations.of(context)!.createSellOrderPageNoName;
    final age = plant['age']?.toString() ?? '?';
    final status = plant['status']?.toString() ?? '';
    final gardenName = plant['garden_name']?.toString();
    final bedName = plant['bed_name']?.toString();
    final cellNumber = plant['cell_number'];
    final images = plant['images'];
    String? imageUrl;
    if (images is List && images.isNotEmpty) {
      final first = images.first?.toString() ?? '';
      imageUrl = first.isEmpty ? null : first;
    }

    String location = '';
    if (gardenName != null && gardenName.isNotEmpty) {
      location = gardenName;
      if (bedName != null && bedName.isNotEmpty) {
        location += ' • $bedName';
      }
      if (cellNumber != null) {
        location +=
            ' • ${AppLocalizations.of(context)!.createSellOrderPageCellLabel(cellNumber)}';
      }
    } else {
      location = AppLocalizations.of(context)!.createSellOrderPageNoLocation;
    }

    final bool isLocked = (plant['is_locked'] ?? false) == true;
    final bool hasInvalidService = _hasInvalidServices(plant);
    final bool isDisabled = isLocked || hasInvalidService;

    return GestureDetector(
      onTap:
          isDisabled
              ? null
              : () {
                Navigator.of(context).pop(plant);
              },
      child: Opacity(
        opacity: isDisabled ? 0.6 : 1.0,
        child: Container(
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFF0F2B3E),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: const Color.fromRGBO(255, 255, 255, 0.04),
            ),
          ),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child:
                    imageUrl != null && imageUrl.isNotEmpty
                        ? Image.network(
                          imageUrl,
                          width: 80,
                          height: 80,
                          fit: BoxFit.cover,
                          errorBuilder:
                              (_, __, ___) => Container(
                                width: 80,
                                height: 80,
                                color: Colors.grey[800],
                                child: const Icon(
                                  Icons.eco,
                                  color: Colors.grey,
                                ),
                              ),
                        )
                        : Container(
                          width: 80,
                          height: 80,
                          color: Colors.grey[800],
                          child: const Icon(
                            Icons.eco,
                            color: Colors.grey,
                            size: 40,
                          ),
                        ),
              ),
              const SizedBox(width: 12),

              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(
                              0xFF4CAF50,
                            ).withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            AppLocalizations.of(
                              context,
                            )!.createSellOrderPagePlantAge(age),
                            style: const TextStyle(
                              color: Color(0xFF4CAF50),
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                        if (status.isNotEmpty) ...[
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.blue.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              status,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Colors.blue,
                                fontSize: 12,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      location,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: Colors.grey[400], fontSize: 13),
                    ),
                    if (_getAllServices(plant).isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children:
                            _getAllServices(plant).map((s) {
                              final type = s['service_type']?.toString() ?? '';
                              final serviceStatus =
                                  s['status']?.toString() ?? '';
                              final endDateStr = s['end_date']?.toString();
                              final daysRemaining = _getDaysRemaining(
                                endDateStr,
                              );

                              Color tagColor;
                              String label;

                              if (serviceStatus == 'cancelled') {
                                tagColor = Colors.grey;
                                label = AppLocalizations.of(
                                  context,
                                )!.createSellOrderPageServiceCancelled(
                                  _getServiceLabel(type),
                                );
                              } else if (serviceStatus == 'expired') {
                                tagColor = Colors.red;
                                label = AppLocalizations.of(
                                  context,
                                )!.createSellOrderPageServiceExpired(
                                  _getServiceLabel(type),
                                );
                              } else {
                                final isWarning =
                                    daysRemaining > 0 && daysRemaining <= 30;
                                if (daysRemaining <= 0) {
                                  tagColor = Colors.red;
                                  label = AppLocalizations.of(
                                    context,
                                  )!.createSellOrderPageServiceExpired(
                                    _getServiceLabel(type),
                                  );
                                } else if (isWarning) {
                                  tagColor = Colors.orange;
                                  label = AppLocalizations.of(
                                    context,
                                  )!.createSellOrderPageServiceDaysLeft(
                                    _getServiceLabel(type),
                                    daysRemaining,
                                  );
                                } else {
                                  tagColor = const Color(0xFF4CAF50);
                                  label = AppLocalizations.of(
                                    context,
                                  )!.createSellOrderPageServiceDaysLeft(
                                    _getServiceLabel(type),
                                    daysRemaining,
                                  );
                                }
                              }

                              return Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: tagColor.withValues(alpha: 0.15),
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                child: Text(
                                  label,
                                  style: TextStyle(
                                    color: tagColor,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              );
                            }).toList(),
                      ),
                    ],
                  ],
                ),
              ),

              isDisabled
                  ? Icon(
                    hasInvalidService ? Icons.block : Icons.lock,
                    color: hasInvalidService ? Colors.red : Colors.orange,
                    size: 22,
                  )
                  : const Icon(
                    Icons.chevron_right,
                    color: Colors.grey,
                    size: 24,
                  ),
            ],
          ),
        ),
      ),
    );
  }
}
