import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/models/garden.dart';
import 'package:iwefarm/models/order.dart';
import 'package:iwefarm/features/order/services/plant_location_service.dart';
import 'package:iwefarm/features/order/presentation/pages/bed_selection_page.dart';

class GardenSelectionPage extends StatefulWidget {
  final Order order;
  final int productAge;
  final String? productStatus;
  final String? productBirthDate;
  final bool fromPlantsScreen;

  const GardenSelectionPage({
    super.key,
    required this.order,
    required this.productAge,
    this.productStatus,
    this.productBirthDate,
    this.fromPlantsScreen = false,
  });

  @override
  State<GardenSelectionPage> createState() => _GardenSelectionPageState();
}

class _GardenSelectionPageState extends State<GardenSelectionPage> {
  List<Garden> _gardens = [];
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadGardens();
  }

  Future<void> _loadGardens() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final gardens = await PlantLocationService.getGardensForAge(
        widget.productAge,
        status:
            widget.productStatus ??
            'available',
        birthDate:
            widget.productBirthDate ??
            DateTime.now().toIso8601String().split(
              'T',
            )[0],
      );

      if (mounted) {
        setState(() {
          _gardens = gardens;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  void _selectGarden(Garden garden) async {
    final result = await Navigator.of(context).push(
      MaterialPageRoute(
        builder:
            (context) => BedSelectionPage(
              order: widget.order,
              garden: garden,
              productAge: widget.productAge,
              productStatus: widget.productStatus,
              productBirthDate: widget.productBirthDate,
              fromPlantsScreen: widget.fromPlantsScreen,
            ),
      ),
    );

    if (widget.fromPlantsScreen && result == true && mounted) {
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.gardenSelectionPageTitle),
        backgroundColor: Colors.green,
        foregroundColor: Colors.white,
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.error_outline, size: 64, color: Colors.red[300]),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.gardenSelectionPageErrorTitle,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.red[700],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              _error!,
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.red[600]),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _loadGardens,
              child: Text(
                AppLocalizations.of(context)!.gardenSelectionPageRetryButton,
              ),
            ),
          ],
        ),
      );
    }

    if (_gardens.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.yard_outlined, size: 64, color: Colors.grey[400]),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.gardenSelectionPageEmptyTitle,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.grey[600],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(
                context,
              )!.gardenSelectionPageEmptyMessage(widget.productAge),
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey[600]),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _gardens.length,
      itemBuilder: (context, index) {
        final garden = _gardens[index];
        return _buildGardenCard(garden);
      },
    );
  }

  Widget _buildGardenCard(Garden garden) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 2,
      child: InkWell(
        onTap: () => _selectGarden(garden),
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.green.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Icon(Icons.yard, color: Colors.green[700], size: 24),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          garden.name,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        if (garden.description != null &&
                            garden.description!.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              garden.description!,
                              style: TextStyle(
                                fontSize: 14,
                                color: Colors.grey[600],
                              ),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                      ],
                    ),
                  ),
                  Icon(
                    Icons.arrow_forward_ios,
                    size: 16,
                    color: Colors.grey[400],
                  ),
                ],
              ),
              if (garden.beds != null && garden.beds!.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 12),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.blue.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Text(
                      AppLocalizations.of(
                        context,
                      )!.gardenSelectionPageMatchingBeds(garden.beds!.length),
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.blue[700],
                        fontWeight: FontWeight.w500,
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
}
