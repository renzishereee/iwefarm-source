import 'dart:developer';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/constants/api.dart';
import '../models/user_message.dart';
import '../models/conversation.dart';

class SocketService {
  static final SocketService _instance = SocketService._internal();
  factory SocketService() => _instance;
  SocketService._internal();

  IO.Socket? _socket;
  IO.Socket? _tradingSocket;
  bool _isConnected = false;
  String? _currentUserId;
  final Set<int> _contextConversationRooms = {};

  Function()? onConnected;
  Function()? onDisconnected;
  Function(UserMessage)? onNewMessage;
  Function(UserMessage)? onMessageUpdated;
  Function(String)? onMessageDeleted;
  Function(String, bool)? onUserTyping;
  Function(String)? onMessageRead;
  Function(String)? onUserOnline;
  Function(String)? onUserOffline;
  Function(dynamic)? onNotification;
  Function(List<Conversation>)? onConversationList;
  Function()? onConversationListUpdate;
  Function(String, bool)? onUserStatusUpdate;
  Function(List<UserMessage>)? onConversationMessages;
  Function(bool)? onMessageSent;
  Function(bool)? onMessageUpdatedSuccess;
  Function(bool)? onMessageDeletedSuccess;
  Function(Map<String, dynamic>)? onNewContextMessage;
  Function(List<Map<String, dynamic>>)? onContextMessages;
  Function(dynamic)? onTradingUpdated;
  Function(dynamic)? onSellerSellOrderUpdated;

  bool get isConnected => _isConnected;
  String? get currentUserId => _currentUserId;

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

  List<dynamic> _asList(dynamic value) => value is List ? value : const [];

  Future<void> connect(String userId) async {
    print('DEBUG: SocketService.connect called with userId: $userId');

    if (_isConnected && _currentUserId == userId) {
      print('DEBUG: Socket already connected for user: $userId');
      return;
    }

    await disconnect();

    try {
      final prefs = await SharedPreferences.getInstance();
      final token = prefs.getString('access_token');

      if (token == null) {
        print('DEBUG: No access token found');
        return;
      }

      print('DEBUG: Found access token, length: ${token.length}');
      _currentUserId = userId;

      final baseUrl = ApiEndpoints.socketUrl;
      print('DEBUG: Connecting to socket server: $baseUrl');

      _socket = IO.io(
        baseUrl,
        IO.OptionBuilder()
            .setTransports(['websocket', 'polling'])
            .enableAutoConnect()
            .enableReconnection()
            .setReconnectionAttempts(5)
            .setReconnectionDelay(1000)
            .setAuth({'token': token})
            .build(),
      );

      _setupEventHandlers();

      _socket!.connect();

      print('DEBUG: Socket connect() called, waiting for connection...');

      await Future.delayed(Duration(seconds: 2));
      print('DEBUG: After 2 second delay, isConnected: $_isConnected');
      try {
        final baseUrl = ApiEndpoints.socketUrl;
        _tradingSocket = IO.io(
          '$baseUrl/trading',
          IO.OptionBuilder()
              .setTransports(['websocket', 'polling'])
              .enableAutoConnect()
              .enableReconnection()
              .setReconnectionAttempts(5)
              .setReconnectionDelay(1000)
              .setAuth({'token': token})
              .build(),
        );

        _tradingSocket!.onConnect((_) {
          print('DEBUG: ✅ Trading namespace connected');
        });

        _tradingSocket!.onDisconnect((_) {
          print('DEBUG: ❌ Trading namespace disconnected');
        });

        _tradingSocket!.on('tradingUpdated', (data) {
          try {
            print('DEBUG: 🔔 Received tradingUpdated event: $data');
            onTradingUpdated?.call(data);
          } catch (e) {
            print('DEBUG: ❌ Error handling tradingUpdated: $e');
          }
        });

        _tradingSocket!.on('sellerSellOrderUpdated', (data) {
          try {
            print('DEBUG: 🔔 Received sellerSellOrderUpdated event: $data');
            onSellerSellOrderUpdated?.call(data);
          } catch (e) {
            print('DEBUG: ❌ Error handling sellerSellOrderUpdated: $e');
          }
        });

        _tradingSocket!.connect();
      } catch (e) {
        print('DEBUG: Error connecting trading namespace: $e');
      }
    } catch (e) {
      print('DEBUG: Error connecting socket: $e');
    }
  }

  void _setupEventHandlers() {
    if (_socket == null) return;

    _socket!.onConnect((_) {
      _isConnected = true;
      print('DEBUG: ✅ Socket connected successfully');
      log('Socket connected successfully');
      onConnected?.call();
      for (final conversationId in _contextConversationRooms) {
        _socket!.emit('joinConversationById', {
          'conversationId': conversationId,
        });
        _socket!.emit('getConversationMessagesById', {
          'conversationId': conversationId,
          'page': 1,
          'limit': 50,
        });
      }
    });

    _socket!.onDisconnect((_) {
      _isConnected = false;
      print('DEBUG: ❌ Socket disconnected');
      log('Socket disconnected');
      onDisconnected?.call();
    });

    _socket!.onConnectError((data) {
      _isConnected = false;
      print('DEBUG: ❌ Socket connection error: $data');
      log('Socket connection error: $data');
    });

    _socket!.onError((data) {
      print('DEBUG: ❌ Socket error: $data');
      log('Socket error: $data');
    });

    _socket!.on('newMessage', (data) {
      try {
        print('DEBUG: 📨 SocketService received newMessage event: $data');
        log('Received new message: $data');
        final message = UserMessage.fromJson(data['message']);
        print(
          'DEBUG: 📨 Parsed message ${message.id}, calling onNewMessage callback',
        );
        onNewMessage?.call(message);
      } catch (e) {
        print('DEBUG: ❌ Error parsing new message: $e');
        log('Error parsing new message: $e');
      }
    });

    _socket!.on('newConversationMessage', (data) {
      final payload = _asMap(data);
      final message = _asMap(payload['message']);
      if (message.isNotEmpty) onNewContextMessage?.call(message);
    });
    _socket!.on('conversationMessagesById', (data) {
      final payload = _asMap(data);
      final messages =
          _asList(payload['messages'])
              .whereType<Map>()
              .map((item) => Map<String, dynamic>.from(item))
              .toList();
      onContextMessages?.call(messages);
    });

    _socket!.on('messageUpdated', (data) {
      try {
        log('Received message update: $data');
        final message = UserMessage.fromJson(data['message']);
        onMessageUpdated?.call(message);
      } catch (e) {
        log('Error parsing updated message: $e');
      }
    });

    _socket!.on('messageDeleted', (data) {
      try {
        log('Received message deletion: $data');
        final messageId = data['messageId'].toString();
        onMessageDeleted?.call(messageId);
      } catch (e) {
        log('Error parsing deleted message: $e');
      }
    });

    _socket!.on('userOnline', (data) {
      try {
        final userId = data['userId'].toString();
        log('User online: $userId');
        onUserOnline?.call(userId);
      } catch (e) {
        log('Error parsing user online: $e');
      }
    });

    _socket!.on('userOffline', (data) {
      try {
        final userId = data['userId'].toString();
        log('User offline: $userId');
        onUserOffline?.call(userId);
      } catch (e) {
        log('Error parsing user offline: $e');
      }
    });

    _socket!.on('userTyping', (data) {
      try {
        final payload = _asMap(data);
        final userId = payload['userId'].toString();
        final isTyping = _asBool(payload['isTyping']);
        log('User typing: $userId - $isTyping');
        onUserTyping?.call(userId, isTyping);
      } catch (e) {
        log('Error parsing user typing: $e');
      }
    });

    _socket!.on('messageRead', (data) {
      try {
        final messageId = data['messageId'].toString();
        log('Message read: $messageId');
        onMessageRead?.call(messageId);
      } catch (e) {
        log('Error parsing message read: $e');
      }
    });

    _socket!.on('notification', (data) {
      try {
        log('Received notification: $data');
        onNotification?.call(data);
      } catch (e) {
        log('Error parsing notification: $e');
      }
    });

    _socket!.on('conversationList', (data) {
      try {
        final payload = _asMap(data);
        print('DEBUG: 📋 Received conversation list event: $data');
        log('Received conversation list: $data');
        if (_asBool(payload['success']) && payload['conversations'] != null) {
          final conversationsData = _asList(payload['conversations']);
          print('DEBUG: 📋 Parsing ${conversationsData.length} conversations');
          final conversations =
              conversationsData
                  .whereType<Map>()
                  .map(
                    (json) =>
                        Conversation.fromJson(Map<String, dynamic>.from(json)),
                  )
                  .toList();
          print(
            'DEBUG: 📋 Calling onConversationList callback with ${conversations.length} conversations',
          );
          onConversationList?.call(conversations);
        } else {
          print(
            'DEBUG: 📋 Invalid conversation list data: success=${payload['success']}, conversations=${payload['conversations']}',
          );
        }
      } catch (e) {
        print('DEBUG: ❌ Error parsing conversation list: $e');
        log('Error parsing conversation list: $e');
      }
    });

    _socket!.on('conversationListUpdate', (data) {
      try {
        log('Received conversation list update: $data');
        onConversationListUpdate?.call();
      } catch (e) {
        log('Error parsing conversation list update: $e');
      }
    });

    _socket!.on('userStatusUpdate', (data) {
      try {
        final payload = _asMap(data);
        final userId = payload['userId'].toString();
        final isOnline = _asBool(payload['isOnline']);
        log('User status update: $userId - $isOnline');
        onUserStatusUpdate?.call(userId, isOnline);
      } catch (e) {
        log('Error parsing user status update: $e');
      }
    });

    _socket!.on('conversationMessages', (data) {
      try {
        final payload = _asMap(data);
        print('DEBUG: 💬 Received conversation messages event: $data');
        log('Received conversation messages: $data');
        if (_asBool(payload['success']) && payload['messages'] != null) {
          final messagesData = _asList(payload['messages']);
          print('DEBUG: 💬 Parsing ${messagesData.length} messages');
          final messages =
              messagesData
                  .whereType<Map>()
                  .map(
                    (json) =>
                        UserMessage.fromJson(Map<String, dynamic>.from(json)),
                  )
                  .toList();
          print(
            'DEBUG: 💬 Calling onConversationMessages callback with ${messages.length} messages',
          );
          onConversationMessages?.call(messages);
        } else {
          print(
            'DEBUG: 💬 Invalid conversation messages data: success=${payload['success']}, messages=${payload['messages']}',
          );
        }
      } catch (e) {
        print('DEBUG: ❌ Error parsing conversation messages: $e');
        log('Error parsing conversation messages: $e');
      }
    });

    _socket!.on('conversationMessagesError', (data) {
      try {
        print('DEBUG: ❌ Received conversation messages error: $data');
        log('Conversation messages error: $data');
      } catch (e) {
        print('DEBUG: ❌ Error parsing conversation messages error: $e');
        log('Error parsing conversation messages error: $e');
      }
    });

    _socket!.on('messageSent', (data) {
      try {
        final success = _asBool(_asMap(data)['success']);
        log('Message sent response: $success');
        onMessageSent?.call(success);
      } catch (e) {
        log('Error parsing message sent response: $e');
      }
    });

    _socket!.on('messageUpdatedResponse', (data) {
      try {
        final success = _asBool(_asMap(data)['success']);
        log('Message updated response: $success');
        onMessageUpdatedSuccess?.call(success);
      } catch (e) {
        log('Error parsing message updated response: $e');
      }
    });

    _socket!.on('messageDeletedResponse', (data) {
      try {
        final success = _asBool(_asMap(data)['success']);
        log('Message deleted response: $success');
        onMessageDeletedSuccess?.call(success);
      } catch (e) {
        log('Error parsing message deleted response: $e');
      }
    });
  }

  void joinConversation(String otherUserId) {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot join conversation');
      return;
    }

    _socket!.emit('joinConversation', {'otherUserId': otherUserId});
    log('Joined conversation with user: $otherUserId');
  }

  void joinConversationById(int conversationId) {
    _contextConversationRooms.add(conversationId);
    if (!_isConnected || _socket == null) return;
    _socket!.emit('joinConversationById', {'conversationId': conversationId});
  }

  void leaveConversationById(int conversationId) {
    _contextConversationRooms.remove(conversationId);
    if (!_isConnected || _socket == null) return;
    _socket!.emit('leaveConversationById', {'conversationId': conversationId});
  }

  void getConversationMessagesById(
    int conversationId, {
    int page = 1,
    int limit = 50,
  }) {
    if (!_isConnected || _socket == null) return;
    _socket!.emit('getConversationMessagesById', {
      'conversationId': conversationId,
      'page': page,
      'limit': limit,
    });
  }

  void sendConversationMessage(int conversationId, String content) {
    if (!_isConnected || _socket == null || content.trim().isEmpty) return;
    _socket!.emit('sendConversationMessage', {
      'conversation_id': conversationId,
      'content': content.trim(),
    });
  }

  void leaveConversation(String otherUserId) {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot leave conversation');
      return;
    }

    _socket!.emit('leaveConversation', {'otherUserId': otherUserId});
    log('Left conversation with user: $otherUserId');
  }

  void sendTypingStatus(String otherUserId, bool isTyping) {
    if (!_isConnected || _socket == null) {
      return;
    }

    _socket!.emit('typing', {'otherUserId': otherUserId, 'isTyping': isTyping});
  }

  void markAsRead(String messageId, String otherUserId) {
    if (!_isConnected || _socket == null) {
      return;
    }

    _socket!.emit('markAsRead', {
      'messageId': messageId,
      'otherUserId': otherUserId,
    });
  }

  Future<List<Conversation>?> getConversationList() async {
    print('DEBUG: 📋 getConversationList called');
    print('DEBUG: 📋 Socket connected: $_isConnected');
    print('DEBUG: 📋 Socket object: ${_socket != null}');

    if (!_isConnected || _socket == null) {
      print('DEBUG: ❌ Socket not connected, cannot get conversation list');
      log('Socket not connected, cannot get conversation list');
      return null;
    }

    try {
      print('DEBUG: 📋 Emitting getConversationList event...');
      _socket!.emit('getConversationList');
      print('DEBUG: 📋 getConversationList event emitted successfully');
      log('Requested conversation list');
      return null;
    } catch (e) {
      print('DEBUG: ❌ Error getting conversation list: $e');
      log('Error getting conversation list: $e');
      return null;
    }
  }

  void requestConversationList() {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot request conversation list');
      return;
    }

    _socket!.emit('getConversationList');
    log('Requested conversation list');
  }

  Future<bool> sendMessage({
    required String toUserId,
    String? content,
    List<String>? attachments,
  }) async {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot send message');
      return false;
    }

    if (content == null && (attachments == null || attachments.isEmpty)) {
      log('Content or attachments are required');
      return false;
    }

    try {
      _socket!.emit('sendMessage', {
        'to_user_id': toUserId,
        'content': content,
        'attachments': attachments,
      });
      log('Message sent to user: $toUserId');
      return true;
    } catch (e) {
      log('Error sending message: $e');
      return false;
    }
  }

  Future<bool> updateMessage({
    required String messageId,
    required String content,
  }) async {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot update message');
      return false;
    }

    try {
      _socket!.emit('updateMessage', {
        'messageId': messageId,
        'content': content,
      });
      log('Message updated: $messageId');
      return true;
    } catch (e) {
      log('Error updating message: $e');
      return false;
    }
  }

  Future<bool> deleteMessage(String messageId) async {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot delete message');
      return false;
    }

    try {
      _socket!.emit('deleteMessage', {'messageId': messageId});
      log('Message deleted: $messageId');
      return true;
    } catch (e) {
      log('Error deleting message: $e');
      return false;
    }
  }

  Future<bool> getConversationMessages({
    required String otherUserId,
    int page = 1,
    int limit = 20,
  }) async {
    print('DEBUG: 💬 getConversationMessages called for user: $otherUserId');
    print('DEBUG: 💬 Socket connected: $_isConnected');

    if (!_isConnected || _socket == null) {
      print('DEBUG: ❌ Socket not connected, cannot get conversation messages');
      log('Socket not connected, cannot get conversation messages');
      return false;
    }

    try {
      print('DEBUG: 💬 Emitting getConversationMessages event...');
      _socket!.emit('getConversationMessages', {
        'otherUserId': otherUserId,
        'page': page,
        'limit': limit,
      });
      print('DEBUG: 💬 getConversationMessages event emitted successfully');
      log('Requested conversation messages for user: $otherUserId');
      return true;
    } catch (e) {
      print('DEBUG: ❌ Error getting conversation messages: $e');
      log('Error getting conversation messages: $e');
      return false;
    }
  }

  Future<bool> markMessagesAsRead(String otherUserId) async {
    if (!_isConnected || _socket == null) {
      log('Socket not connected, cannot mark messages as read');
      return false;
    }

    try {
      _socket!.emit('markMessagesAsRead', {'otherUserId': otherUserId});
      log('Marked messages as read for user: $otherUserId');
      return true;
    } catch (e) {
      log('Error marking messages as read: $e');
      return false;
    }
  }

  Future<void> disconnect() async {
    if (_socket != null) {
      _socket!.disconnect();
      _socket!.dispose();
      _socket = null;
    }
    if (_tradingSocket != null) {
      _tradingSocket!.disconnect();
      _tradingSocket!.dispose();
      _tradingSocket = null;
    }
    _isConnected = false;
    _currentUserId = null;
    _contextConversationRooms.clear();
    log('Socket disconnected and disposed');
  }

  void clearCallbacks() {
    onConnected = null;
    onDisconnected = null;
    onNewMessage = null;
    onMessageUpdated = null;
    onMessageDeleted = null;
    onUserTyping = null;
    onMessageRead = null;
    onUserOnline = null;
    onUserOffline = null;
    onNotification = null;
    onConversationList = null;
    onConversationListUpdate = null;
    onUserStatusUpdate = null;
    onConversationMessages = null;
    onMessageSent = null;
    onMessageUpdatedSuccess = null;
    onMessageDeletedSuccess = null;
    onNewContextMessage = null;
    onContextMessages = null;
    onTradingUpdated = null;
    onSellerSellOrderUpdated = null;
  }
}
