int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? 0;
  return 0;
}

bool _asBool(dynamic value) {
  if (value is bool) return value;
  if (value is num) return value != 0;
  if (value is String) return value == 'true' || value == '1';
  return false;
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

class DownlineUser {
  final int id;
  final String fullName;
  final String? email;
  final String? phone;
  final String createdAt;
  final String? avatarUrl;
  final int rankId;
  final bool isActive;
  final int referredBy;
  final int level;

  DownlineUser({
    required this.id,
    required this.fullName,
    this.email,
    this.phone,
    required this.createdAt,
    this.avatarUrl,
    required this.rankId,
    required this.isActive,
    required this.referredBy,
    required this.level,
  });

  factory DownlineUser.fromJson(Map<String, dynamic> json) {
    return DownlineUser(
      id: _asInt(json['id']),
      fullName: '${json['full_name'] ?? ''}',
      email: json['email']?.toString(),
      phone: json['phone']?.toString(),
      createdAt: '${json['created_at'] ?? ''}',
      avatarUrl: json['avatar_url']?.toString(),
      rankId: _asInt(json['rank_id']),
      isActive: _asBool(json['is_active']),
      referredBy: _asInt(json['referred_by']),
      level: _asInt(json['level']),
    );
  }

  String get formattedCreatedAt {
    final date = DateTime.tryParse(createdAt);
    if (date == null) return createdAt;
    return '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
  }
}

class DownlineStatistics {
  final int totalDownline;
  final Map<String, int> byLevel;

  DownlineStatistics({required this.totalDownline, required this.byLevel});

  factory DownlineStatistics.fromJson(Map<String, dynamic> json) {
    final rawByLevel = json['by_level'];
    final byLevel = rawByLevel is Map ? rawByLevel : const {};
    return DownlineStatistics(
      totalDownline: _asInt(json['total_downline']),
      byLevel: byLevel.map(
        (key, value) => MapEntry(key.toString(), _asInt(value)),
      ),
    );
  }
}

class DownlineResponse {
  final bool success;
  final List<DownlineUser> downlineUsers;
  final DownlineStatistics statistics;

  DownlineResponse({
    required this.success,
    required this.downlineUsers,
    required this.statistics,
  });

  factory DownlineResponse.fromJson(Map<String, dynamic> json) {
    final data = _asMap(json['data']);
    final rawDownlineUsers = data['downline_users'];
    return DownlineResponse(
      success: _asBool(json['success']),
      downlineUsers:
          (rawDownlineUsers is List ? rawDownlineUsers : const [])
              .whereType<Map>()
              .map(
                (item) =>
                    DownlineUser.fromJson(Map<String, dynamic>.from(item)),
              )
              .toList(),
      statistics: DownlineStatistics.fromJson(_asMap(data['statistics'])),
    );
  }
}
