import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/auth/services/auth_service.dart';
import 'package:iwefarm/features/dashboard/services/notification_navigation_service.dart';
import 'package:iwefarm/features/dashboard/services/notification_service.dart';
import 'package:iwefarm/models/notification.dart' as model;
import 'package:pull_to_refresh/pull_to_refresh.dart';

class NotificationsPage extends StatefulWidget {
  const NotificationsPage({super.key});

  @override
  State<NotificationsPage> createState() => _NotificationsPageState();
}

class _NotificationsPageState extends State<NotificationsPage> {
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );
  final List<model.Notification> _notifications = [];
  bool _isLoading = false;
  bool _isCheckingAuth = true;
  bool _hasMore = true;
  int _currentPage = 1;
  final int _limit = 15;
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _ensureAuthenticatedAndFetch();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels ==
        _scrollController.position.maxScrollExtent) {
      if (!_isLoading && _hasMore) {
        _fetchNotifications();
      }
    }
  }

  Future<void> _ensureAuthenticatedAndFetch() async {
    final isLoggedIn = await AuthService.isLoggedIn();
    if (!mounted) return;

    if (!isLoggedIn) {
      Navigator.of(context).pushReplacementNamed('/login');
      return;
    }

    setState(() => _isCheckingAuth = false);
    await _fetchNotifications();
  }

  Future<void> _fetchNotifications() async {
    if (_isLoading) return;
    if (!await AuthService.isLoggedIn()) {
      if (mounted) {
        Navigator.of(context).pushReplacementNamed('/login');
      }
      return;
    }

    setState(() => _isLoading = true);

    try {
      final newNotifications = await NotificationService.fetchNotifications(
        page: _currentPage,
        limit: _limit,
      );

      if (!mounted) return;
      setState(() {
        _notifications.addAll(newNotifications);
        _currentPage++;
        _hasMore = newNotifications.length == _limit;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
      final message = e.toString().toLowerCase();
      if (message.contains('không có token') ||
          message.contains('truy cập bị từ chối') ||
          message.contains('unauthorized') ||
          message.contains('401')) {
        Navigator.of(context).pushReplacementNamed('/login');
        return;
      }
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.notificationsPageLoadFailed('$e'),
          ),
        ),
      );
    }
  }

  Future<void> _refresh() async {
    if (!await AuthService.isLoggedIn()) {
      if (mounted) {
        Navigator.of(context).pushReplacementNamed('/login');
      }
      return;
    }

    setState(() {
      _notifications.clear();
      _currentPage = 1;
      _hasMore = true;
    });
    await _fetchNotifications();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          AppLocalizations.of(context)!.notificationsPageTitle,
          style: const TextStyle(
            color: Colors.black,
            fontSize: 18,
            fontWeight: FontWeight.w600,
          ),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        centerTitle: true,
        automaticallyImplyLeading: true,
      ),
      body: SmartRefresher(
        controller: _refreshController,
        onRefresh: () async {
          await _refresh();
          _refreshController.refreshCompleted();
        },
        child:
            _isCheckingAuth
                ? const Center(child: CircularProgressIndicator())
                : _notifications.isEmpty && !_isLoading
                ? Center(
                  child: Text(
                    AppLocalizations.of(context)!.notificationsPageEmpty,
                  ),
                )
                : ListView.builder(
                  controller: _scrollController,
                  itemCount: _notifications.length + (_hasMore ? 1 : 0),
                  itemBuilder: (context, index) {
                    if (index < _notifications.length) {
                      final notification = _notifications[index];
                      return _buildNotificationItem(notification);
                    } else {
                      return const Padding(
                        padding: EdgeInsets.all(16.0),
                        child: Center(child: CircularProgressIndicator()),
                      );
                    }
                  },
                ),
      ),
    );
  }

  Widget _buildNotificationItem(model.Notification notification) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: notification.isRead ? Colors.white : Colors.blue.shade50,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color:
                  notification.isRead
                      ? Colors.grey.shade200
                      : Colors.blue.shade200,
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                _getIconForType(notification.type),
                color: notification.isRead ? Colors.grey : Colors.blue,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      notification.title,
                      softWrap: true,
                      style: TextStyle(
                        fontWeight:
                            notification.isRead
                                ? FontWeight.normal
                                : FontWeight.bold,
                        color:
                            notification.isRead
                                ? Colors.black
                                : Colors.blue.shade900,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      notification.body,
                      softWrap: true,
                      style: TextStyle(
                        height: 1.35,
                        color:
                            notification.isRead
                                ? Colors.grey.shade700
                                : Colors.black87,
                      ),
                    ),
                    ..._buildDetailRows(notification),
                    const SizedBox(height: 8),
                    Text(
                      _formatDate(notification.createdAt),
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                      ),
                    ),
                  ],
                ),
              ),
              if (!notification.isRead) ...[
                const SizedBox(width: 8),
                Container(
                  width: 8,
                  height: 8,
                  margin: const EdgeInsets.only(top: 6),
                  decoration: const BoxDecoration(
                    color: Colors.blue,
                    shape: BoxShape.circle,
                  ),
                ),
              ],
            ],
          ),
        ),
        onTap: () {
          _handleNotificationTap(notification);
        },
      ),
    );
  }

  Future<void> _handleNotificationTap(model.Notification notification) async {
    final opened = await NotificationNavigationService.openFromNotification(
      notification,
    );
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.notificationsPageNoRelatedPage,
          ),
        ),
      );
    }
  }

  List<Widget> _buildDetailRows(model.Notification notification) {
    final details = _extractNotificationDetails(notification.data);
    if (details.isEmpty) return const [];

    return [
      const SizedBox(height: 8),
      Container(
        width: double.infinity,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Colors.grey.shade100,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          children:
              details.take(8).map((detail) {
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Flexible(
                        flex: 2,
                        child: Text(
                          detail['label'] ?? '',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey.shade600,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        flex: 3,
                        child: Text(
                          detail['value'] ?? '',
                          textAlign: TextAlign.right,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
        ),
      ),
    ];
  }

  List<Map<String, String>> _extractNotificationDetails(
    Map<String, dynamic>? data,
  ) {
    if (data == null) return [];
    final rawDetails = data['details'];
    if (rawDetails is List) {
      return rawDetails
          .whereType<Map>()
          .map(
            (item) => {
              'label': '${item['label'] ?? ''}',
              'value': '${item['value'] ?? ''}',
            },
          )
          .where(
            (item) => item['label']!.isNotEmpty && item['value']!.isNotEmpty,
          )
          .toList();
    }

    final l10n = AppLocalizations.of(context)!;
    final fallback = <List<dynamic>>[
      [
        l10n.notificationsPageDetailFrom,
        data['fromUserName'] ?? data['from_user_name'],
      ],
      [
        l10n.notificationsPageDetailTo,
        data['toUserName'] ?? data['to_user_name'],
      ],
      [
        l10n.notificationsPageDetailProduct,
        data['productName'] ?? data['product_name'] ?? data['product_code'],
      ],
      [
        l10n.notificationsPageDetailOrder,
        data['orderNo'] ??
            data['order_no'] ??
            (data['orderId'] != null ? '#${data['orderId']}' : null),
      ],
      [
        l10n.notificationsPageDetailPromotion,
        data['commission'] ?? data['promotion'] ?? data['amount'],
      ],
      [
        l10n.notificationsPageDetailTransaction,
        data['transactionId'] != null ? '#${data['transactionId']}' : null,
      ],
      [
        l10n.notificationsPageDetailValue,
        data['value'] ?? data['totalAmount'] ?? data['amount'],
      ],
    ];

    return fallback
        .where((item) => item[1] != null && '${item[1]}'.isNotEmpty)
        .map((item) => {'label': '${item[0]}', 'value': '${item[1]}'})
        .toList();
  }

  IconData _getIconForType(String type) {
    switch (type) {
      case 'TRANSFER_SENT':
        return Icons.send;
      case 'TRANSFER_RECEIVED':
        return Icons.call_received;
      default:
        return Icons.notifications;
    }
  }

  String _formatDate(DateTime date) {
    final now = DateTime.now();
    final difference = now.difference(date);

    if (difference.inDays == 0) {
      return '${date.hour}:${date.minute.toString().padLeft(2, '0')}';
    } else if (difference.inDays == 1) {
      return AppLocalizations.of(context)!.notificationsPageYesterday;
    } else if (difference.inDays < 7) {
      return AppLocalizations.of(
        context,
      )!.tradingFloorPageDaysAgo(difference.inDays);
    } else {
      return '${date.day}/${date.month}/${date.year}';
    }
  }
}
