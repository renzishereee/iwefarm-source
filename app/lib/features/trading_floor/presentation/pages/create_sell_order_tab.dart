import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/features/trading_floor/models/sell_order.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/create_sell_order_page.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/seller_sell_order_detail_page.dart';
import 'package:iwefarm/features/messages/services/socket_service.dart';

class CreateSellOrderTab extends StatefulWidget {
  const CreateSellOrderTab({super.key});

  @override
  State<CreateSellOrderTab> createState() => _CreateSellOrderTabState();
}

class _CreateSellOrderTabState extends State<CreateSellOrderTab> {
  List<SellOrder>? _sellOrders;
  int _currentPage = 1;
  int _totalPages = 1;
  bool _loading = true;
  bool _loadingMore = false;
  final ScrollController _scrollCtrl = ScrollController();

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  String? _selectedStatus;
  List<Map<String, String?>> get _statusFilters {
    final l = AppLocalizations.of(context)!;
    return [
      {'label': l.createSellOrderTabFilterAll, 'value': null},
      {'label': l.createSellOrderTabFilterActive, 'value': 'active'},
      {'label': l.createSellOrderTabFilterCompleted, 'value': 'completed'},
      {
        'label': l.createSellOrderTabFilterBankingTransfering,
        'value': 'banking_transfering',
      },
      {
        'label': l.createSellOrderTabFilterWaitingConfirmation,
        'value': 'waiting_for_confirmation',
      },
      {'label': l.createSellOrderTabFilterCancelled, 'value': 'cancelled'},
    ];
  }

  @override
  void initState() {
    super.initState();
    _loadSellOrders();
    _scrollCtrl.addListener(_onScroll);
    final socketService = SocketService();
    socketService.onSellerSellOrderUpdated = (data) {
      try {
        final payload =
            (data is Map && data['data'] != null) ? data['data'] : data;
        if (payload is Map) {
          final sellOrderId = payload['id'];
          if (sellOrderId != null && _sellOrders != null) {
            final idx = _sellOrders!.indexWhere((s) => s.id == sellOrderId);
            if (idx != -1) {
              setState(() {
                _sellOrders![idx] = SellOrder.fromJson(_asMap(payload));
              });
              return;
            }
          }
          _loadSellOrders(page: 1);
        }
      } catch (e) {
        print(
          'Error handling sellerSellOrderUpdated in CreateSellOrderTab: $e',
        );
      }
    };
  }

  @override
  void dispose() {
    _scrollCtrl.removeListener(_onScroll);
    _scrollCtrl.dispose();
    final socketService = SocketService();
    socketService.onSellerSellOrderUpdated = null;
    super.dispose();
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >=
            _scrollCtrl.position.maxScrollExtent - 120 &&
        !_loadingMore &&
        _currentPage < _totalPages) {
      _loadMore();
    }
  }

  Future<void> _loadSellOrders({int page = 1}) async {
    setState(() {
      _loading = page == 1;
      _loadingMore = page != 1;
    });

    final resp = await TradingFloorService.fetchMySellOrders(
      page: page,
      limit: 10,
      status: _selectedStatus,
    );
    if (!mounted) return;
    if (resp != null) {
      setState(() {
        if (page == 1) {
          _sellOrders = resp.data;
        } else {
          _sellOrders = [...?_sellOrders, ...resp.data];
        }
        _currentPage = resp.pagination.currentPage;
        _totalPages = resp.pagination.totalPages;
      });
    }

    setState(() {
      _loading = false;
      _loadingMore = false;
    });
  }

  void _onStatusFilterChanged(String? status) {
    if (_selectedStatus != status) {
      setState(() {
        _selectedStatus = status;
      });
      _loadSellOrders(page: 1);
    }
  }

  Future<void> _loadMore() async {
    if (_currentPage >= _totalPages) return;
    final next = _currentPage + 1;
    await _loadSellOrders(page: next);
  }

  Future<void> _refresh() async {
    await _loadSellOrders(page: 1);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(12.0),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  icon: const Icon(Icons.add_box, color: Colors.black),
                  label: Text(
                    AppLocalizations.of(context)!.createSellOrderPageTitle,
                    style: const TextStyle(color: Colors.black),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF4CAF50),
                  ),
                  onPressed:
                      () => Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => const CreateSellOrderPage(),
                        ),
                      ),
                ),
              ),
            ),
            Container(
              height: 40,
              margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _statusFilters.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, index) {
                  final filter = _statusFilters[index];
                  final isSelected = _selectedStatus == filter['value'];
                  return ChoiceChip(
                    label: Text(
                      filter['label']!,
                      style: TextStyle(
                        color: isSelected ? Colors.black : Colors.grey[300],
                        fontSize: 13,
                      ),
                    ),
                    selected: isSelected,
                    onSelected: (_) => _onStatusFilterChanged(filter['value']),
                    backgroundColor: const Color(0xFF0F2B3E),
                    selectedColor: const Color(0xFF4CAF50),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(20),
                      side: BorderSide(
                        color:
                            isSelected
                                ? const Color(0xFF4CAF50)
                                : Colors.grey[700]!,
                      ),
                    ),
                  );
                },
              ),
            ),
            Expanded(
              child:
                  _loading
                      ? const Center(
                        child: CircularProgressIndicator(
                          color: Color(0xFF4CAF50),
                        ),
                      )
                      : RefreshIndicator(
                        onRefresh: _refresh,
                        child:
                            _sellOrders == null || _sellOrders!.isEmpty
                                ? ListView(
                                  physics:
                                      const AlwaysScrollableScrollPhysics(),
                                  children: [
                                    SizedBox(height: 80),
                                    Center(
                                      child: Text(
                                        AppLocalizations.of(
                                          context,
                                        )!.createSellOrderTabNoSellOrders,
                                        style: TextStyle(
                                          color: Colors.grey[300],
                                        ),
                                      ),
                                    ),
                                  ],
                                )
                                : ListView.separated(
                                  controller: _scrollCtrl,
                                  padding: const EdgeInsets.all(12),
                                  itemCount:
                                      _sellOrders!.length +
                                      (_loadingMore ? 1 : 0),
                                  separatorBuilder:
                                      (_, __) => const SizedBox(height: 8),
                                  itemBuilder: (context, index) {
                                    if (index >= _sellOrders!.length)
                                      return const Center(
                                        child: Padding(
                                          padding: EdgeInsets.all(8.0),
                                          child: CircularProgressIndicator(
                                            color: Color(0xFF4CAF50),
                                          ),
                                        ),
                                      );
                                    final s = _sellOrders![index];
                                    return _buildSellOrderTile(s);
                                  },
                                ),
                      ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSellOrderTile(SellOrder s) {
    final product = s.product;
    return ListTile(
      tileColor: const Color(0xFF0F2B3E),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      leading:
          product.images.isNotEmpty
              ? Image.network(
                product.primaryImage,
                width: 56,
                height: 56,
                fit: BoxFit.cover,
              )
              : const SizedBox(width: 56, height: 56),
      title: Text(
        product.displayName,
        style: const TextStyle(color: Colors.white),
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
      ),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '${s.formattedPrice}',
            style: TextStyle(color: Colors.grey[300], fontSize: 12),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 4),
          Text(
            _locationText(s.product),
            style: TextStyle(color: Colors.grey[400], fontSize: 11),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
          if (product.productServices.isNotEmpty) ...[
            const SizedBox(height: 4),
            _buildServiceTags(product.productServices),
          ],
        ],
      ),
      trailing: SizedBox(
        width: 120,
        child: Row(
          mainAxisSize: MainAxisSize.max,
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              child: Text(
                _convertStatus(s.status),
                style: TextStyle(color: _statusColor(s.status), fontSize: 12),
                textAlign: TextAlign.right,
                softWrap: true,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            const SizedBox(width: 8),
            const Icon(Icons.chevron_right, color: Colors.grey),
          ],
        ),
      ),
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(
            builder: (_) => SellerSellOrderDetailPage(orderId: s.id),
          ),
        );
      },
    );
  }

  Widget _buildServiceTags(List<ProductService> services) {
    return Wrap(
      spacing: 4,
      runSpacing: 2,
      children:
          services.map((s) {
            Color tagColor;
            String label;

            final l10n = AppLocalizations.of(context)!;
            if (s.isCancelled) {
              tagColor = Colors.grey;
              label = l10n.createSellOrderPageServiceCancelled(s.displayName);
            } else if (s.isExpired) {
              tagColor = Colors.red;
              label = l10n.createSellOrderPageServiceExpired(s.displayName);
            } else if (s.isWarning) {
              tagColor = Colors.orange;
              label = l10n.createSellOrderTabServiceDaysLeft(
                s.displayName,
                s.daysRemaining,
              );
            } else {
              tagColor = const Color(0xFF4CAF50);
              label = l10n.createSellOrderTabServiceDaysLeft(
                s.displayName,
                s.daysRemaining,
              );
            }

            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
              decoration: BoxDecoration(
                color: tagColor.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(3),
              ),
              child: Text(
                label,
                style: TextStyle(
                  color: tagColor,
                  fontSize: 9,
                  fontWeight: FontWeight.w500,
                ),
              ),
            );
          }).toList(),
    );
  }

  String _locationText(OrderProduct product) {
    final cell = product.cell;
    final bed = cell?.bed;
    final garden = bed?.garden;
    final parts = <String>[];
    if (garden != null && garden.name.isNotEmpty) parts.add(garden.name);
    if (bed != null && bed.name.isNotEmpty) parts.add(bed.name);
    if (cell != null) {
      parts.add(
        AppLocalizations.of(
          context,
        )!.sellerSellOrderDetailPageCellNumber(cell.number),
      );
    }
    return parts.isEmpty
        ? AppLocalizations.of(context)!.sellerSellOrderDetailPageLocationUnknown
        : parts.join(' • ');
  }

  String _convertStatus(String status) {
    final l10n = AppLocalizations.of(context)!;
    switch (status) {
      case 'active':
        return l10n.sellerSellOrderDetailPageStatusActive;
      case 'completed':
        return l10n.sellerSellOrderDetailPageStatusCompleted;
      case 'banking_transfering':
        return l10n.sellerSellOrderDetailPageStatusBankingTransfering;
      case 'waiting_for_confirmation':
        return l10n.createSellOrderTabStatusWaitingForConfirmation;
      case 'cancelled':
        return l10n.sellerSellOrderDetailPageStatusCancelled;
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'active':
        return Colors.green;
      case 'completed':
        return Colors.grey;
      case 'banking_transfering':
        return Colors.orange;
      case 'waiting_for_confirmation':
        return Colors.blue;
      case 'cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}
