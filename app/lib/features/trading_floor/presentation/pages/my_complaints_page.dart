import 'package:flutter/material.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_timeline_page.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class MyComplaintsPage extends StatefulWidget {
  const MyComplaintsPage({super.key, this.myUserId});

  final int? myUserId;

  @override
  State<MyComplaintsPage> createState() => _MyComplaintsPageState();
}

class _MyComplaintsPageState extends State<MyComplaintsPage> {
  List<dynamic> _items = const [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final items = await TradingFloorService.fetchMyComplaints();
    if (!mounted) return;
    setState(() {
      _items = items;
      _loading = false;
    });
  }

  Map<String, dynamic> _map(dynamic v) =>
      v is Map<String, dynamic> ? v : (v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{});

  String _fmt(dynamic raw) {
    final d = DateTime.tryParse(raw?.toString() ?? '');
    if (d == null) return '';
    final u = d.toUtc();
    String p(int n) => n.toString().padLeft(2, '0');
    return '${p(u.day)}/${p(u.month)} ${p(u.hour)}:${p(u.minute)}';
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final statusLabels = {
      'pending': l.complaintStatusPending,
      'processing': l.complaintStatusProcessing,
      'resolved': l.complaintStatusResolved,
      'rejected': l.complaintStatusRejected,
    };
    final statusColors = {
      'pending': const Color(0xFFFFB300),
      'processing': const Color(0xFF42A5F5),
      'resolved': const Color(0xFF4CAF50),
      'rejected': const Color(0xFFE53935),
    };
    final actionLabels = {
      'created': l.complaintActionCreated,
      'status_changed': l.complaintActionStatusChanged,
      'note': l.complaintActionNote,
      'resolved': l.complaintActionResolved,
      'rejected': l.complaintActionRejected,
    };

    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(title: l.complaintsMineTitle, showBackButton: true, showCart: false),
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: Colors.white))
            : _items.isEmpty
                ? RefreshIndicator(
                    onRefresh: _load,
                    child: ListView(
                      children: [
                        const SizedBox(height: 80),
                        const Icon(Icons.verified_user_outlined, size: 64, color: Colors.white24),
                        const SizedBox(height: 12),
                        Center(
                          child: Text(l.complaintsEmptyTitle,
                              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                        ),
                        const SizedBox(height: 6),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 32),
                          child: Text(l.complaintsEmptyDesc,
                              textAlign: TextAlign.center,
                              style: const TextStyle(color: Colors.white54, fontSize: 12.5)),
                        ),
                      ],
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: _load,
                    child: ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _items.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 10),
                      itemBuilder: (context, i) {
                        final c = _map(_items[i]);
                        final status = (c['status'] ?? '').toString();
                        final product = _map(c['product']);
                        final histories = (c['histories'] as List?) ?? const [];
                        final color = statusColors[status] ?? Colors.white38;

                        return Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.06),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: Colors.white12),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Icon(Icons.report_problem_outlined, size: 18, color: Color(0xFFFFB300)),
                                  const SizedBox(width: 6),
                                  Expanded(
                                    child: Text('#${c['id']} · ${product['code'] ?? product['name'] ?? ''}',
                                        style: const TextStyle(
                                            color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13.5)),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                    decoration: BoxDecoration(
                                      color: color.withValues(alpha: 0.2),
                                      borderRadius: BorderRadius.circular(20),
                                    ),
                                    child: Text(statusLabels[status] ?? status,
                                        style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.bold)),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(
                                c['role'] == 'buyer' ? l.complaintAsBuyer : l.complaintAsSeller,
                                style: const TextStyle(color: Colors.white38, fontSize: 11),
                              ),
                              const SizedBox(height: 6),
                              Text('${l.complaintReason}: ${c['reason'] ?? ''}',
                                  style: const TextStyle(color: Colors.white70, fontSize: 12.5)),
                              const SizedBox(height: 6),
                              if (c['resolution'] != null)
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(8),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF4CAF50).withValues(alpha: 0.15),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text('${l.complaintResult}: ${c['resolution']}',
                                      style: const TextStyle(color: Colors.white, fontSize: 12.5)),
                                )
                              else
                                Row(
                                  children: [
                                    const Icon(Icons.schedule, size: 13, color: Colors.white38),
                                    const SizedBox(width: 4),
                                    Text(l.complaintWaitingResult,
                                        style: const TextStyle(color: Colors.white38, fontSize: 11.5)),
                                  ],
                                ),
                              if (histories.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                Text(l.complaintHistory, style: const TextStyle(color: Colors.white54, fontSize: 11)),
                                const SizedBox(height: 2),
                                ...histories.map((raw) {
                                  final h = _map(raw);
                                  final note = h['note'];
                                  return Text(
                                    '${_fmt(h['created_at'])} — ${actionLabels[h['action']] ?? h['action']}${note != null ? ': $note' : ''}',
                                    style: const TextStyle(color: Colors.white60, fontSize: 11),
                                  );
                                }),
                              ],
                              const SizedBox(height: 6),
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton.icon(
                                  onPressed: () {
                                    final tradingId = int.tryParse('${c['trading_id']}');
                                    if (tradingId == null) return;
                                    Navigator.of(context).push(MaterialPageRoute(
                                      builder: (_) => TradingTimelinePage(
                                        tradingId: tradingId,
                                        myUserId: widget.myUserId,
                                      ),
                                    ));
                                  },
                                  icon: const Icon(Icons.timeline, size: 16, color: Color(0xFF4CAF50)),
                                  label: Text(l.tradeTimelineOpen,
                                      style: const TextStyle(color: Color(0xFF4CAF50), fontSize: 12.5)),
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
      ),
    );
  }
}
