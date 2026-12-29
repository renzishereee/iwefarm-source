import 'dart:async';
import 'dart:developer';
import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../models/user_message.dart';
import '../../models/pagination_info.dart';
import '../../services/message_service.dart';
import '../../services/socket_service.dart';
import '../widgets/message_item.dart';
import '../widgets/typing_indicator.dart';

class ChatPage extends StatefulWidget {
  final MessageUser otherUser;
  final VoidCallback? onMessageSent;

  const ChatPage({super.key, required this.otherUser, this.onMessageSent});

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  final List<UserMessage> _messages = [];
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final SocketService _socketService = SocketService();

  bool _isLoading = false;
  bool _isLoadingMore = false;
  bool _isSending = false;
  bool _isTyping = false;
  bool _otherUserTyping = false;
  String? _error;
  String? _currentUserId;
  PaginationInfo? _paginationInfo;
  Timer? _typingTimer;

  @override
  void initState() {
    super.initState();
    _initializeChat();
    _setupScrollController();
    _setupSocketEvents();
    _setupTextFieldListener();
  }

  Future<void> _initializeChat() async {
    final prefs = await SharedPreferences.getInstance();
    _currentUserId = prefs.getString('user_id');

    if (_currentUserId != null) {
      await _socketService.connect(_currentUserId!);
      _socketService.joinConversation(widget.otherUser.id.toString());
      await _loadMessages();
      await _markMessagesAsRead();
    }
  }

  void _setupScrollController() {
    _scrollController.addListener(() {
      if (_scrollController.position.pixels >=
          _scrollController.position.maxScrollExtent * 0.9) {
        _loadMoreMessages();
      }
    });
  }

  void _setupSocketEvents() {
    _socketService.onNewMessage = (UserMessage message) {
      print(
        'DEBUG: 📨 Received new message event: ${message.id} - ${message.content}',
      );
      print('DEBUG: 📨 From: ${message.fromUserId}, To: ${message.toUserId}');
      print(
        'DEBUG: 📨 Is for this conversation: ${_isMessageForThisConversation(message)}',
      );

      if (_isMessageForThisConversation(message)) {
        _addNewMessage(message);
        if (message.fromUserId.toString() != _currentUserId) {
          _markMessagesAsRead();
        }
      }
    };

    _socketService.onMessageUpdated = (UserMessage message) {
      if (_isMessageForThisConversation(message)) {
        _updateMessage(message);
      }
    };

    _socketService.onMessageDeleted = (String messageId) {
      _removeMessage(messageId);
    };

    _socketService.onUserTyping = (String userId, bool isTyping) {
      if (userId == widget.otherUser.id.toString()) {
        setState(() {
          _otherUserTyping = isTyping;
        });
      }
    };

    _socketService.onConversationMessages = (List<UserMessage> messages) {
      print('DEBUG: 💬 Received ${messages.length} messages from socket');
      if (!mounted) return;

      setState(() {
        _messages.clear();
        _messages.addAll(messages.reversed);
        _isLoading = false;
        _error = null;
      });

      _scrollToBottom();
      print('DEBUG: 💬 Updated UI with messages, scrolling to bottom');
    };

    _socketService.onUserOnline = (String userId) {
      if (userId == widget.otherUser.id.toString()) {
        setState(() {
          widget.otherUser.copyWith(isOnline: true);
        });
      }
    };

    _socketService.onUserOffline = (String userId) {
      if (userId == widget.otherUser.id.toString()) {
        setState(() {
          widget.otherUser.copyWith(isOnline: false);
        });
      }
    };
  }

  void _setupTextFieldListener() {
    _textController.addListener(() {
      final text = _textController.text.trim();
      final wasTyping = _isTyping;
      final nowTyping = text.isNotEmpty;

      if (wasTyping != nowTyping) {
        setState(() {
          _isTyping = nowTyping;
        });
        _socketService.sendTypingStatus(
          widget.otherUser.id.toString(),
          nowTyping,
        );
      }

      _typingTimer?.cancel();
      if (nowTyping) {
        _typingTimer = Timer(const Duration(seconds: 2), () {
          if (mounted) {
            setState(() {
              _isTyping = false;
            });
            _socketService.sendTypingStatus(
              widget.otherUser.id.toString(),
              false,
            );
          }
        });
      }
    });
  }

  bool _isMessageForThisConversation(UserMessage message) {
    return (message.fromUserId.toString() == _currentUserId &&
            message.toUserId.toString() == widget.otherUser.id.toString()) ||
        (message.fromUserId.toString() == widget.otherUser.id.toString() &&
            message.toUserId.toString() == _currentUserId);
  }

  void _addNewMessage(UserMessage message) {
    if (!mounted) return;

    final existingIndex = _messages.indexWhere((m) => m.id == message.id);
    if (existingIndex >= 0) {
      print(
        'DEBUG: 🔄 Message ${message.id} already exists, skipping duplicate',
      );
      return;
    }

    print('DEBUG: ➕ Adding new message ${message.id}: ${message.content}');
    setState(() {
      _messages.insert(0, message);
    });

    if (_scrollController.hasClients &&
        _scrollController.position.pixels <= 100) {
      _scrollToBottom();
    }
  }

  void _updateMessage(UserMessage message) {
    if (!mounted) return;

    setState(() {
      final index = _messages.indexWhere((m) => m.id == message.id);
      if (index >= 0) {
        _messages[index] = message;
      }
    });
  }

  void _removeMessage(String messageId) {
    if (!mounted) return;

    setState(() {
      _messages.removeWhere((m) => m.id.toString() == messageId);
    });
  }

  Future<void> _loadMessages() async {
    if (_isLoading) return;

    print('DEBUG: 💬 Loading messages for user ${widget.otherUser.id}');
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      if (_socketService.isConnected) {
        print('DEBUG: 💬 Socket connected, requesting messages via socket...');
        final success = await _socketService.getConversationMessages(
          otherUserId: widget.otherUser.id.toString(),
          page: 1,
          limit: 50,
        );

        if (!success) {
          print('DEBUG: 💬 Failed to request messages via socket');
          setState(() {
            _error = 'Failed to load messages. Socket not connected.';
            _isLoading = false;
          });
        } else {
          print(
            'DEBUG: 💬 Messages requested via socket, waiting for response...',
          );
          Timer(Duration(seconds: 10), () {
            if (_isLoading && mounted) {
              print('DEBUG: 💬 Socket response timeout');
              setState(() {
                _error = 'Timeout loading messages. Please try again.';
                _isLoading = false;
              });
            }
          });
        }
      } else {
        print('DEBUG: 💬 Socket not connected');
        setState(() {
          _error =
              'Not connected to chat server. Please check your connection.';
          _isLoading = false;
        });
      }
    } catch (e) {
      print('DEBUG: 💬 Exception loading messages: $e');
      if (!mounted) return;
      setState(() {
        _error = AppLocalizations.of(context)!.chatPageErrorLoadMessages;
      });
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _loadMoreMessages() async {
    if (_isLoadingMore ||
        _paginationInfo == null ||
        !_paginationInfo!.hasNextPage)
      return;

    setState(() {
      _isLoadingMore = true;
    });

    try {
      final result = await MessageService.getConversation(
        widget.otherUser.id.toString(),
        page: _paginationInfo!.currentPage + 1,
        limit: 20,
      );

      if (!mounted) return;

      if (result['success']) {
        final data = result['data'];
        final rawMessages = data is Map ? data['messages'] : null;
        final messages =
            rawMessages is List
                ? rawMessages.whereType<UserMessage>().toList()
                : <UserMessage>[];
        final pagination =
            data is Map && data['pagination'] is PaginationInfo
                ? data['pagination'] as PaginationInfo
                : _paginationInfo;

        if (pagination == null) return;

        setState(() {
          _messages.addAll(messages.reversed);
          _paginationInfo = pagination;
        });
      }
    } catch (e) {
      log('Error loading more messages: $e');
    } finally {
      if (mounted) {
        setState(() {
          _isLoadingMore = false;
        });
      }
    }
  }

  Future<void> _sendMessage() async {
    final text = _textController.text.trim();
    if (text.isEmpty || _isSending) return;

    setState(() {
      _isSending = true;
      _isTyping = false;
    });

    _socketService.sendTypingStatus(widget.otherUser.id.toString(), false);
    _textController.clear();

    try {
      final result = await MessageService.sendMessage(
        toUserId: widget.otherUser.id.toString(),
        content: text,
      );

      if (result['success']) {
        widget.onMessageSent?.call();
        _scrollToBottom();
      } else {
        _showErrorSnackBar(result['message']);
        _textController.text = text;
      }
    } catch (e) {
      _showErrorSnackBar(AppLocalizations.of(context)!.chatPageErrorSendMessage);
      _textController.text = text;
    } finally {
      if (mounted) {
        setState(() {
          _isSending = false;
        });
      }
    }
  }

  Future<void> _markMessagesAsRead() async {
    try {
      await MessageService.markMessagesAsRead(widget.otherUser.id.toString());
    } catch (e) {
      log('Error marking messages as read: $e');
    }
  }

  void _scrollToBottom() {
    if (_scrollController.hasClients) {
      _scrollController.animateTo(
        0,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
      );
    }
  }

  void _showErrorSnackBar(String message) {
    if (!mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.red[600]),
    );
  }

  Future<void> _deleteMessage(UserMessage message) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            title: Text(AppLocalizations.of(context)!.chatPageDeleteMessageTitle),
            content: Text(AppLocalizations.of(context)!.chatPageDeleteMessageContent),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: Text(AppLocalizations.of(context)!.chatPageCancel),
              ),
              TextButton(
                onPressed: () => Navigator.of(context).pop(true),
                style: TextButton.styleFrom(foregroundColor: Colors.red),
                child: Text(AppLocalizations.of(context)!.chatPageDelete),
              ),
            ],
          ),
    );

    if (confirmed == true) {
      try {
        final result = await MessageService.deleteMessage(
          message.id.toString(),
        );
        if (!result['success']) {
          _showErrorSnackBar(result['message']);
        }
      } catch (e) {
        _showErrorSnackBar(AppLocalizations.of(context)!.chatPageErrorDeleteMessage);
      }
    }
  }

  @override
  void dispose() {
    _textController.dispose();
    _scrollController.dispose();
    _typingTimer?.cancel();
    _socketService.leaveConversation(widget.otherUser.id.toString());

    _socketService.onNewMessage = null;
    _socketService.onMessageUpdated = null;
    _socketService.onMessageDeleted = null;
    _socketService.onUserTyping = null;
    _socketService.onConversationMessages = null;

    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: _buildAppBar(),
      body: Column(
        children: [
          Expanded(child: _buildMessagesList()),
          if (_otherUserTyping) const TypingIndicator(),
          _buildInputArea(),
        ],
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    return AppBar(
      backgroundColor: Colors.green[700],
      foregroundColor: Colors.white,
      title: Row(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: Colors.white,
            backgroundImage:
                widget.otherUser.avatarUrl != null &&
                        widget.otherUser.avatarUrl!.isNotEmpty
                    ? NetworkImage('${widget.otherUser.avatarUrl}')
                    : null,
            child:
                widget.otherUser.avatarUrl == null ||
                        widget.otherUser.avatarUrl!.isEmpty
                    ? Text(
                      widget.otherUser.fullName.isNotEmpty
                          ? widget.otherUser.fullName[0].toUpperCase()
                          : '?',
                      style: TextStyle(
                        color: Colors.green[700],
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                      ),
                    )
                    : null,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.otherUser.fullName,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                if (widget.otherUser.isOnline == true)
                  Text(
                    AppLocalizations.of(context)!.chatPageOnlineStatus,
                    style: const TextStyle(fontSize: 12, color: Colors.white70),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMessagesList() {
    if (_isLoading && _messages.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
        ),
      );
    }

    if (_error != null && _messages.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.error_outline, size: 64, color: Colors.red[300]),
            const SizedBox(height: 16),
            Text(
              _error!,
              style: TextStyle(color: Colors.red[700], fontSize: 16),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _loadMessages,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green[700],
                foregroundColor: Colors.white,
              ),
              child: Text(AppLocalizations.of(context)!.chatPageRetry),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      controller: _scrollController,
      reverse: true,
      itemCount: _messages.length + (_isLoadingMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index == _messages.length) {
          return const Padding(
            padding: EdgeInsets.all(16.0),
            child: Center(
              child: CircularProgressIndicator(
                valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
              ),
            ),
          );
        }

        final message = _messages[index];
        final isMe = message.fromUserId.toString() == _currentUserId;

        return MessageItem(
          message: message,
          isMe: isMe,
          onDelete: isMe ? () => _deleteMessage(message) : null,
        );
      },
    );
  }

  Widget _buildInputArea() {
    return Container(
      padding: const EdgeInsets.all(8.0),
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: Colors.grey[200]!)),
      ),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: _textController,
              decoration: InputDecoration(
                hintText: AppLocalizations.of(context)!.chatPageInputHint,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(20),
                  borderSide: BorderSide(color: Colors.grey[300]!),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(20),
                  borderSide: BorderSide(color: Colors.grey[300]!),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(20),
                  borderSide: BorderSide(color: Colors.green[700]!),
                ),
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
              ),
              maxLines: null,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => _sendMessage(),
            ),
          ),
          const SizedBox(width: 8),
          Material(
            color: Colors.green[700],
            borderRadius: BorderRadius.circular(20),
            child: InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: _isSending ? null : _sendMessage,
              child: Container(
                width: 40,
                height: 40,
                alignment: Alignment.center,
                child:
                    _isSending
                        ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation<Color>(
                              Colors.white,
                            ),
                          ),
                        )
                        : const Icon(Icons.send, color: Colors.white, size: 20),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
