import 'package:flutter/material.dart';
import 'dart:async';

import 'package:iwefarm/features/trading_floor/models/sell_order.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/core/core.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'package:iwefarm/features/trading_floor/presentation/pages/sell_order_detail_page.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class TradingFloorPage extends StatefulWidget {
  const TradingFloorPage({super.key});

  @override
  State<TradingFloorPage> createState() => _TradingFloorPageState();
}

class _TradingFloorPageState extends State<TradingFloorPage> {
  List<SellOrder> _sellOrders = [];
  bool _isLoading = false;
  bool _isLoadingMore = false;
  int _currentPage = 1;
  int? _filterAge;
  String? _filterPayment;
  String _sort = 'price_asc';
  bool _groupByPrice = true;
  static const List<int> _ageOptions = [1, 2, 3, 4, 5, 6];
  static const List<String> _sortOptions = ['price_asc', 'price_desc', 'newest', 'discount'];
  int _totalPages = 1;
  final ScrollController _scrollController = ScrollController();
  IO.Socket? _socket;
  bool _socketConnected = false;

  int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? fallback;
  }

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  List<SellOrder> _parseSellOrderList(dynamic value) {
    if (value is! List) return [];
    return value
        .whereType<Map>()
        .map((item) => SellOrder.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  @override
  void initState() {
    super.initState();
    _connectSocket();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    try {
      _socket?.disconnect();
      _socket?.dispose();
    } catch (_) {}
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _connectSocket() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('access_token') ?? '';

      if (token.isEmpty) {
        if (mounted) setState(() => _isLoading = true);
        _loadSellOrders(showGlobalLoading: true);
        return;
      }
      if (mounted) setState(() => _isLoading = true);
      _socket = IO.io('${ApiEndpoints.socketUrl}/trading', <String, dynamic>{
        'transports': ['websocket'],
        'autoConnect': false,
        'extraHeaders': {'Authorization': 'Bearer $token'},
      });

      _socket?.on('connect', (_) {
        log('Socket connected to /trading', 'debug');
        print('[socket] connected to /trading');
        setState(() => _socketConnected = true);
        _emitGetSellOrders(1);
      });

      _socket?.on('connect_error', (err) {
        log('Socket connect_error: $err', 'error');
        print('[socket] connect_error: $err');
      });

      _socket?.on('error', (err) {
        log('Socket error: $err', 'error');
        print('[socket] error: $err');
      });

      _socket?.on('disconnect', (_) {
        setState(() => _socketConnected = false);
      });

      _socket?.on('newSellOrder', (data) {
        log('Received newSellOrder via socket: $data', 'debug');
        print('[socket] newSellOrder payload: $data');
        try {
          if (data is Map && data.containsKey('data')) {
            final payloadData = data['data'];

            final eventName = data['event']?.toString();
            if (eventName == 'sell_order_created' ||
                (payloadData is Map && data['event'] == null)) {
              try {
                final orderMap = _asMap(payloadData);
                if (orderMap.isEmpty) return;
                final newOrder = SellOrder.fromJson(orderMap);

                final exists = _sellOrders.any((o) => o.id == newOrder.id);
                if (!exists) {
                  int insertIndex = _sellOrders.indexWhere((o) {
                    if (newOrder.price < o.price) return true;
                    if (newOrder.price == o.price && newOrder.id > o.id)
                      return true;
                    return false;
                  });
                  if (insertIndex == -1) {
                    setState(() => _sellOrders.add(newOrder));
                  } else {
                    setState(() => _sellOrders.insert(insertIndex, newOrder));
                  }
                }
                return;
              } catch (e) {
              }
            }

            if (payloadData is List) {
              final list = _parseSellOrderList(payloadData);
              if (data.containsKey('pagination')) {
                try {
                  final pagination = _asMap(data['pagination']);
                  setState(() {
                    _sellOrders = list;
                    _currentPage = _asInt(
                      pagination['currentPage'],
                      fallback: 1,
                    );
                    _totalPages = _asInt(pagination['totalPages'], fallback: 1);
                    _isLoading = false;
                    _isLoadingMore = false;
                  });
                  return;
                } catch (_) {
                }
              }
              setState(() {
                _sellOrders = list;
                _isLoading = false;
                _isLoadingMore = false;
              });
              return;
            }
          }

          if (data is List) {
            final list = _parseSellOrderList(data);
            setState(() {
              _sellOrders = list;
              _isLoading = false;
              _isLoadingMore = false;
            });
            return;
          }

          if (data is Map && data.containsKey('sellOrder')) {
            final orderMap = _asMap(data['sellOrder']);
            if (orderMap.isEmpty) return;
            final order = SellOrder.fromJson(orderMap);
            final exists = _sellOrders.any((o) => o.id == order.id);
            if (!exists) {
              setState(() => _sellOrders.insert(0, order));
            }
            return;
          }
        } catch (e) {
        }
      });

      _socket?.on('sellOrderRemoved', (data) {
        try {
          log('Received sellOrderRemoved: $data', 'debug');
          print('[socket] sellOrderRemoved payload: $data');

          final payload =
              (data is Map && data.containsKey('id'))
                  ? data
                  : (data is Map && data.containsKey('data')
                      ? data['data']
                      : data);
          int? removedId;
          if (payload is Map && payload['id'] != null) {
            final rawId = payload['id'];
            removedId =
                rawId is num ? rawId.toInt() : int.tryParse(rawId.toString());
          }

          if (removedId != null) {
            if (mounted) {
              setState(() {
                _sellOrders.removeWhere((o) => o.id == removedId);
              });
            }

            if (_sellOrders.length < 10 && _currentPage < _totalPages) {
              _emitGetSellOrders(_currentPage + 1);
            }
          }
        } catch (e) {
        }
      });

      _socket?.on('sellOrderUpdated', (data) {
        try {
          log('Received sellOrderUpdated: $data', 'debug');
          print('[socket] sellOrderUpdated payload: $data');

          final payload =
              (data is Map && data.containsKey('data')) ? data['data'] : data;

          if (payload is Map && payload['id'] != null) {
            final updatedMap = Map<String, dynamic>.from(payload);
            final updated = SellOrder.fromJson(updatedMap);

            if (mounted) {
              setState(() {
                final idx = _sellOrders.indexWhere((o) => o.id == updated.id);
                if (updated.remainingQuantity <= 0 || !updated.isActive) {
                  if (idx != -1) _sellOrders.removeAt(idx);
                } else {
                  if (idx != -1) {
                    _sellOrders[idx] = updated;
                  } else {
                    int insertIndex = _sellOrders.indexWhere((o) {
                      if (updated.price < o.price) return true;
                      if (updated.price == o.price && updated.id > o.id)
                        return true;
                      return false;
                    });
                    if (insertIndex == -1) {
                      _sellOrders.add(updated);
                    } else {
                      _sellOrders.insert(insertIndex, updated);
                    }
                  }
                }
              });
            }
          }
        } catch (e) {
        }
      });

      _socket?.connect();

      Timer(const Duration(seconds: 3), () {
        if (!_socketConnected) {
          log(
            'Socket did not connect within timeout, falling back to REST',
            'warning',
          );
          _loadSellOrders(showGlobalLoading: true);
        }
      });
    } catch (e) {
      _loadSellOrders(showGlobalLoading: true);
    }
  }

  void _emitGetSellOrders(int page) {
    if (_socketConnected && _socket != null) {
      _socket?.emit('buyerGetSellOrder', {'page': page});
    } else {
      _loadSellOrders(showGlobalLoading: true);
    }
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent * 0.8) {
      if (!_isLoadingMore && _currentPage < _totalPages) {
        _loadMoreOrders();
      }
    }
  }

  Future<void> _loadSellOrders({bool showGlobalLoading = true}) async {
    if (showGlobalLoading) {
      setState(() {
        _isLoading = true;
      });
    }
    final usingFilters = _filterAge != null ||
        _filterPayment != null ||
        _sort != 'price_asc' ||
        _groupByPrice;
    if (_socketConnected && !usingFilters) {
      _emitGetSellOrders(1);
      return;
    }

    final response = await TradingFloorService.refreshSellOrders(
      age: _filterAge,
      paymentMethod: _filterPayment,
      sort: _sort,
      groupByPrice: _groupByPrice,
    );

    if (mounted) {
      setState(() {
        if (showGlobalLoading) {
          _isLoading = false;
        }
        if (response != null) {
          _sellOrders = response.data;
          _currentPage = response.pagination.currentPage;
          _totalPages = response.pagination.totalPages;
        }
      });
    }
  }

  Future<void> _loadMoreOrders() async {
    if (_isLoadingMore) return;

    setState(() {
      _isLoadingMore = true;
    });

    final usingFiltersMore = _filterAge != null ||
        _filterPayment != null ||
        _sort != 'price_asc' ||
        _groupByPrice;
    if (_socketConnected && !usingFiltersMore) {
      _emitGetSellOrders(_currentPage + 1);
      return;
    }

    final response = await TradingFloorService.loadMoreSellOrders(
      currentPage: _currentPage,
      age: _filterAge,
      paymentMethod: _filterPayment,
      sort: _sort,
      groupByPrice: _groupByPrice,
    );

    if (mounted) {
      setState(() {
        _isLoadingMore = false;
        if (response != null) {
          _sellOrders.addAll(response.data);
          _currentPage = response.pagination.currentPage;
          _totalPages = response.pagination.totalPages;
        }
      });
    }
  }

  Widget _buildFilterBar() {
    final l = AppLocalizations.of(context)!;
    InputDecoration deco(String label) => InputDecoration(
          labelText: label,
          labelStyle: TextStyle(color: Colors.grey[400], fontSize: 12),
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          filled: true,
          fillColor: const Color(0xFF12202A),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: BorderSide.none,
          ),
        );
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 12, 12, 4),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<int?>(
                  value: _filterAge,
                  isExpanded: true,
                  dropdownColor: const Color(0xFF0F2B3E),
                  style: const TextStyle(color: Colors.white, fontSize: 13),
                  decoration: deco(l.tradingFloorFilterAge),
                  items: [
                    DropdownMenuItem<int?>(value: null, child: Text(l.tradingFloorFilterAll)),
                    ..._ageOptions.map((a) => DropdownMenuItem<int?>(
                          value: a,
                          child: Text('$a ${l.tradingFloorYears}'),
                        )),
                  ],
                  onChanged: (v) {
                    setState(() => _filterAge = v);
                    _loadSellOrders(showGlobalLoading: false);
                  },
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: DropdownButtonFormField<String?>(
                  value: _filterPayment,
                  isExpanded: true,
                  dropdownColor: const Color(0xFF0F2B3E),
                  style: const TextStyle(color: Colors.white, fontSize: 13),
                  decoration: deco(l.tradingFloorFilterPayment),
                  items: [
                    DropdownMenuItem<String?>(value: null, child: Text(l.tradingFloorFilterAll)),
                    DropdownMenuItem<String?>(value: 'point', child: Text(l.tradingFloorPaymentPoint)),
                    DropdownMenuItem<String?>(value: 'banking', child: Text(l.tradingFloorPaymentBanking)),
                  ],
                  onChanged: (v) {
                    setState(() => _filterPayment = v);
                    _loadSellOrders(showGlobalLoading: false);
                  },
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: _sort,
                  isExpanded: true,
                  dropdownColor: const Color(0xFF0F2B3E),
                  style: const TextStyle(color: Colors.white, fontSize: 13),
                  decoration: deco(l.tradingFloorSortLabel),
                  items: _sortOptions
                      .map((o) => DropdownMenuItem<String>(
                            value: o,
                            child: Text(_sortLabel(o)),
                          ))
                      .toList(),
                  onChanged: (v) {
                    setState(() => _sort = v ?? 'price_asc');
                    _loadSellOrders(showGlobalLoading: false);
                  },
                ),
              ),
              const SizedBox(width: 8),
              FilterChip(
                label: Text(
                  l.tradingFloorGroupSamePrice,
                  style: TextStyle(
                    color: _groupByPrice ? Colors.white : Colors.grey[300],
                    fontSize: 12,
                  ),
                ),
                selected: _groupByPrice,
                selectedColor: const Color(0xFF4CAF50),
                backgroundColor: const Color(0xFF12202A),
                checkmarkColor: Colors.white,
                onSelected: (v) {
                  setState(() => _groupByPrice = v);
                  _loadSellOrders(showGlobalLoading: false);
                },
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _sortLabel(String code) {
    final l = AppLocalizations.of(context)!;
    switch (code) {
      case 'price_desc':
        return l.tradingFloorSortPriceDesc;
      case 'newest':
        return l.tradingFloorSortNewest;
      case 'discount':
        return l.tradingFloorSortDiscount;
      default:
        return l.tradingFloorSortPriceAsc;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(
        0xFF0B2540,
      ),
      body: RefreshIndicator(
        onRefresh: () => _loadSellOrders(showGlobalLoading: false),
        color: const Color(0xFF4CAF50),
        child: Column(
          children: [
            if (!_isLoading) _buildFilterBar(),
            Expanded(
              child:
            _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _sellOrders.isEmpty
                ? SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  child: SizedBox(
                    height: MediaQuery.of(context).size.height - kToolbarHeight - 140,
                    child: _buildEmptyState(),
                  ),
                )
                : ListView.builder(
                  controller: _scrollController,
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  itemCount: _sellOrders.length + (_isLoadingMore ? 1 : 0),
                  itemBuilder: (context, index) {
                    if (index == _sellOrders.length) {
                      return const Center(
                        child: Padding(
                          padding: EdgeInsets.all(16.0),
                          child: CircularProgressIndicator(),
                        ),
                      );
                    }
                    return _buildSellOrderCard(_sellOrders[index]);
                  },
                ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.swap_horiz, size: 80, color: Colors.grey[400]),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context)!.tradingFloorPageEmptyTitle,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w600,
              color: Colors.grey[700],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.tradingFloorPageEmptySubtitle,
            style: TextStyle(fontSize: 14, color: Colors.grey[600]),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }

  Widget _buildSellOrderCard(SellOrder order) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: const Color.fromRGBO(255, 255, 255, 0.06),
        ),
        boxShadow: [
          BoxShadow(
            color: const Color.fromRGBO(0, 0, 0, 0.35),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        child: Row(
          children: [
            CircleAvatar(
              radius: 22,
              backgroundColor: const Color(0xFF4CAF50),
              child: Text(
                order.user.fullName.isNotEmpty
                    ? order.user.fullName[0].toUpperCase()
                    : 'U',
                style: const TextStyle(
                  color: Colors.black,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
            const SizedBox(width: 12),

            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          order.user.fullName,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                            color: Colors.white,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(width: 8),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Icon(
                        Icons.access_time,
                        size: 12,
                        color: Colors.grey[400],
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _getTimeAgo(order.createdAt),
                        style: TextStyle(fontSize: 12, color: Colors.grey[400]),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children:
                        order.paymentMethods.map((pm) {
                          return Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 6,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFF12202A),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: const Color.fromRGBO(
                                  128,
                                  128,
                                  128,
                                  0.12,
                                ),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  _getPaymentIcon(pm.iconName),
                                  size: 14,
                                  color: Colors.grey[300],
                                ),
                                const SizedBox(width: 6),
                                Flexible(
                                  child: ConstrainedBox(
                                    constraints: const BoxConstraints(
                                      maxWidth: 80,
                                    ),
                                    child: Text(
                                      pm.displayName,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        fontSize: 12,
                                        color: Colors.grey[300],
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          );
                        }).toList(),
                  ),
                ],
              ),
            ),

            Container(
              width: 1,
              height: 64,
              margin: const EdgeInsets.symmetric(horizontal: 12),
              color: const Color.fromRGBO(255, 255, 255, 0.08),
            ),

            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  order.formattedPrice,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF4CAF50),
                  ),
                ),
                if (order.hasMultiple)
                  Padding(
                    padding: const EdgeInsets.only(top: 2),
                    child: Text(
                      order.unitTimesQuantityText,
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color.fromRGBO(255, 255, 255, 0.6),
                      ),
                    ),
                  ),
                const SizedBox(height: 6),
                SizedBox(
                  width: 110,
                  child: ElevatedButton(
                    onPressed:
                        order.isActive
                            ? () {
                              Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder:
                                      (_) => SellOrderDetailPage(
                                        orderId: order.id,
                                      ),
                                ),
                              );
                            }
                            : null,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4CAF50),
                      foregroundColor: Colors.black,
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    child: Text(
                      order.isActive
                          ? AppLocalizations.of(context)!.tradingFloorPageBuyButton
                          : AppLocalizations.of(context)!.tradingFloorPageUnavailableButton,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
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

  IconData _getPaymentIcon(String iconName) {
    switch (iconName) {
      case 'wallet':
        return Icons.account_balance_wallet;
      case 'account_balance':
        return Icons.account_balance;
      case 'payments':
        return Icons.payments;
      default:
        return Icons.payment;
    }
  }

  String _getTimeAgo(DateTime dateTime) {
    final now = DateTime.now();
    final difference = now.difference(dateTime);

    if (difference.inDays > 30) {
      return AppLocalizations.of(
        context,
      )!.tradingFloorPageMonthsAgo((difference.inDays / 30).floor());
    } else if (difference.inDays > 0) {
      return AppLocalizations.of(
        context,
      )!.tradingFloorPageDaysAgo(difference.inDays);
    } else if (difference.inHours > 0) {
      return AppLocalizations.of(
        context,
      )!.tradingFloorPageHoursAgo(difference.inHours);
    } else if (difference.inMinutes > 0) {
      return AppLocalizations.of(
        context,
      )!.tradingFloorPageMinutesAgo(difference.inMinutes);
    } else {
      return AppLocalizations.of(context)!.tradingFloorPageJustNow;
    }
  }

  void _processBuy(SellOrder order, int quantity) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          AppLocalizations.of(
            context,
          )!.tradingFloorPageProcessingBuy(quantity, order.user.fullName),
        ),
        backgroundColor: const Color(0xFF4CAF50),
      ),
    );
  }
}
