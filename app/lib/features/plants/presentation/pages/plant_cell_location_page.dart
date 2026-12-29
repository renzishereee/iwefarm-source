import 'package:flutter/material.dart';
import 'package:iwefarm/features/plants/services/plant_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PlantCellLocationPage extends StatefulWidget {
  final int gardenId;
  final int bedId;
  final String? gardenName;
  final String? bedName;
  final int? plantCellNumber;

  const PlantCellLocationPage({
    super.key,
    required this.gardenId,
    required this.bedId,
    this.gardenName,
    this.bedName,
    this.plantCellNumber,
  });

  @override
  State<PlantCellLocationPage> createState() => _PlantCellLocationPageState();
}

class _PlantCellLocationPageState extends State<PlantCellLocationPage> {
  List<Map<String, dynamic>> _cells = [];
  bool _isLoading = true;
  String? _error;
  int _totalCells = 0;
  int _usedCells = 0;
  int _availableCount = 0;
  int? _bedColumns;

  @override
  void initState() {
    super.initState();
    _loadCellLocations();
  }

  Future<void> _loadCellLocations() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final result = await PlantService.fetchCellsWithProducts(
        gardenId: widget.gardenId,
        bedId: widget.bedId,
      );

      if (mounted) {
        setState(() {
          _cells = List<Map<String, dynamic>>.from(result['cells'] ?? []);
          _totalCells = result['total_cells'] ?? 0;
          _bedColumns = result['column'] ?? 4;

          _usedCells =
              _cells.where((cell) => cell['has_product'] == true).length;
          _availableCount = _totalCells - _usedCells;

          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString().replaceAll('Exception: ', '');
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.bedName ?? AppLocalizations.of(context)!.plantCellLocationPageTitle),
        backgroundColor: const Color(0xFF4CAF50),
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadCellLocations,
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF4CAF50)),
        ),
      );
    }

    if (_error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.error_outline, size: 64, color: Colors.red[300]),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.plantCellLocationPageErrorTitle,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.red[700],
              ),
            ),
            const SizedBox(height: 8),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 32),
              child: Text(
                _error!,
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.red[600]),
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _loadCellLocations,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
              ),
              child: Text(AppLocalizations.of(context)!.plantCellLocationPageRetryButton),
            ),
          ],
        ),
      );
    }

    if (_cells.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.grid_off_outlined, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.plantCellLocationPageEmpty,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.grey,
              ),
            ),
          ],
        ),
      );
    }

    return Column(
      children: [
        _buildStatistics(),

        _buildLegend(),

        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.touch_app, size: 16, color: Colors.grey),
              const SizedBox(width: 6),
              Text(
                AppLocalizations.of(context)!.plantCellLocationPageTapHint,
                style: const TextStyle(fontSize: 13, color: Colors.grey),
              ),
            ],
          ),
        ),

        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: _buildCellsGrid(),
          ),
        ),
      ],
    );
  }

  Widget _buildStatistics() {
    return Container(
      padding: const EdgeInsets.all(16),
      color: Colors.blue.withOpacity(0.05),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          _buildStatItem(AppLocalizations.of(context)!.plantCellLocationPageStatTotal, _totalCells.toString(), Colors.blue),
          _buildStatItem(AppLocalizations.of(context)!.plantCellLocationPageStatUsed, _usedCells.toString(), Colors.orange),
          _buildStatItem(AppLocalizations.of(context)!.plantCellLocationPageStatAvailable, _availableCount.toString(), Colors.green),
        ],
      ),
    );
  }

  Widget _buildStatItem(String label, String value, Color color) {
    return Column(
      children: [
        Text(
          value,
          style: TextStyle(
            fontSize: 24,
            fontWeight: FontWeight.bold,
            color: color,
          ),
        ),
        const SizedBox(height: 4),
        Text(label, style: const TextStyle(fontSize: 12, color: Colors.grey)),
      ],
    );
  }

  Widget _buildLegend() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          _buildLegendItem(Colors.grey[300]!, AppLocalizations.of(context)!.plantCellLocationPageLegendEmpty, Icons.circle),
          const SizedBox(width: 16),
          _buildLegendItem(Colors.green[300]!, AppLocalizations.of(context)!.plantCellLocationPageLegendOther, Icons.eco),
          const SizedBox(width: 16),
          _buildLegendItem(
            const Color(0xFF2E7D32),
            AppLocalizations.of(context)!.plantCellLocationPageLegendMine,
            Icons.eco,
            hasGlow: true,
          ),
        ],
      ),
    );
  }

  Widget _buildLegendItem(
    Color color,
    String label,
    IconData icon, {
    bool hasGlow = false,
  }) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          decoration:
              hasGlow
                  ? BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.amber.withOpacity(0.4),
                        spreadRadius: 1,
                        blurRadius: 4,
                      ),
                    ],
                  )
                  : null,
          child: Icon(
            icon,
            color: hasGlow ? Colors.amber[400] : color,
            size: 16,
          ),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: hasGlow ? FontWeight.w600 : FontWeight.normal,
          ),
        ),
      ],
    );
  }

  Widget _buildCellsGrid() {
    if (_cells.isEmpty) return const SizedBox.shrink();

    final columns = _bedColumns ?? 4;
    final totalCells = _cells.length;
    final rows = (totalCells / columns).ceil();

    const double cellSize = 70.0;
    const double cellSpacing = 10.0;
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

  Widget _buildCellItem(Map<String, dynamic> cell) {
    final isOccupied = cell['has_product'] == true;
    final isMyPlant =
        cell['is_my_product'] == true;

    Color backgroundColor;
    IconData icon;
    Color iconColor;
    Color textColor;
    Color borderColor;
    List<BoxShadow>? boxShadow;

    if (isMyPlant) {
      backgroundColor = const Color(0xFF2E7D32);
      icon = Icons.eco;
      iconColor = Colors.amber[400]!;
      textColor = Colors.white;
      borderColor = Colors.amber[600]!;
      boxShadow = [
        BoxShadow(
          color: Colors.amber.withOpacity(0.5),
          spreadRadius: 2,
          blurRadius: 8,
          offset: const Offset(0, 3),
        ),
        BoxShadow(
          color: const Color(0xFF2E7D32).withOpacity(0.3),
          spreadRadius: 1,
          blurRadius: 4,
          offset: const Offset(0, 2),
        ),
      ];
    } else if (isOccupied) {
      backgroundColor = Colors.green[300]!;
      icon = Icons.eco;
      iconColor = Colors.white;
      textColor = Colors.white;
      borderColor = Colors.green[400]!;
      boxShadow = [
        BoxShadow(
          color: Colors.green.withOpacity(0.2),
          spreadRadius: 1,
          blurRadius: 3,
          offset: const Offset(0, 2),
        ),
      ];
    } else {
      backgroundColor = Colors.grey[300]!;
      icon = Icons.circle;
      iconColor = Colors.grey[600]!;
      textColor = Colors.grey[600]!;
      borderColor = Colors.grey[400]!;
      boxShadow = null;
    }

    return GestureDetector(
      onTap: isOccupied ? () => _showCellDetailDialog(cell) : null,
      child: Container(
        decoration: BoxDecoration(
          color: backgroundColor,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: borderColor, width: isMyPlant ? 3 : 2),
          boxShadow: boxShadow,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: iconColor, size: isMyPlant ? 28 : 24),
            const SizedBox(height: 4),
            Text(
              AppLocalizations.of(context)!.plantCellLocationPageCellNumber(cell['cell_number']),
              style: TextStyle(
                fontSize: isMyPlant ? 12 : 11,
                fontWeight: isMyPlant ? FontWeight.bold : FontWeight.w600,
                color: textColor,
              ),
            ),
            if (isOccupied) ...[
              const SizedBox(height: 2),
              Text(
                isMyPlant ? AppLocalizations.of(context)!.plantCellLocationPageCellMine : AppLocalizations.of(context)!.plantCellLocationPageCellPlanted,
                style: TextStyle(
                  fontSize: 9,
                  fontWeight: isMyPlant ? FontWeight.w600 : FontWeight.normal,
                  color: textColor.withOpacity(0.9),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  void _showCellDetailDialog(Map<String, dynamic> cell) {
    final rawProduct = cell['product'];
    final product =
        rawProduct is Map ? Map<String, dynamic>.from(rawProduct) : null;
    final rawOwner = cell['owner'];
    final owner = rawOwner is Map ? Map<String, dynamic>.from(rawOwner) : null;
    final isMyPlant = cell['is_my_product'] == true;
    final rawImages = product?['images'];
    final productImages =
        rawImages is List
            ? rawImages
                .map((image) => image?.toString() ?? '')
                .where((image) => image.isNotEmpty)
                .toList()
            : <String>[];
    final ownerAvatar = owner?['avatar']?.toString() ?? '';
    final ownerName = owner?['name']?.toString() ?? '';
    final ownerEmail = owner?['email']?.toString() ?? '';
    final ownerPhone = owner?['phone']?.toString() ?? '';

    showDialog(
      context: context,
      builder:
          (context) => AlertDialog(
            title: Row(
              children: [
                Icon(
                  Icons.eco,
                  color: isMyPlant ? const Color(0xFF2E7D32) : Colors.green,
                  size: 24,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    AppLocalizations.of(context)!.plantCellLocationPageCellNumber(cell['cell_number']),
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
                if (isMyPlant)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.amber[400],
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      AppLocalizations.of(context)!.plantCellLocationPageBadgeMine,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                  ),
              ],
            ),
            content: SizedBox(
              width: double.maxFinite,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (product != null) ...[
                      Text(
                        AppLocalizations.of(context)!.plantCellLocationPageProductInfoTitle,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF2E7D32),
                        ),
                      ),
                      const SizedBox(height: 12),
                      _buildDialogInfoRow(AppLocalizations.of(context)!.plantCellLocationPageProductName, product['name'] ?? ''),
                      _buildDialogInfoRow(AppLocalizations.of(context)!.plantCellLocationPageProductCode, product['code'] ?? ''),
                      _buildDialogInfoRow(
                        AppLocalizations.of(context)!.plantCellLocationPageProductAge,
                        AppLocalizations.of(context)!.plantCellLocationPageProductAgeValue(product['age'] ?? ''),
                      ),
                      if (product['status'] != null)
                        _buildDialogInfoRow(AppLocalizations.of(context)!.plantCellLocationPageProductStatus, product['status']),
                      if (product['birth_date'] != null)
                        _buildDialogInfoRow(
                          AppLocalizations.of(context)!.plantCellLocationPageProductBirthDate,
                          _formatDate(product['birth_date']),
                        ),
                      if (product['consignor_name'] != null &&
                          product['consignor_name'].toString().isNotEmpty)
                        _buildDialogInfoRow(
                          AppLocalizations.of(context)!.plantCellLocationPageConsignor,
                          product['consignor_name'].toString(),
                        ),
                      if (product['care_renewal_date'] != null)
                        _buildDialogInfoRow(
                          AppLocalizations.of(context)!.plantCellLocationPageCareRenewalDate,
                          _formatDate(product['care_renewal_date']),
                        ),
                      if (productImages.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        Text(
                          AppLocalizations.of(context)!.plantCellLocationPageImagesLabel,
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: Colors.black87,
                          ),
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          height: 80,
                          child: ListView.builder(
                            scrollDirection: Axis.horizontal,
                            itemCount: productImages.length,
                            itemBuilder: (context, index) {
                              final imageUrl = productImages[index];
                              return Container(
                                margin: const EdgeInsets.only(right: 8),
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: Image.network(
                                    imageUrl,
                                    width: 80,
                                    height: 80,
                                    fit: BoxFit.cover,
                                    errorBuilder:
                                        (context, error, stackTrace) =>
                                            Container(
                                              width: 80,
                                              height: 80,
                                              color: Colors.grey[200],
                                              child: const Icon(
                                                Icons.image_not_supported,
                                              ),
                                            ),
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                      ],
                      const SizedBox(height: 16),
                    ],
                    if (owner != null) ...[
                      Text(
                        AppLocalizations.of(context)!.plantCellLocationPageOwnerInfoTitle,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF2E7D32),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          CircleAvatar(
                            radius: 24,
                            backgroundColor: const Color(0xFF4CAF50),
                            backgroundImage:
                                ownerAvatar.isNotEmpty
                                    ? NetworkImage(ownerAvatar)
                                    : null,
                            child:
                                ownerAvatar.isEmpty
                                    ? Text(
                                      (ownerName.isEmpty ? 'U' : ownerName[0])
                                          .toUpperCase(),
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontWeight: FontWeight.bold,
                                        fontSize: 18,
                                      ),
                                    )
                                    : null,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  ownerName,
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                if (ownerEmail.isNotEmpty) ...[
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      const Icon(
                                        Icons.email,
                                        size: 14,
                                        color: Colors.grey,
                                      ),
                                      const SizedBox(width: 4),
                                      Expanded(
                                        child: Text(
                                          ownerEmail,
                                          style: const TextStyle(
                                            fontSize: 12,
                                            color: Colors.grey,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                                if (ownerPhone.isNotEmpty) ...[
                                  const SizedBox(height: 2),
                                  Row(
                                    children: [
                                      const Icon(
                                        Icons.phone,
                                        size: 14,
                                        color: Colors.grey,
                                      ),
                                      const SizedBox(width: 4),
                                      Text(
                                        ownerPhone,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: Colors.grey,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(context).pop(),
                child: Text(AppLocalizations.of(context)!.plantCellLocationPageCloseButton),
              ),
            ],
          ),
    );
  }

  Widget _buildDialogInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: Colors.black87,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 13, color: Colors.black87),
            ),
          ),
        ],
      ),
    );
  }

  String _formatDate(String? dateStr) {
    if (dateStr == null) return '';
    final date = DateTime.tryParse(dateStr);
    if (date == null) return dateStr;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }
}
