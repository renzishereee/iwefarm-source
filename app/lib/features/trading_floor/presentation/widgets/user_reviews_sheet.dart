import 'package:flutter/material.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

Future<void> showUserReviewsSheet(
  BuildContext context, {
  required int userId,
  String? userName,
}) {
  return showModalBottomSheet(
    context: context,
    backgroundColor: const Color(0xFF1B2A20),
    isScrollControlled: true,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    builder: (_) => UserReviewsSheet(userId: userId, userName: userName),
  );
}

class UserReviewsSheet extends StatefulWidget {
  const UserReviewsSheet({super.key, required this.userId, this.userName});

  final int userId;
  final String? userName;

  @override
  State<UserReviewsSheet> createState() => _UserReviewsSheetState();
}

class _UserReviewsSheetState extends State<UserReviewsSheet> {
  Map<String, dynamic>? _data;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final data = await TradingFloorService.fetchUserReviews(widget.userId);
    if (!mounted) return;
    setState(() {
      _data = data;
      _loading = false;
    });
  }

  Map<String, dynamic> _map(dynamic v) {
    if (v is Map<String, dynamic>) return v;
    if (v is Map) return Map<String, dynamic>.from(v);
    return const {};
  }

  String _fmtDate(dynamic raw) {
    if (raw == null) return '';
    final d = DateTime.tryParse(raw.toString());
    if (d == null) return '';
    final u = d.toUtc();
    String p(int n) => n.toString().padLeft(2, '0');
    return '${p(u.day)}/${p(u.month)}/${u.year}';
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final rating = _map(_data?['rating']);
    final trades = _map(_data?['trades']);
    final reviews = (_data?['reviews'] as List?) ?? const [];
    final count = ReputationCount.of(rating['rating_count']);

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(color: Colors.white24, borderRadius: BorderRadius.circular(4)),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              l.reviewsOfUser(widget.userName ?? ''),
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15),
            ),
            const SizedBox(height: 4),
            Text(
              count > 0
                  ? l.reviewsSummaryLine(
                      (double.tryParse('${rating['rating_avg']}') ?? 0).toStringAsFixed(1),
                      count,
                      ReputationCount.of(trades['completed']),
                    )
                  : l.reputationNoRating,
              style: const TextStyle(color: Colors.white54, fontSize: 12),
            ),
            const SizedBox(height: 12),
            if (_loading)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 28),
                child: Center(child: CircularProgressIndicator(color: Color(0xFFFFB300))),
              )
            else if (reviews.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 24),
                child: Center(
                  child: Text(l.reviewsNoneYet, style: const TextStyle(color: Colors.white54, fontSize: 12.5)),
                ),
              )
            else
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: reviews.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (_, i) {
                    final r = _map(reviews[i]);
                    final reviewer = _map(r['reviewer']);
                    return Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.06),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: Colors.white12),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const Icon(Icons.star_rounded, size: 15, color: Color(0xFFFFB300)),
                              Text(' ${r['rating']}',
                                  style: const TextStyle(
                                      color: Color(0xFFFFB300), fontWeight: FontWeight.bold, fontSize: 13)),
                              const Spacer(),
                              Text(_fmtDate(r['created_at']),
                                  style: const TextStyle(color: Colors.white38, fontSize: 11)),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${r['direction'] == 'buyer_to_seller' ? l.reviewsAsSeller : l.reviewsAsBuyer}'
                            '${reviewer['full_name'] != null ? ' · ${reviewer['full_name']}' : ''}',
                            style: const TextStyle(color: Colors.white54, fontSize: 11),
                          ),
                          if (r['comment'] != null)
                            Padding(
                              padding: const EdgeInsets.only(top: 4),
                              child: Text(r['comment'].toString(),
                                  style: const TextStyle(color: Colors.white70, fontSize: 12.5)),
                            ),
                        ],
                      ),
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class ReputationCount {
  static int of(dynamic v) {
    if (v == null) return 0;
    if (v is num) return v.toInt();
    return int.tryParse(v.toString()) ?? 0;
  }
}
