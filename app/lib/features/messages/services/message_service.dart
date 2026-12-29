import 'dart:async';
import 'package:http/http.dart' as http;
import '../models/pagination_info.dart';
import 'package:iwefarm/core/core.dart';
import '../models/user_message.dart';
import 'socket_service.dart';

const Duration _kTimeout = Duration(seconds: 20);

class MessageService {
  static Future<Map<String, dynamic>> findUserByEmail(String email) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final url =
          '${ApiEndpoints.findTransferedUser}${Uri.encodeQueryComponent(email)}';

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          return data['data'];
        }
        throw Exception('User not found');
      } else if (response.statusCode == 404) {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không tìm thấy người dùng với email này',
          ),
        );
      } else {
        log('Find user failed: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Lỗi tìm kiếm người dùng',
          ),
        );
      }
    } catch (e) {
      log('Error finding user: $e', 'error');
      rethrow;
    }
  }

  static Future<List<MessageUser>> getSupportContacts() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.get(
        Uri.parse(ApiEndpoints.supportContacts),
        headers: headers,
      ).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true) {
          final responseData = data['data'];
          final rawContacts =
              responseData is Map<String, dynamic>
                  ? responseData['contacts']
                  : null;
          final contacts = rawContacts is List ? rawContacts : <dynamic>[];
          return contacts
              .whereType<Map>()
              .map(
                (item) => MessageUser.fromJson(Map<String, dynamic>.from(item)),
              )
              .where((user) => user.id != 0)
              .toList();
        }
      }
      return [];
    } catch (e) {
      log('Error loading support contacts: $e', 'error');
      return [];
    }
  }

  static Future<Map<String, dynamic>> sendMessage({
    required String toUserId,
    String? content,
    List<String>? attachments,
  }) async {
    try {
      final socketService = SocketService();
      final success = await socketService.sendMessage(
        toUserId: toUserId,
        content: content,
        attachments: attachments,
      );

      return {
        'success': success,
        'message':
            success ? 'Message sent successfully' : 'Failed to send message',
      };
    } catch (e) {
      log('Error sending message: $e', 'error');
      return {'success': false, 'message': 'Error sending message: $e'};
    }
  }

  static Future<Map<String, dynamic>> getConversations({
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final socketService = SocketService();
      final conversations = await socketService.getConversationList();

      if (conversations != null) {
        return {
          'success': true,
          'data': {
            'conversations': conversations,
            'pagination': PaginationInfo(
              currentPage: page,
              totalPages: 1,
              totalItems: conversations.length,
              hasNextPage: false,
              hasPrevPage: false,
              itemsPerPage: limit,
            ),
          },
        };
      } else {
        return {
          'success': false,
          'message':
              'Socket connection not available. Please check your internet connection.',
        };
      }
    } catch (e) {
      log('Error getting conversations: $e', 'error');
      return {'success': false, 'message': 'Error getting conversations: $e'};
    }
  }

  static Future<Map<String, dynamic>> getConversation(
    String otherUserId, {
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final socketService = SocketService();
      final success = await socketService.getConversationMessages(
        otherUserId: otherUserId,
        page: page,
        limit: limit,
      );

      if (success) {
        return {
          'success': true,
          'message': 'Conversation messages requested via socket',
        };
      } else {
        return {
          'success': false,
          'message':
              'Socket connection not available. Please check your internet connection.',
        };
      }
    } catch (e) {
      log('Error getting conversation: $e', 'error');
      return {'success': false, 'message': 'Error getting conversation: $e'};
    }
  }

  static Future<Map<String, dynamic>> updateMessage(
    String messageId, {
    String? content,
    List<String>? attachments,
  }) async {
    try {
      final socketService = SocketService();
      final success = await socketService.updateMessage(
        messageId: messageId,
        content: content ?? '',
      );

      return {
        'success': success,
        'message':
            success
                ? 'Message updated successfully'
                : 'Failed to update message',
      };
    } catch (e) {
      log('Error updating message: $e', 'error');
      return {'success': false, 'message': 'Error updating message: $e'};
    }
  }

  static Future<Map<String, dynamic>> deleteMessage(String messageId) async {
    try {
      final socketService = SocketService();
      final success = await socketService.deleteMessage(messageId);

      return {
        'success': success,
        'message':
            success
                ? 'Message deleted successfully'
                : 'Failed to delete message',
      };
    } catch (e) {
      log('Error deleting message: $e', 'error');
      return {'success': false, 'message': 'Error deleting message: $e'};
    }
  }

  static Future<Map<String, dynamic>> markMessagesAsRead(
    String otherUserId,
  ) async {
    try {
      final socketService = SocketService();
      final success = await socketService.markMessagesAsRead(otherUserId);

      return {
        'success': success,
        'message':
            success
                ? 'Messages marked as read successfully'
                : 'Failed to mark messages as read',
      };
    } catch (e) {
      log('Error marking messages as read: $e', 'error');
      return {
        'success': false,
        'message': 'Error marking messages as read: $e',
      };
    }
  }

  static Future<Map<String, dynamic>> searchMessages({
    required String query,
    String? otherUserId,
    int page = 1,
    int limit = 20,
  }) async {
    try {
      return {
        'success': false,
        'message':
            'Message search not yet implemented with socket. Feature coming soon.',
      };
    } catch (e) {
      log('Error searching messages: $e', 'error');
      return {'success': false, 'message': 'Error searching messages: $e'};
    }
  }

  static Future<Map<String, dynamic>> getOnlineUsers() async {
    try {
      final response = await http.get(
        Uri.parse(ApiEndpoints.onlineUsers),
        headers: await ApiEndpoints.authHeaders(),
      ).timeout(_kTimeout);

      final data = ApiResponseUtils.tryDecodeMap(response);

      if (response.statusCode == 200 && data['success'] == true) {
        final responseData = data['data'];
        final rawUsers =
            responseData is Map<String, dynamic>
                ? responseData['onlineUsers']
                : null;
        final users = rawUsers is List ? rawUsers : <dynamic>[];

        final onlineUsers =
            users
                .whereType<Map>()
                .map(
                  (user) => MessageUser.fromJson(
                    {...Map<String, dynamic>.from(user), 'isOnline': true},
                  ),
                )
                .toList();

        return {
          'success': true,
          'data': {'onlineUsers': onlineUsers, 'count': onlineUsers.length},
          'message': 'Online users retrieved successfully.',
        };
      } else {
        return {
          'success': false,
          'message': ApiResponseUtils.message(
            response,
            fallback: 'Failed to get online users',
          ),
        };
      }
    } catch (e) {
      log('Error getting online users: $e', 'error');
      return {'success': false, 'message': 'Error getting online users: $e'};
    }
  }
}
