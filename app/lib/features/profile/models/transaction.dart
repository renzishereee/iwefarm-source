import 'package:iwefarm/core/theme/language_cubit.dart';

int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? 0;
  return 0;
}

double _asDouble(dynamic value) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? 0;
  return 0;
}

DateTime _asDateTime(dynamic value) {
  if (value is String && value.isNotEmpty) {
    return DateTime.tryParse(value) ?? DateTime.now();
  }
  return DateTime.now();
}

class Transaction {
  final int id;
  final int walletId;
  final String type;
  final double amount;
  final String fluctuationType;
  final String balanceAfter;
  final String status;
  final DateTime date;
  final String note;
  final String? noteEn;

  Transaction({
    required this.id,
    required this.walletId,
    required this.type,
    required this.amount,
    required this.fluctuationType,
    required this.balanceAfter,
    required this.status,
    required this.date,
    required this.note,
    this.noteEn,
  });

  factory Transaction.fromJson(Map<String, dynamic> json) {
    return Transaction(
      id: _asInt(json['id']),
      walletId: _asInt(json['wallet_id']),
      type: '${json['type'] ?? ''}',
      fluctuationType: '${json['fluctuation_type'] ?? ''}',
      balanceAfter: '${json['balance_after'] ?? '0'}',
      amount: _asDouble(json['amount']),
      status: '${json['status'] ?? ''}',
      date: _asDateTime(json['created_at']),
      note: '${json['note'] ?? ''}',
      noteEn: json['note_en']?.toString(),
    );
  }

  String get displayNote =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              noteEn != null &&
              noteEn!.trim().isNotEmpty)
          ? noteEn!
          : note;
}
