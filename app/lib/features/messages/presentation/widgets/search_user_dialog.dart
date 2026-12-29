import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import '../../services/message_service.dart';
import '../../models/user_message.dart';
import '../pages/chat_page.dart';

class SearchUserDialog extends StatefulWidget {
  const SearchUserDialog({super.key});

  @override
  State<SearchUserDialog> createState() => _SearchUserDialogState();
}

class _SearchUserDialogState extends State<SearchUserDialog> {
  final TextEditingController _emailController = TextEditingController();
  bool _isSearching = false;
  String? _error;
  Map<String, dynamic>? _foundUser;

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _searchUser() async {
    final email = _emailController.text.trim();
    if (email.isEmpty) {
      setState(() {
        _error = AppLocalizations.of(context)!.searchUserDialogEmptyEmailError;
      });
      return;
    }

    setState(() {
      _isSearching = true;
      _error = null;
      _foundUser = null;
    });

    try {
      final user = await MessageService.findUserByEmail(email);
      if (!mounted) return;
      setState(() {
        _foundUser = user;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.toString().replaceAll('Exception: ', '');
      });
    } finally {
      if (mounted) {
        setState(() {
          _isSearching = false;
        });
      }
    }
  }

  void _startChat() {
    if (_foundUser != null) {
      final messageUser = MessageUser(
        id: _foundUser!['id'],
        fullName: _foundUser!['full_name'] ?? 'Unknown User',
        avatarUrl: _foundUser!['avatar_url'],
        isOnline: false,
      );

      Navigator.of(context).pop();
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (context) => ChatPage(otherUser: messageUser),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      title: Text(AppLocalizations.of(context)!.searchUserDialogTitle),
      content: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: 420,
          maxHeight: MediaQuery.sizeOf(context).height * 0.68,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: _emailController,
                decoration: InputDecoration(
                  labelText: AppLocalizations.of(context)!.searchUserDialogEmailLabel,
                  hintText: AppLocalizations.of(context)!.searchUserDialogEmailHint,
                  prefixIcon: const Icon(Icons.email),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                  errorText: _error,
                ),
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.search,
                onSubmitted: (_) => _searchUser(),
              ),
              if (_isSearching) ...[
                const SizedBox(height: 20),
                const Center(
                  child: CircularProgressIndicator(
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.green),
                  ),
                ),
              ],
              if (_foundUser != null) ...[
                const SizedBox(height: 20),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.green[50],
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: Colors.green[200]!),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      CircleAvatar(
                        radius: 24,
                        backgroundColor: Colors.grey[300],
                        backgroundImage:
                            _foundUser!['avatar_url'] != null &&
                                    _foundUser!['avatar_url']!
                                        .toString()
                                        .isNotEmpty
                                ? NetworkImage('${_foundUser!['avatar_url']}')
                                : null,
                        child:
                            _foundUser!['avatar_url'] == null ||
                                    _foundUser!['avatar_url']!
                                        .toString()
                                        .isEmpty
                                ? Text(
                                  (_foundUser!['full_name'] ?? '?')
                                          .toString()
                                          .isNotEmpty
                                      ? (_foundUser!['full_name'] ?? '?')
                                          .toString()[0]
                                          .toUpperCase()
                                      : '?',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold,
                                  ),
                                )
                                : null,
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _foundUser!['full_name'] ?? 'Unknown User',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                            Text(
                              _foundUser!['email'] ?? '',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 14,
                                color: Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
      actions: [
        OverflowBar(
          spacing: 8,
          overflowSpacing: 8,
          children: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: Text(AppLocalizations.of(context)!.searchUserDialogCancelButton),
            ),
            if (_foundUser != null)
              ElevatedButton(
                onPressed: _startChat,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green[700],
                  foregroundColor: Colors.white,
                ),
                child: Text(AppLocalizations.of(context)!.searchUserDialogStartChatButton),
              )
            else
              ElevatedButton(
                onPressed: _isSearching ? null : _searchUser,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green[700],
                  foregroundColor: Colors.white,
                ),
                child:
                    _isSearching
                        ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation<Color>(
                              Colors.white,
                            ),
                          ),
                        )
                        : Text(AppLocalizations.of(context)!.searchUserDialogSearchButton),
              ),
          ],
        ),
      ],
    );
  }
}
