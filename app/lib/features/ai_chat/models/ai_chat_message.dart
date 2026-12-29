class AIChatMessage {
  final String id;
  final String role;
  final String content;
  final DateTime? createdAt;

  const AIChatMessage({
    required this.id,
    required this.role,
    required this.content,
    this.createdAt,
  });

  bool get isUser => role == 'user';

  factory AIChatMessage.localUser(String content) {
    return AIChatMessage(
      id: 'local-${DateTime.now().microsecondsSinceEpoch}',
      role: 'user',
      content: content,
      createdAt: DateTime.now(),
    );
  }

  factory AIChatMessage.fromJson(Map<String, dynamic> json) {
    final rawCreatedAt = json['created_at'] ?? json['createdAt'];

    return AIChatMessage(
      id: '${json['id'] ?? DateTime.now().microsecondsSinceEpoch}',
      role: '${json['role'] ?? 'assistant'}',
      content: '${json['content'] ?? ''}',
      createdAt:
          rawCreatedAt is String ? DateTime.tryParse(rawCreatedAt) : null,
    );
  }
}
