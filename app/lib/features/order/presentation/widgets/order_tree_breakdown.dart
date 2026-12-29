import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class TreeLine {
  const TreeLine({this.age, required this.qty, this.unitPaid = 0});
  final int? age;
  final int qty;
  final num unitPaid;

  Map<String, dynamic> toJson() => {
        if (age != null) 'age': age,
        'qty': qty,
        'unit_paid': unitPaid,
      };
}

class OrderTreeBreakdown extends StatefulWidget {
  const OrderTreeBreakdown({super.key, required this.total, required this.lines});

  final num total;
  final List<TreeLine> lines;

  @override
  State<OrderTreeBreakdown> createState() => _OrderTreeBreakdownState();
}

class _OrderTreeBreakdownState extends State<OrderTreeBreakdown> {
  Map<String, dynamic>? _preview;

  int get _bought => widget.lines.fold(0, (s, l) => s + l.qty);

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(covariant OrderTreeBreakdown old) {
    super.didUpdateWidget(old);
    if (old.total != widget.total || old.lines.length != widget.lines.length ||
        _bought != old.lines.fold(0, (s, l) => s + l.qty)) {
      _load();
    }
  }

  Future<void> _load() async {
    if (_bought <= 0 || widget.total <= 0) return;
    try {
      final res = await http
          .post(
            Uri.parse('${ApiEndpoints.baseUrl}/promo/bonus-tree/preview'),
            headers: const {'Content-Type': 'application/json'},
            body: jsonEncode({
              'total': widget.total,
              'lines': widget.lines.map((l) => l.toJson()).toList(),
            }),
          )
          .timeout(const Duration(seconds: 12));
      final data = ApiResponseUtils.tryDecodeMap(res);
      if (!mounted || data['success'] != true) return;
      setState(() => _preview = Map<String, dynamic>.from(data['data'] ?? {}));
    } catch (_) {
    }
  }

  int _asInt(dynamic v) {
    if (v is int) return v;
    if (v is num) return v.toInt();
    return int.tryParse('$v') ?? 0;
  }

  @override
  Widget build(BuildContext context) {
    if (_bought <= 0) return const SizedBox.shrink();
    final l = AppLocalizations.of(context)!;
    final money = NumberFormat('#,###', 'vi_VN');

    final promoOn = _preview?['enabled'] == true;
    final gift = _asInt(_preview?['gift_trees']);
    final totalTrees = promoOn ? _asInt(_preview?['total_trees']) : _bought;
    final tierPercent = _asInt(_preview?['tier_percent']);
    final pointsRefund = _asInt(_preview?['points_refund']);

    return Container(
      margin: const EdgeInsets.only(top: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFFF5F7F5),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE0E0E0)),
      ),
      child: Column(
        children: [
          _row(l.orderBreakdownBought, '$_bought'),
          if (promoOn) ...[
            const SizedBox(height: 6),
            _row(
              tierPercent > 0 ? '${l.orderBreakdownGift} (+$tierPercent%)' : l.orderBreakdownGift,
              '$gift',
              color: const Color(0xFF2E7D32),
              icon: Icons.card_giftcard_rounded,
            ),
            const SizedBox(height: 6),
            _row(l.orderBreakdownTotalOwned, '$totalTrees'),
            if (pointsRefund > 0)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(
                    l.orderBreakdownPointsRefund('${money.format(pointsRefund)} VND'),
                    style: const TextStyle(fontSize: 11.5, color: Colors.black54),
                  ),
                ),
              ),
          ],
          const Padding(padding: EdgeInsets.symmetric(vertical: 8), child: Divider(height: 1)),
          _row(
            l.orderBreakdownTotalPaid,
            '${money.format(widget.total)} VND',
            bold: true,
            color: const Color(0xFF4CAF50),
          ),
        ],
      ),
    );
  }

  Widget _row(String label, String value, {Color? color, bool bold = false, IconData? icon}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Row(
          children: [
            if (icon != null) ...[
              Icon(icon, size: 15, color: color ?? Colors.black54),
              const SizedBox(width: 4),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: bold ? 15 : 13.5,
                fontWeight: bold ? FontWeight.bold : FontWeight.w500,
                color: color ?? Colors.black87,
              ),
            ),
          ],
        ),
        Text(
          value,
          style: TextStyle(
            fontSize: bold ? 15 : 13.5,
            fontWeight: FontWeight.bold,
            color: color ?? Colors.black87,
          ),
        ),
      ],
    );
  }
}
