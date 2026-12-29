import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ReputationRow extends StatelessWidget {
  const ReputationRow({
    super.key,
    this.rating,
    this.ratingCount = 0,
    this.successRate,
    this.completedTrades,
    this.compact = false,
    this.color,
  });

  final double? rating;
  final int ratingCount;
  final int? successRate;
  final int? completedTrades;
  final bool compact;
  final Color? color;

  static double? parseRating(dynamic v) {
    if (v == null) return null;
    if (v is num) return v.toDouble();
    return double.tryParse(v.toString());
  }

  static int parseInt(dynamic v) {
    if (v == null) return 0;
    if (v is num) return v.toInt();
    return int.tryParse(v.toString()) ?? 0;
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final baseColor = color ?? Colors.white70;
    final hasRating = rating != null && ratingCount > 0;
    final size = compact ? 13.0 : 15.0;
    final textStyle = TextStyle(fontSize: compact ? 11 : 12.5, color: baseColor);

    return Wrap(
      spacing: 8,
      runSpacing: 2,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (hasRating)
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.star_rounded, size: size, color: const Color(0xFFFFB300)),
              const SizedBox(width: 2),
              Text(
                rating!.toStringAsFixed(1),
                style: textStyle.copyWith(fontWeight: FontWeight.w700, color: const Color(0xFFFFB300)),
              ),
              Text(' ($ratingCount)', style: textStyle),
            ],
          )
        else
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.star_border_rounded, size: size, color: baseColor),
              const SizedBox(width: 2),
              Text(l.reputationNoRating, style: textStyle),
            ],
          ),
        if (successRate != null)
          Text(
            l.reputationSuccessRate(successRate!),
            style: textStyle.copyWith(
              fontWeight: FontWeight.w600,
              color: successRate! >= 90
                  ? const Color(0xFF4CAF50)
                  : successRate! >= 70
                      ? const Color(0xFFFFB300)
                      : const Color(0xFFE53935),
            ),
          ),
        if ((completedTrades ?? 0) > 0) Text(l.reputationCompletedTrades(completedTrades!), style: textStyle),
      ],
    );
  }
}
