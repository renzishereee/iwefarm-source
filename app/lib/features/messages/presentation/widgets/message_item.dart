import 'package:flutter/material.dart';
import '../../models/user_message.dart';

class MessageItem extends StatelessWidget {
  final UserMessage message;
  final bool isMe;
  final VoidCallback? onDelete;

  const MessageItem({
    super.key,
    required this.message,
    required this.isMe,
    this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 4, horizontal: 8),
      child: Row(
        mainAxisAlignment:
            isMe ? MainAxisAlignment.end : MainAxisAlignment.start,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (!isMe) ...[
            CircleAvatar(
              radius: 16,
              backgroundColor: Colors.grey[300],
              backgroundImage:
                  message.fromUser.avatarUrl != null &&
                          message.fromUser.avatarUrl!.isNotEmpty
                      ? NetworkImage('${message.fromUser.avatarUrl}')
                      : null,
              child:
                  message.fromUser.avatarUrl == null ||
                          message.fromUser.avatarUrl!.isEmpty
                      ? Text(
                        message.fromUser.fullName.isNotEmpty
                            ? message.fromUser.fullName[0].toUpperCase()
                            : '?',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                      )
                      : null,
            ),
            const SizedBox(width: 8),
          ],
          Flexible(
            child: GestureDetector(
              onLongPress: isMe ? _showMessageOptions : null,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  color: isMe ? Colors.green[700] : Colors.grey[200],
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (message.content != null)
                      Text(
                        message.content!,
                        style: TextStyle(
                          color: isMe ? Colors.white : Colors.black87,
                          fontSize: 16,
                        ),
                      ),
                    if (message.attachments != null &&
                        message.attachments!.isNotEmpty)
                      _buildAttachments(),
                    const SizedBox(height: 4),
                    Text(
                      _formatTimestamp(message.createdAt),
                      style: TextStyle(
                        color: isMe ? Colors.white70 : Colors.grey[600],
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          if (isMe) ...[
            const SizedBox(width: 8),
            CircleAvatar(
              radius: 16,
              backgroundColor: Colors.grey[300],
              backgroundImage:
                  message.fromUser.avatarUrl != null &&
                          message.fromUser.avatarUrl!.isNotEmpty
                      ? NetworkImage('${message.fromUser.avatarUrl}')
                      : null,
              child:
                  message.fromUser.avatarUrl == null ||
                          message.fromUser.avatarUrl!.isEmpty
                      ? Text(
                        message.fromUser.fullName.isNotEmpty
                            ? message.fromUser.fullName[0].toUpperCase()
                            : '?',
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                      )
                      : null,
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildAttachments() {
    return Column(
      children:
          message.attachments!.map((attachment) {
            return Container(
              margin: const EdgeInsets.only(top: 8),
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: isMe ? Colors.green[600] : Colors.grey[300],
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.attachment,
                    size: 16,
                    color: isMe ? Colors.white : Colors.black54,
                  ),
                  const SizedBox(width: 4),
                  Flexible(
                    child: Text(
                      attachment.split('/').last,
                      style: TextStyle(
                        color: isMe ? Colors.white : Colors.black87,
                        fontSize: 14,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            );
          }).toList(),
    );
  }

  void _showMessageOptions() {
    if (onDelete == null) return;

    onDelete!();
  }

  String _formatTimestamp(DateTime timestamp) {
    final now = DateTime.now();
    final difference = now.difference(timestamp);

    if (difference.inDays > 0) {
      return '${timestamp.day}/${timestamp.month} ${timestamp.hour}:${timestamp.minute.toString().padLeft(2, '0')}';
    } else {
      return '${timestamp.hour}:${timestamp.minute.toString().padLeft(2, '0')}';
    }
  }
}
