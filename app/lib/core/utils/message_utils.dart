import 'package:shared_preferences/shared_preferences.dart';
import '../../features/messages/services/socket_service.dart';
import 'dart:developer';

class MessageUtils {
  static final SocketService _socketService = SocketService();
  
  static Future<void> initializeMessaging() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final userId = prefs.getString('user_id');
      
      if (userId != null && userId.isNotEmpty) {
        await _socketService.connect(userId);
        log('Messaging initialized for user: $userId');
      } else {
        log('No user ID found, messaging not initialized');
      }
    } catch (e) {
      log('Error initializing messaging: $e');
    }
  }
  
  static Future<void> disconnectMessaging() async {
    try {
      await _socketService.disconnect();
      log('Messaging disconnected');
    } catch (e) {
      log('Error disconnecting messaging: $e');
    }
  }
  
  static bool get isMessagingConnected => _socketService.isConnected;
  
  static SocketService get socketService => _socketService;
}