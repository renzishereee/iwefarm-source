import 'dart:async';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../models/conversation.dart';
import '../../models/pagination_info.dart';
import '../../models/user_message.dart';
import '../../services/message_service.dart';
import '../../services/socket_service.dart';
import '../widgets/conversation_item.dart';
import '../widgets/empty_conversations_widget.dart';
import '../widgets/search_user_dialog.dart';
import 'chat_page.dart';
import 'context_conversation_page.dart';
import '../../services/conversation_service.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class ConversationsPage extends StatefulWidget {
  const ConversationsPage({super.key});

  @override
  State<ConversationsPage> createState() => _ConversationsPageState();
}

class _ConversationsPageState extends State<ConversationsPage> {
  final List<Conversation> _conversations = [];
  final List<MessageUser> _supportContacts = [];
  final List<Map<String, dynamic>> _contextConversations = [];
  final ScrollController _scrollController = ScrollController();
  final SocketService _socketService = SocketService();

  bool _isLoading = false;
  bool _isLoadingMore = false;
  String? _error;
  PaginationInfo? _paginationInfo;
  String? _currentUserId;

  @override
  void initState() {
    super.initState();
    _initializeConversations();
    _setupScrollController();
    _setupSocketEvents();
  }

  Future<void> _initializeConversations() async {
    print('DEBUG: Initializing conversations...');
    final prefs = await SharedPreferences.getInstance();
    _currentUserId = prefs.getString('user_id');

    print('DEBUG: Current user ID: $_currentUserId');

    if (_currentUserId != null) {
      print('DEBUG: Connecting to socket...');
      _loadSupportContacts();
      _loadContextConversations();
      await _socketService.connect(_currentUserId!);

      if (_socketService.isConnected) {
        print(
          'DEBUG: Socket already connected, loading conversations immediately...',
        );
        _loadConversations();
      } else {
        print(
          'DEBUG: Socket not connected yet, waiting for onConnected callback...',
        );
      }
    } else {
      print('DEBUG: No user ID found');
      setState(() {
        _isLoading = false;
        _error = 'User not logged in';
      });
    }
  }

  Future<void> _loadSupportContacts() async {
    final contacts = await MessageService.getSupportContacts();
    if (!mounted) return;
    setState(() {
      _supportContacts
        ..clear()
        ..addAll(contacts);
    });
  }

  Future<void> _loadContextConversations() async {
    final rows = await ConversationService.list();
    if (!rows.any((conversation) => conversation['type'] == 'support')) {
      final support = await ConversationService.createSupport();
      if (support != null) rows.insert(0, support);
    }
    if (!mounted) return;
    setState(
      () =>
          _contextConversations
            ..clear()
            ..addAll(rows),
    );
  }

  void _setupScrollController() {
    _scrollController.addListener(() {
      if (_scrollController.position.pixels >=
          _scrollController.position.maxScrollExtent * 0.8) {
        _loadMoreConversations();
      }
    });
  }

  void _setupSocketEvents() {
    _socketService.onConnected = () {
      print('DEBUG: 🔗 Socket connected callback fired');
      if (mounted && _conversations.isEmpty) {
        print('DEBUG: 🔗 Loading conversations from onConnected callback...');
        _loadConversations();
      } else {
        print('DEBUG: 🔗 Conversations already loaded, skipping...');
      }
    };

    _socketService.onDisconnected = () {
      print('DEBUG: 🔌 Socket disconnected');
      if (mounted) {
        setState(() {
          _error = 'Connection lost. Trying to reconnect...';
        });
      }
    };

    _socketService.onNewMessage = (UserMessage message) {
      _updateConversationWithNewMessage(message);
    };

    _socketService.onMessageUpdated = (UserMessage message) {
      _updateConversationWithUpdatedMessage(message);
    };

    _socketService.onUserOnline = (String userId) {
      _updateUserOnlineStatus(userId, true);
    };

    _socketService.onUserOffline = (String userId) {
      _updateUserOnlineStatus(userId, false);
    };

    _socketService.onConversationList = (List<Conversation> conversations) {
      print(
        'DEBUG: Received ${conversations.length} conversations from socket',
      );
      if (!mounted) return;

      if (conversations.isNotEmpty || _conversations.isEmpty) {
        setState(() {
          _conversations.clear();
          _conversations.addAll(conversations);
          _isLoading = false;
          _error = null;
        });
        print(
          'DEBUG: Updated UI with ${conversations.length} conversations from socket',
        );
      } else {
        print(
          'DEBUG: Socket returned empty list, keeping existing conversations',
        );
      }
    };

    _socketService.onConversationListUpdate = () {
      _socketService.requestConversationList();
    };
    _setupContextSocketEvent();

    _socketService.onUserStatusUpdate = (String userId, bool isOnline) {
      _updateUserOnlineStatus(userId, isOnline);
    };
  }

  void _setupContextSocketEvent() {
    _socketService.onNewContextMessage = (_) {
      _loadContextConversations();
    };
  }

  void _updateConversationWithNewMessage(UserMessage message) {
    if (!mounted) return;

    setState(() {
      final otherUserId =
          message.fromUserId.toString() == _currentUserId
              ? message.toUserId.toString()
              : message.fromUserId.toString();

      final existingIndex = _conversations.indexWhere(
        (conv) => conv.otherUser.id.toString() == otherUserId,
      );

      if (existingIndex >= 0) {
        final existing = _conversations[existingIndex];
        final updatedConversation = existing.copyWith(
          lastMessage: message,
          unreadCount:
              message.fromUserId.toString() != _currentUserId
                  ? existing.unreadCount + 1
                  : existing.unreadCount,
        );

        _conversations.removeAt(existingIndex);
        _conversations.insert(0, updatedConversation);
      } else {
        final otherUser =
            message.fromUserId.toString() == _currentUserId
                ? message.toUser
                : message.fromUser;

        final newConversation = Conversation(
          otherUser: otherUser,
          lastMessage: message,
          unreadCount: message.fromUserId.toString() != _currentUserId ? 1 : 0,
          isOnline: false,
        );

        _conversations.insert(0, newConversation);
      }
    });
  }

  void _updateConversationWithUpdatedMessage(UserMessage message) {
    if (!mounted) return;

    setState(() {
      final conversationIndex = _conversations.indexWhere(
        (conv) => conv.lastMessage.id == message.id,
      );

      if (conversationIndex >= 0) {
        final existing = _conversations[conversationIndex];
        final updatedConversation = existing.copyWith(lastMessage: message);
        _conversations[conversationIndex] = updatedConversation;
      }
    });
  }

  void _updateUserOnlineStatus(String userId, bool isOnline) {
    if (!mounted) return;

    setState(() {
      final conversationIndex = _conversations.indexWhere(
        (conv) => conv.otherUser.id.toString() == userId,
      );

      if (conversationIndex >= 0) {
        final existing = _conversations[conversationIndex];
        final updatedConversation = existing.copyWith(isOnline: isOnline);
        _conversations[conversationIndex] = updatedConversation;
      }
    });
  }

  Future<void> _loadConversations() async {
    if (_isLoading) return;

    print('DEBUG: Starting _loadConversations');
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      print('DEBUG: Loading conversations from API...');
      final result = await MessageService.getConversations(page: 1, limit: 20);

      if (!mounted) return;

      if (result['success']) {
        final data = result['data'];
        final rawConversationsValue =
            data is Map ? data['conversations'] : null;
        final rawConversations =
            rawConversationsValue is List ? rawConversationsValue : const [];
        print(
          'DEBUG: API successful, got ${rawConversations.length} conversations',
        );
        final conversations = rawConversations.whereType<Conversation>();
        final pagination =
            data is Map && data['pagination'] is PaginationInfo
                ? data['pagination'] as PaginationInfo
                : _paginationInfo;

        setState(() {
          _conversations.clear();
          _conversations.addAll(conversations);
          if (pagination != null) _paginationInfo = pagination;
          _isLoading = false;
        });

        if (_socketService.isConnected) {
          print(
            'DEBUG: Socket is connected, requesting conversation list for real-time updates...',
          );
          _socketService.getConversationList();
        } else {
          print('DEBUG: Socket not connected, skipping real-time updates');
        }
      } else {
        print('DEBUG: API failed: ${result['message']}');
        setState(() {
          _error = result['message'];
          _isLoading = false;
        });
      }
    } catch (e) {
      print('DEBUG: Exception in _loadConversations: $e');
      if (!mounted) return;
      setState(() {
        _error = AppLocalizations.of(
          context,
        )!.conversationsPageLoadError(e.toString());
        _isLoading = false;
      });
    }
  }

  Future<void> _loadMoreConversations() async {
    if (_isLoadingMore ||
        _paginationInfo == null ||
        !_paginationInfo!.hasNextPage) {
      return;
    }

    setState(() {
      _isLoadingMore = true;
    });

    try {
      final result = await MessageService.getConversations(
        page: _paginationInfo!.currentPage + 1,
        limit: 20,
      );

      if (!mounted) return;

      if (result['success']) {
        final data = result['data'];
        final rawConversations = data is Map ? data['conversations'] : null;
        final conversations =
            rawConversations is List
                ? rawConversations.whereType<Conversation>()
                : const Iterable<Conversation>.empty();
        final pagination =
            data is Map && data['pagination'] is PaginationInfo
                ? data['pagination'] as PaginationInfo
                : _paginationInfo;

        setState(() {
          _conversations.addAll(conversations);
          if (pagination != null) _paginationInfo = pagination;
        });
      }
    } catch (e) {
    } finally {
      if (mounted) {
        setState(() {
          _isLoadingMore = false;
        });
      }
    }
  }

  Future<void> _refreshConversations() async {
    await _loadContextConversations();
    if (_socketService.isConnected) {
      _socketService.requestConversationList();
    } else {
      await _loadConversations();
    }
  }

  void _openChat(Conversation conversation) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (context) => ChatPage(
              otherUser: conversation.otherUser,
              onMessageSent: () {
              },
            ),
      ),
    ).then((_) {
      if (!mounted) return;
      if (_currentUserId != null) {
        MessageService.markMessagesAsRead(conversation.otherUser.id.toString());

        setState(() {
          final index = _conversations.indexWhere(
            (conv) => conv.otherUser.id == conversation.otherUser.id,
          );
          if (index >= 0) {
            _conversations[index] = _conversations[index].copyWith(
              unreadCount: 0,
            );
          }
        });
      }
    });
  }

  void showSearchUserDialog() {
    showDialog(
      context: context,
      builder: (context) => const SearchUserDialog(),
    );
  }

  Future<void> _openBranchConversationPicker() async {
    final branches = await ConversationService.branches();
    if (!mounted) return;
    if (branches.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Chưa có chi nhánh khả dụng')),
      );
      return;
    }
    final selected = await showDialog<Map<String, dynamic>>(
      context: context,
      builder:
          (context) => SimpleDialog(
            title: const Text('Chat với chi nhánh'),
            children:
                branches
                    .map(
                      (branch) => SimpleDialogOption(
                        onPressed: () => Navigator.pop(context, branch),
                        child: ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: const Icon(Icons.store_outlined),
                          title: Text(
                            branch['name']?.toString() ?? 'Chi nhánh',
                          ),
                          subtitle: Text(branch['address']?.toString() ?? ''),
                        ),
                      ),
                    )
                    .toList(),
          ),
    );
    if (selected == null || !mounted) return;
    final conversation = await ConversationService.createBranchDirect(
      branchId: int.parse(selected['id'].toString()),
      branchName: selected['name']?.toString() ?? 'chi nhánh',
    );
    if (!mounted) return;
    if (conversation == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Không thể mở chat chi nhánh')),
      );
      return;
    }
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ContextConversationPage(conversation: conversation),
      ),
    );
    _loadContextConversations();
  }

  void _showNewConversationActions() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder:
          (sheetContext) => SafeArea(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ListTile(
                  leading: const Icon(Icons.store_outlined),
                  title: const Text('Chat với chi nhánh'),
                  onTap: () {
                    Navigator.pop(sheetContext);
                    _openBranchConversationPicker();
                  },
                ),
                ListTile(
                  leading: const Icon(Icons.person_search_outlined),
                  title: const Text('Tìm người dùng'),
                  onTap: () {
                    Navigator.pop(sheetContext);
                    showSearchUserDialog();
                  },
                ),
              ],
            ),
          ),
    );
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _socketService.clearCallbacks();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.conversationsPageTitle,
        showBackButton: true,
        showNotification: true,
        showCart: true,
        backgroundColor: Colors.green[700],
        foregroundColor: Colors.white,
      ),
      body: _buildBody(),
      floatingActionButton: FloatingActionButton(
        onPressed: _showNewConversationActions,
        backgroundColor: Colors.green[700],
        foregroundColor: Colors.white,
        child: const Icon(Icons.person_add),
      ),
    );
  }

  Widget _buildBody() {
    if (_isLoading && _conversations.isEmpty) {
      return const Center(
        child: CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
        ),
      );
    }

    if (_error != null && _conversations.isEmpty) {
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
              onPressed: _refreshConversations,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green[700],
                foregroundColor: Colors.white,
              ),
              child: Text(AppLocalizations.of(context)!.conversationsPageRetry),
            ),
          ],
        ),
      );
    }

    if (_conversations.isEmpty &&
        _supportContacts.isEmpty &&
        _contextConversations.isEmpty) {
      return const EmptyConversationsWidget();
    }

    return RefreshIndicator(
      onRefresh: _refreshConversations,
      color: Colors.green[700],
      child: ListView(
        controller: _scrollController,
        children: [
          if (_supportContacts.isNotEmpty) _buildSupportContacts(),
          if (_contextConversations.isNotEmpty) _buildContextConversations(),
          ..._conversations.map(
            (conversation) => ConversationItem(
              conversation: conversation,
              onTap: () => _openChat(conversation),
            ),
          ),
          if (_isLoadingMore)
            const Padding(
              padding: EdgeInsets.all(16.0),
              child: Center(
                child: CircularProgressIndicator(
                  valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildContextConversations() {
    const labels = {
      'support': 'CSKH',
      'booking': 'Booking',
      'branch_direct': 'Chi nhánh',
      'branch_internal': 'Nội bộ chi nhánh',
    };
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Hội thoại theo nghiệp vụ',
            style: TextStyle(
              color: Colors.grey[700],
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 6),
          ..._contextConversations.map(
            (conversation) => Card(
              child: ListTile(
                leading: Icon(
                  conversation['type'] == 'branch_internal'
                      ? Icons.groups_outlined
                      : Icons.forum_outlined,
                ),
                title: Text(
                  conversation['title']?.toString() ??
                      labels[conversation['type']] ??
                      'Hội thoại',
                ),
                subtitle: Text(
                  [
                        labels[conversation['type']] ??
                            conversation['type']?.toString() ??
                            '',
                        if (conversation['Branch'] is Map)
                          conversation['Branch']['name']?.toString(),
                        if (conversation['Booking'] is Map)
                          conversation['Booking']['booking_no']?.toString(),
                      ]
                      .whereType<String>()
                      .where((value) => value.isNotEmpty)
                      .join(' · '),
                ),
                trailing:
                    (int.tryParse(
                                  conversation['unread_count']?.toString() ??
                                      '',
                                ) ??
                                0) >
                            0
                        ? Badge(
                          label: Text(conversation['unread_count'].toString()),
                        )
                        : null,
                onTap: () async {
                  await Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder:
                          (_) => ContextConversationPage(
                            conversation: conversation,
                          ),
                    ),
                  );
                  _setupContextSocketEvent();
                  _loadContextConversations();
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSupportContacts() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.conversationsPageQuickContacts,
            style: TextStyle(
              color: Colors.grey[700],
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 74,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _supportContacts.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (context, index) {
                final contact = _supportContacts[index];
                return InkWell(
                  onTap: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => ChatPage(otherUser: contact),
                      ),
                    );
                  },
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    width: 150,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.green.shade100),
                      borderRadius: BorderRadius.circular(12),
                      color: Colors.green.shade50,
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 20,
                          backgroundImage:
                              contact.avatarUrl != null &&
                                      contact.avatarUrl!.isNotEmpty
                                  ? NetworkImage(contact.avatarUrl!)
                                  : null,
                          backgroundColor: Colors.green[200],
                          child:
                              contact.avatarUrl == null ||
                                      contact.avatarUrl!.isEmpty
                                  ? Text(
                                    contact.fullName.isNotEmpty
                                        ? contact.fullName[0].toUpperCase()
                                        : 'H',
                                  )
                                  : null,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            contact.fullName,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          const Divider(height: 24),
        ],
      ),
    );
  }
}
