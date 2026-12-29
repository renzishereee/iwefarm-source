import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import '../../services/message_service.dart';
import '../../models/user_message.dart';
import '../pages/chat_page.dart';
import '../../../../core/core.dart';

class OnlineUsersPage extends StatefulWidget {
  const OnlineUsersPage({super.key});

  @override
  State<OnlineUsersPage> createState() => _OnlineUsersPageState();
}

class _OnlineUsersPageState extends State<OnlineUsersPage> {
  List<MessageUser> _onlineUsers = [];
  bool _isLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadOnlineUsers();
  }

  Future<void> _loadOnlineUsers() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final result = await MessageService.getOnlineUsers();

      if (!mounted) return;

      if (result['success']) {
        final data = result['data'];
        final rawUsers = data is Map ? data['onlineUsers'] : null;
        final users =
            rawUsers is List
                ? rawUsers.whereType<MessageUser>().toList()
                : <MessageUser>[];
        setState(() {
          _onlineUsers = users;
        });
      } else {
        setState(() {
          _error = result['message'];
        });
      }
    } catch (e) {
      log('Error loading online users: $e', 'error');
      if (!mounted) return;
      setState(() {
        _error =
            AppLocalizations.of(context)!.onlineUsersPageLoadError;
      });
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  void _openChat(MessageUser user) {
    Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => ChatPage(otherUser: user)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.onlineUsersPageTitle),
        backgroundColor: Colors.green[700],
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadOnlineUsers,
          ),
        ],
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(
          valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
        ),
      );
    }

    if (_error != null) {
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
              onPressed: _loadOnlineUsers,
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green[700],
                foregroundColor: Colors.white,
              ),
              child: Text(AppLocalizations.of(context)!.onlineUsersPageRetryButton),
            ),
          ],
        ),
      );
    }

    if (_onlineUsers.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.people_outline, size: 80, color: Colors.grey[400]),
            const SizedBox(height: 20),
            Text(
              AppLocalizations.of(context)!.onlineUsersPageEmptyTitle,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w500,
                color: Colors.grey[600],
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.onlineUsersPageEmptySubtitle,
              style: TextStyle(fontSize: 14, color: Colors.grey[500]),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      itemCount: _onlineUsers.length,
      itemBuilder: (context, index) {
        final user = _onlineUsers[index];
        return ListTile(
          leading: Stack(
            children: [
              CircleAvatar(
                radius: 24,
                backgroundColor: Colors.grey[300],
                backgroundImage:
                    user.avatarUrl != null && user.avatarUrl!.isNotEmpty
                        ? NetworkImage('${user.avatarUrl}')
                        : null,
                child:
                    user.avatarUrl == null || user.avatarUrl!.isEmpty
                        ? Text(
                          user.fullName.isNotEmpty
                              ? user.fullName[0].toUpperCase()
                              : '?',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                          ),
                        )
                        : null,
              ),
              Positioned(
                bottom: 0,
                right: 0,
                child: Container(
                  width: 14,
                  height: 14,
                  decoration: BoxDecoration(
                    color: Colors.green,
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 2),
                  ),
                ),
              ),
            ],
          ),
          title: Text(
            user.fullName,
            style: const TextStyle(fontWeight: FontWeight.w500),
          ),
          subtitle: Text(
            AppLocalizations.of(context)!.onlineUsersPageActiveStatus,
            style: const TextStyle(color: Colors.green, fontSize: 12),
          ),
          trailing: const Icon(Icons.chat_bubble_outline),
          onTap: () => _openChat(user),
        );
      },
    );
  }
}
