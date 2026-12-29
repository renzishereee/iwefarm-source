int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? 0;
  return 0;
}

DateTime _asDateTime(dynamic value) {
  if (value is String && value.isNotEmpty) {
    return DateTime.tryParse(value) ?? DateTime.now();
  }
  return DateTime.now();
}

String _formatVietnameseNumber(double value, {bool trimFraction = true}) {
  final hasFraction = (value - value.truncateToDouble()).abs() > 0.000001;
  var text = value.toStringAsFixed(hasFraction ? 2 : 0);
  if (trimFraction && text.contains('.')) {
    text = text
        .replaceFirst(RegExp(r'0+$'), '')
        .replaceFirst(RegExp(r'\.$'), '');
  }

  final parts = text.split('.');
  final whole = parts.first.replaceAllMapped(
    RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
    (Match m) => '${m[1]}.',
  );
  return parts.length > 1 ? '$whole,${parts[1]}' : whole;
}

class Wallet {
  final int id;
  final int userId;
  final String balance;
  final DateTime createdAt;
  final DateTime updatedAt;

  Wallet({
    required this.id,
    required this.userId,
    required this.balance,
    required this.createdAt,
    required this.updatedAt,
  });

  factory Wallet.fromJson(Map<String, dynamic> json) {
    return Wallet(
      id: _asInt(json['id']),
      userId: _asInt(json['user_id']),
      balance: json['balance']?.toString() ?? '0',
      createdAt: _asDateTime(json['created_at']),
      updatedAt: _asDateTime(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'balance': balance,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }

  double get balanceAsDouble {
    return double.tryParse(balance) ?? 0.0;
  }

  String get formattedBalance {
    final balanceValue = double.tryParse(balance) ?? 0.0;
    if (balanceValue >= 1000000) {
      return '${(balanceValue / 1000000).toStringAsFixed(1)}M';
    } else if (balanceValue >= 1000) {
      return '${(balanceValue / 1000).toStringAsFixed(0)}K';
    }
    return _formatVietnameseNumber(balanceValue);
  }

  String get fullFormattedBalance {
    final balanceValue = double.tryParse(balance) ?? 0.0;
    return '${_formatVietnameseNumber(balanceValue, trimFraction: false)} Đ';
  }
}
