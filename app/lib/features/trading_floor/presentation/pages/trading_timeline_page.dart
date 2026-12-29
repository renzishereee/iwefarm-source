import 'package:flutter/material.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/features/trading_floor/presentation/widgets/reputation_row.dart';
import 'package:iwefarm/features/trading_floor/presentation/widgets/user_reviews_sheet.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class TradingTimelinePage extends StatefulWidget {
  const TradingTimelinePage({super.key, required this.tradingId, this.myUserId});

  final int tradingId;
  final int? myUserId;

  @override
  State<TradingTimelinePage> createState() => _TradingTimelinePageState();
}

class _TradingTimelinePageState extends State<TradingTimelinePage> {
  int? _selfId;

  int? get _me => widget.myUserId ?? _selfId;

  Future<void> _ensureSelfId() async {
    if (widget.myUserId != null || _selfId != null) return;
    try {
      final profile = await ProfileService.fetchMyProfile();
      if (mounted && profile?.id != null) setState(() => _selfId = profile!.id);
    } catch (_) {}
  }

  Map<String, dynamic>? _data;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _ensureSelfId();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final data = await TradingFloorService.fetchTradingTimeline(widget.tradingId);
    if (!mounted) return;
    setState(() {
      _data = data;
      _loading = false;
    });
  }

  String _fmt(dynamic raw) {
    if (raw == null) return '—';
    final s = raw.toString();
    final d = DateTime.tryParse(s);
    if (d == null) return s;
    final u = d.toUtc();
    String p(int n) => n.toString().padLeft(2, '0');
    return '${p(u.day)}/${p(u.month)}/${u.year} ${p(u.hour)}:${p(u.minute)}';
  }

  String _money(dynamic v) {
    final n = ReputationRow.parseInt(v);
    final s = n.toString();
    final out = StringBuffer();
    for (int i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) out.write('.');
      out.write(s[i]);
    }
    return '${out.toString()} đ';
  }

  Map<String, dynamic> _map(dynamic v) =>
      v is Map<String, dynamic> ? v : (v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{});

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final trading = _map(_data?['trading']);
    final buyer = _map(_data?['buyer']);
    final seller = _map(_data?['seller']);
    final product = _map(_data?['product']);
    final steps = (_data?['steps'] as List?) ?? const [];
    final reviews = (_data?['reviews'] as List?) ?? const [];
    final complain = _map(_data?['complain']);
    final isBuyer = _me != null && ReputationRow.parseInt(buyer['id']) == _me;
    final alreadyReviewed = reviews.any(
      (r) => ReputationRow.parseInt(_map(r)['reviewer_id']) == (_me ?? -1),
    );
    final status = (trading['status'] ?? '').toString();
    final canReview = _me != null &&
        (status == 'completed' || status == 'cancelled') &&
        !alreadyReviewed &&
        _data != null;

    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(
        title: '${l.tradeTimelineTitle} #${widget.tradingId}',
        showBackButton: true,
        showCart: false,
      ),
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator(color: Colors.white))
            : _data == null
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Text(
                        l.tradeTimelineNotFound,
                        style: const TextStyle(color: Colors.white70),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  )
                : RefreshIndicator(
                    onRefresh: _load,
                    child: ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        Text(l.tradeTimelineSubtitle, style: const TextStyle(color: Colors.white60, fontSize: 12)),
                        const SizedBox(height: 12),

                        _card(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      (product['code'] ?? product['name'] ?? '#${product['id'] ?? ''}').toString(),
                                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 15),
                                    ),
                                  ),
                                  _statusChip(status, l),
                                ],
                              ),
                              const SizedBox(height: 8),
                              _kv(l.tradeTimelinePrice, _money(trading['price']), valueColor: const Color(0xFF4CAF50)),
                              _kv(
                                l.tradeTimelineMethod,
                                trading['settle_method'] == 'point' ? l.tradeTimelineByPoint : l.tradeTimelineByBanking,
                              ),
                              _kv(
                                l.tradeTimelineMatchType,
                                trading['match_type'] == 'auto' ? l.tradeTimelineAuto : l.tradeTimelineManual,
                              ),
                              if (trading['transfer_content'] != null)
                                _kv(l.tradeTimelineTransferContent, trading['transfer_content'].toString()),
                              if (trading['cancel_reason'] != null)
                                Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text(
                                    trading['cancel_reason'].toString(),
                                    style: const TextStyle(color: Color(0xFFEF9A9A), fontSize: 12),
                                  ),
                                ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),

                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(child: _partyCard(l.tradeTimelineBuyer, buyer)),
                            const SizedBox(width: 8),
                            Expanded(child: _partyCard(l.tradeTimelineSeller, seller)),
                          ],
                        ),
                        const SizedBox(height: 12),

                        _card(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(l.tradeTimelineSteps,
                                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                              const SizedBox(height: 10),
                              ...steps.map((raw) {
                                final s = _map(raw);
                                final done = s['done'] == true;
                                return Padding(
                                  padding: const EdgeInsets.only(bottom: 10),
                                  child: Row(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Container(
                                        width: 20,
                                        height: 20,
                                        decoration: BoxDecoration(
                                          color: done ? const Color(0xFF4CAF50) : Colors.white24,
                                          shape: BoxShape.circle,
                                        ),
                                        child: Icon(
                                          done ? Icons.check : Icons.circle,
                                          size: done ? 13 : 6,
                                          color: Colors.white,
                                        ),
                                      ),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              '${s['step']}. ${s['label']}',
                                              style: TextStyle(
                                                color: done ? Colors.white : Colors.white54,
                                                fontWeight: done ? FontWeight.w600 : FontWeight.normal,
                                                fontSize: 13,
                                              ),
                                            ),
                                            if (s['at'] != null)
                                              Text(_fmt(s['at']),
                                                  style: const TextStyle(color: Colors.white38, fontSize: 11)),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                );
                              }),
                            ],
                          ),
                        ),

                        if (trading['transfer_image'] != null) ...[
                          const SizedBox(height: 12),
                          _card(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(l.tradeTimelineProof,
                                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                                const SizedBox(height: 8),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: Image.network(
                                    trading['transfer_image'].toString(),
                                    height: 140,
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, __, ___) =>
                                        const Icon(Icons.broken_image_outlined, color: Colors.white38, size: 40),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],

                        const SizedBox(height: 12),
                        _card(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(l.tradeTimelineReviews,
                                  style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                              const SizedBox(height: 8),
                              if (reviews.isEmpty) ...[
                                Text(l.tradeTimelineNoReviews,
                                    style: const TextStyle(color: Colors.white54, fontSize: 12)),
                                if (ReputationRow.parseInt(seller['rating_count']) > 0)
                                  _reviewsLink(
                                    l.reviewsViewAll(ReputationRow.parseInt(seller['rating_count'])),
                                    ReputationRow.parseInt(seller['id']),
                                    seller['full_name']?.toString(),
                                  ),
                              ],
                              ...reviews.map((raw) {
                                final r = _map(raw);
                                final reviewer = _map(r['reviewer']);
                                return Padding(
                                  padding: const EdgeInsets.only(bottom: 8),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Icon(Icons.star_rounded, size: 15, color: const Color(0xFFFFB300)),
                                          Text(' ${r['rating']}',
                                              style: const TextStyle(
                                                  color: Color(0xFFFFB300), fontWeight: FontWeight.bold, fontSize: 13)),
                                          const SizedBox(width: 6),
                                          Expanded(
                                            child: Text(
                                              '${r['direction'] == 'buyer_to_seller' ? l.tradeTimelineBuyerRated : l.tradeTimelineSellerRated} · ${reviewer['full_name'] ?? ''}',
                                              style: const TextStyle(color: Colors.white54, fontSize: 11),
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                        ],
                                      ),
                                      if (r['comment'] != null)
                                        Padding(
                                          padding: const EdgeInsets.only(top: 2, left: 2),
                                          child: Text(r['comment'].toString(),
                                              style: const TextStyle(color: Colors.white70, fontSize: 12)),
                                        ),
                                    ],
                                  ),
                                );
                              }),
                              if (canReview)
                                Padding(
                                  padding: const EdgeInsets.only(top: 6),
                                  child: ElevatedButton.icon(
                                    onPressed: () => _openReviewSheet(isBuyer),
                                    icon: const Icon(Icons.star_rounded, size: 18),
                                    label: Text(isBuyer ? l.reviewRateSeller : l.reviewRateBuyer),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: const Color(0xFFFFB300),
                                      foregroundColor: Colors.black87,
                                      minimumSize: const Size(0, 40),
                                    ),
                                  ),
                                ),
                              if (alreadyReviewed)
                                Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text(l.reviewAlready,
                                      style: const TextStyle(color: Colors.white38, fontSize: 11)),
                                ),
                            ],
                          ),
                        ),

                        if (complain.isNotEmpty) ...[
                          const SizedBox(height: 12),
                          _complainCard(complain, l),
                        ],
                        const SizedBox(height: 24),
                      ],
                    ),
                  ),
      ),
    );
  }

  Widget _card({required Widget child}) => Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white12),
        ),
        child: child,
      );

  Widget _kv(String k, String v, {Color? valueColor}) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('$k: ', style: const TextStyle(color: Colors.white54, fontSize: 12.5)),
            Expanded(
              child: Text(
                v,
                style: TextStyle(color: valueColor ?? Colors.white, fontSize: 12.5, fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
      );

  Widget _partyCard(String label, Map<String, dynamic> u) => _card(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(color: Colors.white54, fontSize: 11)),
            const SizedBox(height: 2),
            Text((u['full_name'] ?? '—').toString(),
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 13)),
            const SizedBox(height: 4),
            ReputationRow(
              rating: ReputationRow.parseRating(u['rating_avg']),
              ratingCount: ReputationRow.parseInt(u['rating_count']),
              completedTrades: ReputationRow.parseInt(u['completed_trades_count']),
              compact: true,
            ),
            if (ReputationRow.parseInt(u['rating_count']) > 0 && ReputationRow.parseInt(u['id']) > 0)
              _reviewsLink(
                AppLocalizations.of(context)!.reviewsViewAll(ReputationRow.parseInt(u['rating_count'])),
                ReputationRow.parseInt(u['id']),
                u['full_name']?.toString(),
              ),
          ],
        ),
      );

  Widget _reviewsLink(String label, int userId, String? name) => Padding(
        padding: const EdgeInsets.only(top: 2),
        child: InkWell(
          onTap: () => showUserReviewsSheet(context, userId: userId, userName: name),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 2),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    color: Color(0xFFFFB300),
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    decoration: TextDecoration.underline,
                    decorationColor: Color(0xFFFFB300),
                  ),
                ),
                const Icon(Icons.chevron_right_rounded, size: 15, color: Color(0xFFFFB300)),
              ],
            ),
          ),
        ),
      );

  Widget _statusChip(String status, AppLocalizations l) {
    final map = {
      'completed': (const Color(0xFF4CAF50), l.tradeStatusCompleted),
      'trading': (const Color(0xFFFFB300), l.tradeStatusTrading),
      'cancelled': (const Color(0xFFE53935), l.tradeStatusCancelled),
    };
    final item = map[status] ?? (Colors.white38, status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: item.$1.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(20)),
      child: Text(item.$2, style: TextStyle(color: item.$1, fontSize: 11.5, fontWeight: FontWeight.bold)),
    );
  }

  Widget _complainCard(Map<String, dynamic> c, AppLocalizations l) {
    final histories = (c['ComplainHistories'] as List?) ?? const [];
    final statusLabels = {
      'pending': l.complaintStatusPending,
      'processing': l.complaintStatusProcessing,
      'resolved': l.complaintStatusResolved,
      'rejected': l.complaintStatusRejected,
    };
    final actionLabels = {
      'created': l.complaintActionCreated,
      'status_changed': l.complaintActionStatusChanged,
      'note': l.complaintActionNote,
      'resolved': l.complaintActionResolved,
      'rejected': l.complaintActionRejected,
    };
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFFFB300).withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFFFB300), width: 0.6),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.report_problem_outlined, color: Color(0xFFFFB300), size: 18),
              const SizedBox(width: 6),
              Expanded(
                child: Text('${l.complaintsMineTitle} #${c['id']}',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
              ),
              Text(statusLabels[c['status']] ?? '${c['status']}',
                  style: const TextStyle(color: Color(0xFFFFB300), fontSize: 11.5, fontWeight: FontWeight.bold)),
            ],
          ),
          const SizedBox(height: 6),
          Text('${l.complaintReason}: ${c['reason'] ?? ''}',
              style: const TextStyle(color: Colors.white70, fontSize: 12)),
          if (c['resolution'] != null) ...[
            const SizedBox(height: 6),
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: Colors.white10, borderRadius: BorderRadius.circular(8)),
              child: Text('${l.complaintResult}: ${c['resolution']}',
                  style: const TextStyle(color: Colors.white, fontSize: 12)),
            ),
          ],
          if (histories.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(l.complaintHistory, style: const TextStyle(color: Colors.white54, fontSize: 11.5)),
            const SizedBox(height: 4),
            ...histories.map((raw) {
              final h = _map(raw);
              final note = h['note'];
              return Padding(
                padding: const EdgeInsets.only(bottom: 2),
                child: Text(
                  '${_fmt(h['created_at'])} — ${actionLabels[h['action']] ?? h['action']}${note != null ? ': $note' : ''}',
                  style: const TextStyle(color: Colors.white60, fontSize: 11),
                ),
              );
            }),
          ],
        ],
      ),
    );
  }

  Future<void> _openReviewSheet(bool isBuyer) async {
    final sent = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF123354),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(16))),
      builder: (_) => _ReviewSheet(tradingId: widget.tradingId, isBuyer: isBuyer),
    );
    if (sent == true) _load();
  }
}

class _ReviewSheet extends StatefulWidget {
  const _ReviewSheet({required this.tradingId, required this.isBuyer});

  final int tradingId;
  final bool isBuyer;

  @override
  State<_ReviewSheet> createState() => _ReviewSheetState();
}

class _ReviewSheetState extends State<_ReviewSheet> {
  int _rating = 5;
  List<String> _moiTieuChi = const [];
  bool _sending = false;
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final levels = [l.reviewLevel1, l.reviewLevel2, l.reviewLevel3, l.reviewLevel4, l.reviewLevel5];
    _moiTieuChi = [
      l.reviewCriteriaConfirmFast, l.reviewCriteriaConfirmSlow, l.reviewCriteriaChangedMind,
      l.reviewCriteriaGoodSupport, l.reviewCriteriaNoCoop, l.reviewCriteriaPayFast,
      l.reviewCriteriaPaySlow, l.reviewCriteriaBrokePromise, l.reviewCriteriaEasyContact,
      l.reviewCriteriaHardContact, l.reviewCriteriaNoResponse,
    ];

    return Padding(
      padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + MediaQuery.of(context).viewInsets.bottom),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(widget.isBuyer ? l.reviewRateSeller : l.reviewRateBuyer,
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 4),
          Text(l.reviewSubtitle, style: const TextStyle(color: Colors.white60, fontSize: 12)),
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(5, (i) {
              final n = i + 1;
              return IconButton(
                onPressed: () => setState(() {
                  _rating = n;
                  final giu = _controller.text
                      .split(';')
                      .map((x) => x.trim())
                      .where((x) => x.isNotEmpty && !_moiTieuChi.contains(x))
                      .toList();
                  _controller.text = giu.join('; ');
                }),
                icon: Icon(
                  n <= _rating ? Icons.star_rounded : Icons.star_border_rounded,
                  size: 34,
                  color: n <= _rating ? const Color(0xFFFFB300) : Colors.white38,
                ),
              );
            }),
          ),
          Center(
            child: Text(levels[_rating - 1],
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, fontSize: 13)),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: (_rating >= 4
                    ? (widget.isBuyer
                        ? <String>[l.reviewCriteriaConfirmFast, l.reviewCriteriaGoodSupport]
                        : <String>[l.reviewCriteriaPayFast, l.reviewCriteriaEasyContact])
                    : (widget.isBuyer
                        ? <String>[l.reviewCriteriaConfirmSlow, l.reviewCriteriaChangedMind, l.reviewCriteriaNoCoop]
                        : <String>[
                            l.reviewCriteriaPaySlow, l.reviewCriteriaBrokePromise,
                            l.reviewCriteriaHardContact, l.reviewCriteriaNoResponse,
                          ]))
                .map((text) {
              final parts = _controller.text.split(';').map((x) => x.trim()).where((x) => x.isNotEmpty).toList();
              final picked = parts.contains(text);
              return GestureDetector(
                onTap: () {
                  setState(() {
                    if (picked) {
                      parts.remove(text);
                    } else {
                      parts.add(text);
                    }
                    _controller.text = parts.join('; ');
                  });
                },
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: picked ? const Color(0xFF1B5E20) : Colors.white10,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: picked ? const Color(0xFF4CAF50) : Colors.white24),
                  ),
                  child: Text(text,
                      style: TextStyle(
                          color: picked ? Colors.white : Colors.white70,
                          fontSize: 11,
                          fontWeight: picked ? FontWeight.w600 : FontWeight.normal)),
                ),
              );
            }).toList(),
          ),
          const SizedBox(height: 10),
          TextField(
            controller: _controller,
            maxLines: 3,
            maxLength: 500,
            style: const TextStyle(color: Colors.white, fontSize: 13),
            decoration: InputDecoration(
              hintText: l.reviewCommentHint,
              hintStyle: const TextStyle(color: Colors.white38, fontSize: 12),
              filled: true,
              fillColor: Colors.white10,
              counterStyle: const TextStyle(color: Colors.white38),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: _sending ? null : _submit,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
                minimumSize: const Size(double.infinity, 46),
              ),
              child: _sending
                  ? const SizedBox(
                      height: 18, width: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : Text(l.reviewSubmit),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _submit() async {
    setState(() => _sending = true);
    final res = await TradingFloorService.createReview(
      tradingId: widget.tradingId,
      rating: _rating,
      comment: _controller.text,
    );
    if (!mounted) return;
    setState(() => _sending = false);
    final ok = res != null && res['success'] == true;
    final l = AppLocalizations.of(context)!;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(ok ? (res['message']?.toString() ?? l.reviewSent) : (res?['message']?.toString() ?? l.reviewSent)),
      backgroundColor: ok ? const Color(0xFF4CAF50) : const Color(0xFFE53935),
    ));
    if (ok) Navigator.of(context).pop(true);
  }
}
