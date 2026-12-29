import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/models/garden.dart';
import 'package:iwefarm/models/order.dart';
import 'package:iwefarm/features/order/services/plant_location_service.dart';
import 'package:iwefarm/features/cart/presentation/pages/cart_page.dart';

class CellSelectionPage extends StatefulWidget {
  final Order order;
  final Garden garden;
  final Bed bed;
  final int productAge;
  final bool fromPlantsScreen;

  const CellSelectionPage({
    super.key,
    required this.order,
    required this.garden,
    required this.bed,
    required this.productAge,
    this.fromPlantsScreen = false,
  });

  @override
  State<CellSelectionPage> createState() => _CellSelectionPageState();
}

class _CellSelectionPageState extends State<CellSelectionPage> {
  List<Cell> _cells = [];
  Set<int> _selectedCellIds = {};
  bool _isLoading = true;
  bool _isAssigning = false;
  String? _error;
  int _totalCells = 0;
  int _usedCells = 0;
  int _availableCount = 0;

  int get _treesNeeded {
    int count = 0;
    final items = widget.order.orderItems ?? widget.order.items ?? [];
    for (final item in items) {
      if (item.productId != null && item.processedGinsengProductId == null) {
        count += item.quantity;
      }
    }
    return count;
  }

  @override
  void initState() {
    super.initState();
    _loadCells();
  }

  Future<void> _loadCells() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final result = await PlantLocationService.getAvailableCells(
        gardenId: widget.garden.id,
        bedId: widget.bed.id,
      );

      final cells =
          List<Cell>.from(result['cells'])
            ..removeWhere((cell) => cell.bedId != widget.bed.id)
            ..sort((a, b) => a.number.compareTo(b.number));

      if (mounted) {
        setState(() {
          _cells = cells;
          _totalCells = cells.length;
          _usedCells = cells.where((cell) => cell.occupied).length;
          _availableCount = cells.where((cell) => !cell.occupied).length;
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

  Future<void> _assignCells() async {
    if (_selectedCellIds.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.cellSelectionPageSelectAtLeastOne),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    if (_selectedCellIds.length != _treesNeeded) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.cellSelectionPageSelectExact(_treesNeeded),
          ),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    int? productId;
    final items = widget.order.orderItems ?? widget.order.items ?? [];
    for (final item in items) {
      if (item.productId != null && item.processedGinsengProductId == null) {
        productId = item.productId;
        break;
      }
    }

    if (productId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.cellSelectionPageNoTreeProduct),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    setState(() {
      _isAssigning = true;
    });

    try {
      final results = await PlantLocationService.assignProductsToCells(
        productId: productId,
        gardenId: widget.garden.id,
        bedId: widget.bed.id,
        cellIds: _selectedCellIds.toList(),
      );

      final successCount = results.where((r) => r.success).length;
      final failCount = results.length - successCount;

      if (mounted) {
        if (failCount == 0) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                AppLocalizations.of(context)!.cellSelectionPageAssignSuccess(successCount),
              ),
              backgroundColor: Colors.green,
            ),
          );

          _navigateBackToCartWithRefresh();
        } else {
          String message =
              '${AppLocalizations.of(context)!.cellSelectionPagePartialResult(successCount, failCount)}\n';
          for (final result in results) {
            if (!result.success) {
              message +=
                  '• ${_formatCellForMessage(result.cellId)}: ${result.message}\n';
            }
          }

          showDialog(
            context: context,
            builder:
                (context) => AlertDialog(
                  insetPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 24,
                  ),
                  title: Text(AppLocalizations.of(context)!.cellSelectionPageResultTitle),
                  content: ConstrainedBox(
                    constraints: BoxConstraints(
                      maxHeight: MediaQuery.sizeOf(context).height * 0.6,
                    ),
                    child: SingleChildScrollView(child: Text(message.trim())),
                  ),
                  actions: [
                    TextButton(
                      onPressed: () {
                        Navigator.of(context).pop();
                        _navigateBackToCartWithRefresh();
                      },
                      child: Text(AppLocalizations.of(context)!.cellSelectionPageClose),
                    ),
                  ],
                ),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppLocalizations.of(context)!.cellSelectionPageAssignError(e.toString())),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isAssigning = false;
        });
      }
    }
  }

  void _navigateBackToCartWithRefresh() {
    if (widget.fromPlantsScreen) {
      Navigator.of(context).pop(true);
    } else {
      CartPage.refreshNotifier.value++;

      Navigator.of(context).pushNamedAndRemoveUntil(
        '/home_with_index',
        (route) => false,
        arguments: 1,
      );
    }
  }

  void _toggleCellSelection(Cell cell) {
    if (cell.occupied) return;

    setState(() {
      if (_selectedCellIds.contains(cell.id)) {
        _selectedCellIds.remove(cell.id);
      } else {
        if (_selectedCellIds.length < _treesNeeded) {
          _selectedCellIds.add(cell.id);
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(AppLocalizations.of(context)!.cellSelectionPageMaxSelectable(_treesNeeded)),
              backgroundColor: Colors.orange,
            ),
          );
        }
      }
    });
  }

  String _formatCellForMessage(int? cellId) {
    if (cellId == null) {
      return AppLocalizations.of(context)!.cellSelectionPageSelectedCell;
    }
    Cell? matchedCell;
    for (final cell in _cells) {
      if (cell.id == cellId) {
        matchedCell = cell;
        break;
      }
    }
    if (matchedCell == null) {
      return AppLocalizations.of(context)!.cellSelectionPageCellLabel(cellId);
    }
    return AppLocalizations.of(context)!
        .cellSelectionPageCellLabel(matchedCell.number);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.cellSelectionPageTitle(widget.bed.name)),
        backgroundColor: Colors.green,
        foregroundColor: Colors.white,
      ),
      body: _buildBody(),
      bottomNavigationBar: _buildBottomBar(),
    );
  }

  Widget _buildBottomBar() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.2),
            blurRadius: 4,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                AppLocalizations.of(context)!.cellSelectionPageSelectedCount(_selectedCellIds.length, _treesNeeded),
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                AppLocalizations.of(context)!.cellSelectionPageAvailableCount(_availableCount),
                style: TextStyle(fontSize: 14, color: Colors.grey[600]),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed:
                  _isAssigning || _selectedCellIds.length != _treesNeeded
                      ? null
                      : _assignCells,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              child:
                  _isAssigning
                      ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Colors.white,
                          ),
                        ),
                      )
                      : Text(
                        AppLocalizations.of(context)!.cellSelectionPageAssignButton(_selectedCellIds.length),
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
            ),
          ),
        ],
      ),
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
              AppLocalizations.of(context)!.cellSelectionPageErrorOccurred,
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
            ElevatedButton(onPressed: _loadCells, child: Text(AppLocalizations.of(context)!.cellSelectionPageRetry)),
          ],
        ),
      );
    }

    if (_cells.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.grid_off_outlined, size: 64, color: Colors.grey[400]),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.cellSelectionPageNoCells,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.grey[600],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.cellSelectionPageNoCellsDescription,
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
          ],
        ),
      );
    }

    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          color: Colors.blue.withOpacity(0.1),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                AppLocalizations.of(context)!.cellSelectionPageBedInfo,
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: Colors.blue[800],
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 12,
                runSpacing: 6,
                children: [
                  _buildBedStatText(AppLocalizations.of(context)!.cellSelectionPageTotalCells(_totalCells)),
                  _buildBedStatText(AppLocalizations.of(context)!.cellSelectionPageUsedCells(_usedCells)),
                  _buildBedStatText(AppLocalizations.of(context)!.cellSelectionPageAvailableCells(_availableCount)),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                AppLocalizations.of(context)!.cellSelectionPageNeedToSelect(_treesNeeded, _treesNeeded),
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: Colors.orange[700],
                ),
              ),
              const SizedBox(height: 4),
              Wrap(
                spacing: 8,
                runSpacing: 4,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    AppLocalizations.of(context)!.cellSelectionPageBedColumns(widget.bed.column ?? 4),
                    style: TextStyle(fontSize: 12, color: Colors.grey[600]),
                  ),
                  if ((widget.bed.column ?? 4) > 6) ...[
                    Icon(Icons.swipe_left, size: 12, color: Colors.grey[500]),
                    Text(
                      AppLocalizations.of(context)!.cellSelectionPageSwipeToView,
                      style: TextStyle(
                        fontSize: 10,
                        color: Colors.grey[500],
                        fontStyle: FontStyle.italic,
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),

        Container(
          padding: const EdgeInsets.all(16),
          child: Wrap(
            alignment: WrapAlignment.spaceEvenly,
            spacing: 12,
            runSpacing: 8,
            children: [
              _buildLegendItem(Colors.grey[300]!, AppLocalizations.of(context)!.cellSelectionPageLegendEmpty, Icons.circle),
              _buildLegendItem(Colors.green, AppLocalizations.of(context)!.cellSelectionPageLegendSelected, Icons.check_circle),
              _buildLegendItem(Colors.red[300]!, AppLocalizations.of(context)!.cellSelectionPageLegendUsed, Icons.close),
            ],
          ),
        ),

        Expanded(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _buildFlexibleCellsGrid(),
          ),
        ),
      ],
    );
  }

  Widget _buildBedStatText(String text) {
    return Text(
      text,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: const TextStyle(fontSize: 14),
    );
  }

  Widget _buildFlexibleCellsGrid() {
    if (_cells.isEmpty) return const SizedBox.shrink();

    final columns =
        widget.bed.column ?? 4;
    final totalCells = _cells.length;
    final rows = (totalCells / columns).ceil();

    const double cellSize = 60.0;
    const double cellSpacing = 8.0;
    final double totalWidth =
        (columns * cellSize) + ((columns - 1) * cellSpacing);

    return SingleChildScrollView(
      scrollDirection: Axis.vertical,
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: SizedBox(
          width: totalWidth,
          child: Column(
            children: List.generate(rows, (rowIndex) {
              final startIndex = rowIndex * columns;
              final endIndex = (startIndex + columns).clamp(0, totalCells);
              final cellsInRow = _cells.sublist(startIndex, endIndex);

              return Padding(
                padding: const EdgeInsets.only(bottom: cellSpacing),
                child: Row(
                  children: [
                    ...cellsInRow.asMap().entries.map((entry) {
                      final index = entry.key;
                      final cell = entry.value;
                      return Container(
                        width: cellSize,
                        height: cellSize,
                        margin: EdgeInsets.only(
                          right:
                              index < cellsInRow.length - 1 ? cellSpacing : 0,
                        ),
                        child: _buildCellItem(cell),
                      );
                    }),
                    ...List.generate(
                      columns - cellsInRow.length,
                      (index) => Container(
                        width: cellSize,
                        height: cellSize,
                        margin: EdgeInsets.only(
                          left:
                              cellsInRow.isNotEmpty || index > 0
                                  ? cellSpacing
                                  : 0,
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
          ),
        ),
      ),
    );
  }

  Widget _buildLegendItem(Color color, String label, IconData icon) {
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 110),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 16),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCellItem(Cell cell) {
    final columns = widget.bed.column ?? 4;
    String _columnLetter(int index) {
      var i = index;
      var s = '';
      while (i >= 0) {
        s = String.fromCharCode('A'.codeUnitAt(0) + (i % 26)) + s;
        i = (i ~/ 26) - 1;
      }
      return s;
    }

    String _getCellLabel(Cell c) {
      final idx = (c.number - 1) < 0 ? 0 : (c.number - 1);
      final colIndex = idx % columns;
      final rowIndex = (idx ~/ columns) + 1;
      return '${_columnLetter(colIndex)}$rowIndex';
    }

    final isSelected = _selectedCellIds.contains(cell.id);

    Color backgroundColor;
    IconData icon;

    if (cell.occupied) {
      backgroundColor = Colors.red[300]!;
      icon = Icons.close;
    } else if (isSelected) {
      backgroundColor = Colors.green;
      icon = Icons.check_circle;
    } else {
      backgroundColor = Colors.grey[300]!;
      icon = Icons.circle;
    }

    return GestureDetector(
      onTap: () => _toggleCellSelection(cell),
      child: Container(
        decoration: BoxDecoration(
          color: backgroundColor,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(
            color: isSelected ? Colors.green[700]! : Colors.grey[400]!,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              color:
                  cell.occupied || isSelected ? Colors.white : Colors.grey[600],
              size: 16,
            ),
            const SizedBox(height: 2),
            Text(
              '${cell.number}',
              style: TextStyle(
                fontSize: 9,
                fontWeight: FontWeight.w500,
                color:
                    cell.occupied || isSelected
                        ? Colors.white
                        : Colors.grey[600],
              ),
            ),
            const SizedBox(height: 4),
            Text(
              _getCellLabel(cell),
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.bold,
                color:
                    cell.occupied || isSelected
                        ? Colors.white
                        : Colors.grey[700],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
