import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../services/conversation_service.dart';
import '../../services/socket_service.dart';

class ContextConversationPage extends StatefulWidget {
  const ContextConversationPage({super.key, required this.conversation});
  final Map<String, dynamic> conversation;

  @override
  State<ContextConversationPage> createState() =>
      _ContextConversationPageState();
}

class _ContextConversationPageState extends State<ContextConversationPage> {
  final _socket = SocketService();
  final _controller = TextEditingController();
  final List<Map<String, dynamic>> _messages = [];
  String? _myId;

  int get _conversationId => int.parse(widget.conversation['id'].toString());

  @override
  void initState() {
    super.initState();
    _initialize();
  }

  Future<void> _initialize() async {
    final prefs = await SharedPreferences.getInstance();
    _myId = prefs.getString('user_id');
    if (_myId == null) return;
    _socket.onContextMessages = (messages) {
      if (mounted) {
        setState(
          () =>
              _messages
                ..clear()
                ..addAll(messages),
        );
      }
    };
    _socket.onNewContextMessage = (message) {
      if (mounted &&
          int.tryParse(message['conversation_id']?.toString() ?? '') ==
              _conversationId) {
        setState(() {
          if (!_messages.any(
            (item) => item['id'].toString() == message['id'].toString(),
          )) {
            _messages.add(message);
          }
        });
        ConversationService.markRead(_conversationId);
      }
    };
    await _socket.connect(_myId!);
    _socket.joinConversationById(_conversationId);
    _socket.getConversationMessagesById(_conversationId);
    ConversationService.markRead(_conversationId);
  }

  @override
  void dispose() {
    _socket.leaveConversationById(_conversationId);
    _socket.onContextMessages = null;
    _socket.onNewContextMessage = null;
    _controller.dispose();
    super.dispose();
  }

  void _send() {
    final value = _controller.text.trim();
    if (value.isEmpty) return;
    _socket.sendConversationMessage(_conversationId, value);
    _controller.clear();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.conversation['title']?.toString() ?? 'Hội thoại'),
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: _messages.length,
              itemBuilder: (context, index) {
                final message = _messages[index];
                final mine = message['from_user_id']?.toString() == _myId;
                final sender =
                    message['fromUser'] is Map
                        ? message['fromUser']['full_name']?.toString()
                        : null;
                return Align(
                  alignment:
                      mine ? Alignment.centerRight : Alignment.centerLeft,
                  child: Container(
                    margin: const EdgeInsets.symmetric(vertical: 4),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color:
                          mine ? Colors.green.shade100 : Colors.grey.shade200,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (!mine && sender != null)
                          Text(
                            sender,
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        Text(message['content']?.toString() ?? 'Tệp đính kèm'),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _controller,
                      decoration: const InputDecoration(
                        hintText: 'Nhập tin nhắn...',
                      ),
                    ),
                  ),
                  IconButton(onPressed: _send, icon: const Icon(Icons.send)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
