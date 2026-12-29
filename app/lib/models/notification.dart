import 'dart:convert';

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

DateTime? _asNullableDateTime(dynamic value) {
  if (value is! String || value.isEmpty) return null;
  return DateTime.tryParse(value);
}

Map<String, dynamic>? _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  if (value is String && value.isNotEmpty) {
    try {
      final decoded = jsonDecode(value);
      if (decoded is Map) return Map<String, dynamic>.from(decoded);
    } catch (_) {
      return null;
    }
  }
  return null;
}

class Notification {
  final int id;
  final int userId;
  final String title;
  final String body;
  final String type;
  final Map<String, dynamic>? data;
  final String status;
  final String? fcmToken;
  final Map<String, dynamic>? fcmResponse;
  final bool isRead;
  final DateTime? readAt;
  final String? imageUrl;
  final String? actionUrl;
  final DateTime? scheduledAt;
  final DateTime? sentAt;
  final int retryCount;
  final String? errorMessage;
  final DateTime createdAt;
  final DateTime updatedAt;

  Notification({
    required this.id,
    required this.userId,
    required this.title,
    required this.body,
    required this.type,
    this.data,
    required this.status,
    this.fcmToken,
    this.fcmResponse,
    required this.isRead,
    this.readAt,
    this.imageUrl,
    this.actionUrl,
    this.scheduledAt,
    this.sentAt,
    required this.retryCount,
    this.errorMessage,
    required this.createdAt,
    required this.updatedAt,
  });

  factory Notification.fromJson(Map<String, dynamic> json) {
    return Notification(
      id: _asInt(json['id']),
      userId: _asInt(json['user_id']),
      title: '${json['title'] ?? ''}',
      body: '${json['body'] ?? ''}',
      type: '${json['type'] ?? ''}',
      data: _asMap(json['data']),
      status: '${json['status'] ?? ''}',
      fcmToken: json['fcm_token']?.toString(),
      fcmResponse: _asMap(json['fcm_response']),
      isRead: _asBool(json['is_read']),
      readAt: _asNullableDateTime(json['read_at']),
      imageUrl: json['image_url']?.toString(),
      actionUrl: json['action_url']?.toString(),
      scheduledAt: _asNullableDateTime(json['scheduled_at']),
      sentAt: _asNullableDateTime(json['sent_at']),
      retryCount: _asInt(json['retry_count']),
      errorMessage: json['error_message']?.toString(),
      createdAt: _asDateTime(json['created_at']),
      updatedAt: _asDateTime(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'title': title,
      'body': body,
      'type': type,
      'data': data,
      'status': status,
      'fcm_token': fcmToken,
      'fcm_response': fcmResponse,
      'is_read': isRead,
      'read_at': readAt?.toIso8601String(),
      'image_url': imageUrl,
      'action_url': actionUrl,
      'scheduled_at': scheduledAt?.toIso8601String(),
      'sent_at': sentAt?.toIso8601String(),
      'retry_count': retryCount,
      'error_message': errorMessage,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }
}
