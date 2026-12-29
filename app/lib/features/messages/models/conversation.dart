import 'user_message.dart';

class Conversation {
  final MessageUser otherUser;
  final UserMessage lastMessage;
  final int unreadCount;
  final bool isOnline;

  Conversation({
    required this.otherUser,
    required this.lastMessage,
    required this.unreadCount,
    this.isOnline = false,
  });

  factory Conversation.fromJson(Map<String, dynamic> json) {
    final userData = json['user'] ?? json['otherUser'] ?? {};
    final lastMessageData = json['lastMessage'] ?? {};
    
    return Conversation(
      otherUser: MessageUser.fromJson(userData),
      lastMessage: UserMessage.fromJson(lastMessageData),
      unreadCount: json['unreadCount'] ?? 0,
      isOnline: json['isOnline'] ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'otherUser': otherUser.toJson(),
      'lastMessage': lastMessage.toJson(),
      'unreadCount': unreadCount,
      'isOnline': isOnline,
    };
  }

  Conversation copyWith({
    MessageUser? otherUser,
    UserMessage? lastMessage,
    int? unreadCount,
    bool? isOnline,
  }) {
    return Conversation(
      otherUser: otherUser ?? this.otherUser,
      lastMessage: lastMessage ?? this.lastMessage,
      unreadCount: unreadCount ?? this.unreadCount,
      isOnline: isOnline ?? this.isOnline,
    );
  }
}