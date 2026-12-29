import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/ai_chat/models/ai_chat_message.dart';

class AIChatSendResult {
  final String sessionId;
  final AIChatMessage message;

  const AIChatSendResult({required this.sessionId, required this.message});
}

class AIChatHistoryResult {
  final String sessionId;
  final List<AIChatMessage> messages;

  const AIChatHistoryResult({required this.sessionId, required this.messages});
}

class AIChatService {
  static Future<AIChatSendResult> sendMessage({
    required String message,
    String? sessionId,
  }) async {
    final response = await ApiClient.post(
      '/ai-chat/message',
      authenticated: true,
      body: {
        'message': message,
        if (sessionId != null && sessionId.isNotEmpty) 'session_id': sessionId,
        'source': 'app',
      },
    );

    if (response.statusCode != 200) {
      throw Exception(
        ApiClient.messageFromResponse(
          response,
          fallback: 'Không thể gửi tin nhắn. Vui lòng thử lại.',
        ),
      );
    }

    final decoded = ApiClient.decodeObject(response);
    final data = decoded['data'];
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid AI chat response data');
    }

    final returnedSessionId = '${data['session_id'] ?? ''}';
    final rawMessage = data['message'];
    if (returnedSessionId.isEmpty || rawMessage is! Map<String, dynamic>) {
      throw const FormatException('Invalid AI chat message response');
    }

    return AIChatSendResult(
      sessionId: returnedSessionId,
      message: AIChatMessage.fromJson(rawMessage),
    );
  }

  static Future<AIChatHistoryResult> getSessionMessages(
    String sessionId,
  ) async {
    final response = await ApiClient.get(
      '/ai-chat/sessions/$sessionId/messages',
      authenticated: true,
    );

    if (response.statusCode != 200) {
      throw Exception(
        ApiClient.messageFromResponse(
          response,
          fallback: 'Không thể tải lịch sử chatbot.',
        ),
      );
    }

    final decoded = ApiClient.decodeObject(response);
    final data = decoded['data'];
    if (data is! Map<String, dynamic>) {
      throw const FormatException('Invalid AI chat history response data');
    }

    final rawMessages = data['messages'];
    final messages =
        rawMessages is List
            ? rawMessages
                .whereType<Map<String, dynamic>>()
                .map(AIChatMessage.fromJson)
                .where((message) => message.content.trim().isNotEmpty)
                .toList()
            : <AIChatMessage>[];

    return AIChatHistoryResult(sessionId: sessionId, messages: messages);
  }
}
