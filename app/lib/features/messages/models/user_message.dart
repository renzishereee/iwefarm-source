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

DateTime _asDateTime(dynamic value) {
  if (value is String && value.isNotEmpty) {
    return DateTime.tryParse(value) ?? DateTime.now();
  }
  return DateTime.now();
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

List<String>? _asStringList(dynamic value) {
  if (value is! List) return null;
  return value.map((item) => item.toString()).toList();
}

class UserMessage {
  final int id;
  final int fromUserId;
  final int toUserId;
  final String? content;
  final List<String>? attachments;
  final bool read;
  final DateTime createdAt;
  final DateTime updatedAt;
  final MessageUser fromUser;
  final MessageUser toUser;

  UserMessage({
    required this.id,
    required this.fromUserId,
    required this.toUserId,
    this.content,
    this.attachments,
    required this.read,
    required this.createdAt,
    required this.updatedAt,
    required this.fromUser,
    required this.toUser,
  });

  factory UserMessage.fromJson(Map<String, dynamic> json) {
    return UserMessage(
      id: _asInt(json['id']),
      fromUserId: _asInt(json['from_user_id']),
      toUserId: _asInt(json['to_user_id']),
      content: json['content']?.toString(),
      attachments: _asStringList(json['attachments']),
      read: _asBool(json['read']),
      createdAt: _asDateTime(json['created_at']),
      updatedAt: _asDateTime(json['updated_at']),
      fromUser: MessageUser.fromJson(_asMap(json['fromUser'])),
      toUser: MessageUser.fromJson(_asMap(json['toUser'])),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'from_user_id': fromUserId,
      'to_user_id': toUserId,
      'content': content,
      'attachments': attachments,
      'read': read,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
      'fromUser': fromUser.toJson(),
      'toUser': toUser.toJson(),
    };
  }

  UserMessage copyWith({
    required int id,
    int? fromUserId,
    int? toUserId,
    String? content,
    List<String>? attachments,
    bool? read,
    DateTime? createdAt,
    DateTime? updatedAt,
    MessageUser? fromUser,
    MessageUser? toUser,
  }) {
    return UserMessage(
      id: id,
      fromUserId: fromUserId ?? this.fromUserId,
      toUserId: toUserId ?? this.toUserId,
      content: content ?? this.content,
      attachments: attachments ?? this.attachments,
      read: read ?? this.read,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      fromUser: fromUser ?? this.fromUser,
      toUser: toUser ?? this.toUser,
    );
  }
}

class MessageUser {
  final int id;
  final String fullName;
  final String? avatarUrl;
  final bool? isOnline;

  MessageUser({
    required this.id,
    required this.fullName,
    this.avatarUrl,
    this.isOnline,
  });

  factory MessageUser.fromJson(Map<String, dynamic> json) {
    return MessageUser(
      id: _asInt(json['id']),
      fullName: '${json['full_name'] ?? 'Unknown User'}',
      avatarUrl: json['avatar_url']?.toString(),
      isOnline: json['isOnline'] == null ? null : _asBool(json['isOnline']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'full_name': fullName,
      'avatar_url': avatarUrl,
      'isOnline': isOnline,
    };
  }

  MessageUser copyWith({
    int? id,
    String? fullName,
    String? avatarUrl,
    bool? isOnline,
  }) {
    return MessageUser(
      id: id ?? this.id,
      fullName: fullName ?? this.fullName,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      isOnline: isOnline ?? this.isOnline,
    );
  }
}
