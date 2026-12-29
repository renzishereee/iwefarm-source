import 'package:flutter/material.dart';
import 'package:iwefarm/features/order/services/plant_location_service.dart';
import 'package:iwefarm/features/cart/presentation/pages/cart_page.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/models/garden.dart';
import 'package:iwefarm/core/core.dart';

class CellSelectionDirectPage extends StatefulWidget {
  final List<int> productIds;
  final int gardenId;
  final int bedId;
  final int productAge;
  final bool
  redirectToCartAfterAssign;

  const CellSelectionDirectPage({
    super.key,
    required this.productIds,
    required this.gardenId,
    required this.bedId,
    required this.productAge,
    this.redirectToCartAfterAssign = false,
  });

  @override
  State<CellSelectionDirectPage> createState() =>
      _CellSelectionDirectPageState();
}

class _CellSelectionDirectPageState extends State<CellSelectionDirectPage> {
  List<Cell> _cells = [];
  List<int> _selectedCellIds = [];
  bool _isLoading = true;
  bool _isAssigning = false;
  String? _error;
  int _totalCells = 0;
  int _usedCells = 0;
  int _availableCount = 0;
  int? _bedColumns;

  int get _treesNeeded => widget.productIds.length;

  @override
  void initState() {
    super.initState();
    print(
      '[CellSelectionDirect] Initialized with ${widget.productIds.length} products: ${widget.productIds}',
    );
    print('[CellSelectionDirect] Trees needed: $_treesNeeded');
    _loadCells();
  }

  Future<void> _loadCells() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final result = await PlantLocationService.getAvailableCells(
        gardenId: widget.gardenId,
        bedId: widget.bedId,
      );

      final cells =
          List<Cell>.from(result['cells'])
            ..removeWhere((cell) => cell.bedId != widget.bedId)
            ..sort((a, b) => a.number.compareTo(b.number));

      if (mounted) {
        setState(() {
          _cells = cells;
          _totalCells = cells.length;
          _usedCells = cells.where((cell) => cell.occupied).length;
          _availableCount = cells.where((cell) => !cell.occupied).length;
          if (cells.isNotEmpty) {
            _bedColumns = cells.first.bed?.column;
          }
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
      AppUtils.showErrorSnackBar(context, AppLocalizations.of(context)!.cellSelectionDirectPageSelectAtLeastOne);
      return;
    }

    if (_selectedCellIds.length != _treesNeeded) {
      AppUtils.showErrorSnackBar(
        context,
        AppLocalizations.of(context)!.cellSelectionDirectPageSelectExactCount(_treesNeeded),
      );
      return;
    }

    setState(() {
      _isAssigning = true;
    });

    try {
      final results = await PlantLocationService.assignProductsToCellsDirect(
        productIds: widget.productIds,
        cellIds: _selectedCellIds,
      );

      final successCount = results.where((r) => r.success).length;
      final failCount = results.length - successCount;

      if (mounted) {
        if (failCount == 0) {
          AppUtils.showSuccessSnackBar(
            context,
            AppLocalizations.of(context)!.cellSelectionDirectPageAssignSuccess(successCount),
          );

          _navigateBackToCart();
        } else {
          String message =
              '${AppLocalizations.of(context)!.cellSelectionDirectPagePartialResult(successCount, failCount)}\n';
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
                  title: Text(AppLocalizations.of(context)!.cellSelectionDirectPageResultDialogTitle),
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
                        _navigateBackToCart();
                      },
                      child: Text(AppLocalizations.of(context)!.cellSelectionDirectPageCloseButton),
                    ),
                  ],
                ),
          );
        }
      }
    } catch (e) {
      if (mounted) {
        AppUtils.showErrorSnackBar(
          context,
          AppLocalizations.of(context)!.cellSelectionDirectPageAssignError(e.toString().replaceAll('Exception: ', '')),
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

  void _navigateBackToCart() {
    CartPage.refreshNotifier.value++;
    if (widget.redirectToCartAfterAssign) {
      Navigator.of(context).pushNamedAndRemoveUntil(
        '/home_with_index',
        (route) => false,
        arguments: 1,
      );
      return;
    }

    if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop(true);
    } else {
      Navigator.of(context).pushNamedAndRemoveUntil(
        '/home_with_index',
        (route) => false,
        arguments: 0,
      );
    }
  }

  void _toggleCellSelection(Cell cell) {
    if (cell.occupied) return;

    setState(() {
      final cellIndex = _selectedCellIds.indexOf(cell.id);
      if (cellIndex != -1) {
        _selectedCellIds.removeAt(cellIndex);
      } else {
        if (_selectedCellIds.length < _treesNeeded) {
          _selectedCellIds.add(cell.id);
        } else {
          AppUtils.showInfoSnackBar(
            context,
            AppLocalizations.of(context)!.cellSelectionDirectPageMaxSelection(_treesNeeded),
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
        title: Text(AppLocalizations.of(context)!.cellSelectionDirectPageTitle),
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
                AppLocalizations.of(context)!.cellSelectionDirectPageSelectedCount(_selectedCellIds.length, _treesNeeded),
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
              Text(
                AppLocalizations.of(context)!.cellSelectionDirectPageAvailableCount(_availableCount),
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
                        AppLocalizations.of(context)!.cellSelectionDirectPageAssignButton(_selectedCellIds.length),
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
              AppLocalizations.of(context)!.cellSelectionDirectPageErrorTitle,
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
            ElevatedButton(onPressed: _loadCells, child: Text(AppLocalizations.of(context)!.cellSelectionDirectPageRetryButton)),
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
              AppLocalizations.of(context)!.cellSelectionDirectPageEmptyTitle,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.grey[600],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.cellSelectionDirectPageEmptyDescription,
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.grey),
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
                AppLocalizations.of(context)!.cellSelectionDirectPageBedInfoTitle,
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
                  _buildBedStatText(AppLocalizations.of(context)!.cellSelectionDirectPageStatTotal(_totalCells)),
                  _buildBedStatText(AppLocalizations.of(context)!.cellSelectionDirectPageStatUsed(_usedCells)),
                  _buildBedStatText(AppLocalizations.of(context)!.cellSelectionDirectPageStatAvailable(_availableCount)),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                AppLocalizations.of(context)!.cellSelectionDirectPageNeedToSelect(_treesNeeded, _treesNeeded, widget.productAge),
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: Colors.orange[700],
                ),
              ),
              if (_bedColumns != null && _bedColumns! > 6) ...[
                const SizedBox(height: 4),
                Wrap(
                  spacing: 4,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Icon(Icons.swipe_left, size: 12, color: Colors.grey[500]),
                    Text(
                      AppLocalizations.of(context)!.cellSelectionDirectPageSwipeHint,
                      style: TextStyle(
                        fontSize: 10,
                        color: Colors.grey[500],
                        fontStyle: FontStyle.italic,
                      ),
                    ),
                  ],
                ),
              ],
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
              _buildLegendItem(Colors.grey[300]!, AppLocalizations.of(context)!.cellSelectionDirectPageLegendEmpty, Icons.circle),
              _buildLegendItem(Colors.green, AppLocalizations.of(context)!.cellSelectionDirectPageLegendSelected, Icons.check_circle),
              _buildLegendItem(Colors.red[300]!, AppLocalizations.of(context)!.cellSelectionDirectPageLegendUsed, Icons.close),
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

    final columns = _bedColumns ?? 4;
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
    final selectedIndex = _selectedCellIds.indexOf(cell.id);
    final isSelected = selectedIndex != -1;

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
      final columns = _bedColumns ?? 4;
      final idx = (c.number - 1) < 0 ? 0 : (c.number - 1);
      final colIndex = idx % columns;
      final rowIndex = (idx ~/ columns) + 1;
      return '${_columnLetter(colIndex)}$rowIndex';
    }

    return GestureDetector(
      onTap: () => _toggleCellSelection(cell),
      child: Stack(
        children: [
          Container(
            width: double.infinity,
            height: double.infinity,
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
                      cell.occupied || isSelected
                          ? Colors.white
                          : Colors.grey[600],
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
          if (isSelected)
            Positioned(
              top: 2,
              right: 2,
              child: Container(
                padding: const EdgeInsets.all(2),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                ),
                child: Text(
                  '${selectedIndex + 1}',
                  style: const TextStyle(
                    fontSize: 8,
                    fontWeight: FontWeight.bold,
                    color: Colors.green,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
