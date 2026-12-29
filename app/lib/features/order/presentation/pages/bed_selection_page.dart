import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/models/garden.dart';
import 'package:iwefarm/models/order.dart';
import 'package:iwefarm/features/order/services/plant_location_service.dart';
import 'package:iwefarm/features/order/presentation/pages/cell_selection_page.dart';

class BedSelectionPage extends StatefulWidget {
  final Order order;
  final Garden garden;
  final int productAge;
  final String? productStatus;
  final String? productBirthDate;
  final bool fromPlantsScreen;

  const BedSelectionPage({
    super.key,
    required this.order,
    required this.garden,
    required this.productAge,
    this.productStatus,
    this.productBirthDate,
    this.fromPlantsScreen = false,
  });

  @override
  State<BedSelectionPage> createState() => _BedSelectionPageState();
}

class _BedSelectionPageState extends State<BedSelectionPage> {
  List<Bed> _beds = [];
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadBeds();
  }

  Future<void> _loadBeds() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final beds = await PlantLocationService.getBedsForAge(
        gardenId: widget.garden.id,
        age: widget.productAge,
        status: widget.productStatus ?? 'available',
        birthDate: widget.productBirthDate ?? DateTime.now().toIso8601String().split('T')[0],
      );
      
      if (mounted) {
        setState(() {
          _beds = beds;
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

  void _selectBed(Bed bed) async {
    final result = await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => CellSelectionPage(
          order: widget.order,
          garden: widget.garden,
          bed: bed,
          productAge: widget.productAge,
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
        title: Text(AppLocalizations.of(context)!.bedSelectionPageTitle(widget.garden.name)),
        backgroundColor: Colors.green,
        foregroundColor: Colors.white,
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    if (_error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.error_outline,
              size: 64,
              color: Colors.red[300],
            ),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.bedSelectionPageErrorTitle,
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
              style: TextStyle(
                color: Colors.red[600],
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _loadBeds,
              child: Text(AppLocalizations.of(context)!.bedSelectionPageRetryButton),
            ),
          ],
        ),
      );
    }

    if (_beds.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.grid_view_outlined,
              size: 64,
              color: Colors.grey[400],
            ),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.bedSelectionPageEmptyTitle,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.grey[600],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.bedSelectionPageEmptyMessage(widget.productAge),
              textAlign: TextAlign.center,
              style: TextStyle(
                color: Colors.grey[600],
              ),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _beds.length,
      itemBuilder: (context, index) {
        final bed = _beds[index];
        return _buildBedCard(bed);
      },
    );
  }

  Widget _buildBedCard(Bed bed) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 2,
      child: InkWell(
        onTap: () => _selectBed(bed),
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  if (bed.coverImage != null)
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(
                        bed.coverImage!,
                        width: 56,
                        height: 56,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Container(
                          width: 56,
                          height: 56,
                          color: Colors.orange.withValues(alpha: 0.1),
                          child: Icon(Icons.grid_view, color: Colors.orange[700], size: 24),
                        ),
                      ),
                    )
                  else
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: Colors.orange.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(
                        Icons.grid_view,
                        color: Colors.orange[700],
                        size: 24,
                      ),
                    ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          bed.name,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                              decoration: BoxDecoration(
                                color: Colors.green.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                AppLocalizations.of(context)!.bedSelectionPageAgeLabel(bed.age ?? 0),
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.green[700],
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                            if (bed.cellCount != null)
                              Padding(
                                padding: const EdgeInsets.only(left: 8),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.blue.withOpacity(0.1),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    AppLocalizations.of(context)!.bedSelectionPageCellCount(bed.cellCount!),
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
            ],
          ),
        ),
      ),
    );
  }
}