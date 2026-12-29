import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart' as ptr;
import 'package:iwefarm/features/plants/models/plant_transfer_history.dart';
import 'package:iwefarm/features/plants/models/plant.dart';
import 'package:iwefarm/features/plants/services/plant_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PlantTransferHistoryScreen extends StatefulWidget {
  const PlantTransferHistoryScreen({super.key});

  @override
  State<PlantTransferHistoryScreen> createState() => _PlantTransferHistoryScreenState();
}

class _PlantTransferHistoryScreenState extends State<PlantTransferHistoryScreen> {
  List<PlantTransferHistory> _history = [];
  PaginationInfo? _pagination;
  bool _isLoading = false;
  int _currentPage = 1;
  final ptr.RefreshController _refreshController = ptr.RefreshController(initialRefresh: false);

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  @override
  void dispose() {
    _refreshController.dispose();
    super.dispose();
  }

  Future<void> _loadHistory({bool refresh = false}) async {
    if (_isLoading) return;

    setState(() {
      _isLoading = true;
      if (refresh) {
        _currentPage = 1;
        _history.clear();
      }
    });

    try {
      final response = await PlantService.fetchTransferHistory(page: _currentPage);
      setState(() {
        if (refresh) {
          _history = response.history;
        } else {
          _history.addAll(response.history);
        }
        _pagination = response.pagination;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppLocalizations.of(context)!.plantTransferHistoryScreenLoadError(e.toString().replaceAll('Exception: ', ''))),
          ),
        );
      }
    }
  }



  String _formatDate(DateTime date) {
    return DateFormat('dd/MM/yyyy HH:mm').format(date);
  }

  void _onRefresh() async {
    try {
      _currentPage = 1;
      final response = await PlantService.fetchTransferHistory(page: _currentPage);
      setState(() {
        _history = response.history;
        _pagination = response.pagination;
      });
      _refreshController.refreshCompleted();
    } catch (e) {
      _refreshController.refreshFailed();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppLocalizations.of(context)!.plantTransferHistoryScreenLoadError(e.toString().replaceAll('Exception: ', ''))),
          ),
        );
      }
    }
  }

  void _onLoading() async {
    if (_pagination == null || _currentPage >= _pagination!.totalPages) {
      _refreshController.loadNoData();
      return;
    }

    try {
      _currentPage++;
      final response = await PlantService.fetchTransferHistory(page: _currentPage);
      setState(() {
        _history.addAll(response.history);
        _pagination = response.pagination;
      });
      
      if (_currentPage >= _pagination!.totalPages) {
        _refreshController.loadNoData();
      } else {
        _refreshController.loadComplete();
      }
    } catch (e) {
      _currentPage--;
      _refreshController.loadFailed();
    }
  }

  Widget _buildHistoryCard(PlantTransferHistory item) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Container(
                    width: 60,
                    height: 60,
                    decoration: BoxDecoration(
                      color: Colors.grey.shade200,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: item.product.images.isNotEmpty
                        ? Image.network(
                            item.product.images.first,
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) {
                              return Container(
                                color: Colors.grey.shade200,
                                child: const Icon(Icons.eco, color: Colors.grey),
                              );
                            },
                          )
                        : const Icon(Icons.eco, color: Colors.grey),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.product.name,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'ID: ${item.product.id}',
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey.shade600,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: const Color(0xFF0984e3).withOpacity(0.1),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          item.product.type == 'garden_plant'
                              ? AppLocalizations.of(context)!.plantTransferHistoryScreenGardenPlant
                              : item.product.type,
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF0984e3),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: Colors.red.shade100,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.person_remove, size: 18, color: Colors.red),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLocalizations.of(context)!.plantDetailScreenServiceFrom(item.fromUser.fullName),
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            Text(
                              item.fromUser.email,
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey.shade600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  
                  Center(
                    child: Icon(
                      Icons.arrow_downward,
                      size: 20,
                      color: Colors.grey.shade400,
                    ),
                  ),
                  const SizedBox(height: 12),
                  
                  Row(
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: Colors.green.shade100,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.person_add, size: 18, color: Colors.green),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLocalizations.of(context)!.plantDetailScreenServiceTo(item.toUser.fullName),
                              style: const TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            Text(
                              item.toUser.email,
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.grey.shade600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            
            const SizedBox(height: 12),
            
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Icon(
                      Icons.schedule,
                      size: 16,
                      color: Colors.grey.shade600,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      _formatDate(item.transferredAt),
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade600,
                      ),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.green.shade100,
                    borderRadius: BorderRadius.circular(4),
                  ),
                  child: Text(
                    AppLocalizations.of(context)!.plantTransferHistoryScreenSuccess,
                    style: const TextStyle(
                      fontSize: 12,
                      color: Colors.green,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FA),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: Text(
          AppLocalizations.of(context)!.plantTransferHistoryScreenTitle,
          style: const TextStyle(
            color: Colors.black87,
            fontSize: 20,
            fontWeight: FontWeight.w600,
          ),
        ),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios, color: Colors.black87),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: _isLoading && _history.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : _history.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.history, size: 64, color: Colors.grey),
                      const SizedBox(height: 16),
                      Text(
                        AppLocalizations.of(context)!.plantTransferHistoryScreenEmpty,
                        style: const TextStyle(fontSize: 16, color: Colors.grey),
                      ),
                    ],
                  ),
                )
              : ptr.SmartRefresher(
                  controller: _refreshController,
                  enablePullDown: true,
                  enablePullUp: true,
                  onRefresh: _onRefresh,
                  onLoading: _onLoading,
                  header: const ptr.WaterDropHeader(),
                  footer: ptr.CustomFooter(
                    builder: (BuildContext context, ptr.LoadStatus? mode) {
                      Widget body;
                      if (mode == ptr.LoadStatus.idle) {
                        body = Text(AppLocalizations.of(context)!.plantTransferHistoryScreenPullToLoadMore);
                      } else if (mode == ptr.LoadStatus.loading) {
                        body = const CircularProgressIndicator();
                      } else if (mode == ptr.LoadStatus.failed) {
                        body = Text(AppLocalizations.of(context)!.plantTransferHistoryScreenLoadFailed);
                      } else if (mode == ptr.LoadStatus.canLoading) {
                        body = Text(AppLocalizations.of(context)!.plantTransferHistoryScreenReleaseToLoadMore);
                      } else {
                        return const SizedBox.shrink();
                      }
                      return Container(
                        height: 55.0,
                        alignment: Alignment.center,
                        child: body,
                      );
                    },
                  ),
                  child: ListView.builder(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    itemCount: _history.length,
                    itemBuilder: (context, index) {
                      return _buildHistoryCard(_history[index]);
                    },
                  ),
                ),
    );
  }
}