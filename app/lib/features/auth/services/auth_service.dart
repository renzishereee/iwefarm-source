import 'dart:async';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:iwefarm/core/core.dart';

const Duration _kTimeout = Duration(seconds: 20);

class AuthService {
  static Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('access_token');
    if (token == null || token.isEmpty) return false;

    if (ApiClient.isJwtExpired(token)) {
      await prefs.remove('access_token');
      await prefs.remove('refresh_token');
      await prefs.remove('user_id');
      await prefs.remove('referral_code');
      return false;
    }
    return true;
  }

  static Future<void> logout() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      try {
        await http.post(Uri.parse(ApiEndpoints.logout), headers: headers).timeout(_kTimeout);
      } catch (_) {
      }
    } catch (_) {
    }

    try {
      await FirebaseMessaging.instance.deleteToken().timeout(_kTimeout);
    } catch (_) {
    }

    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('access_token');
    await prefs.remove('refresh_token');
    await prefs.remove('email');
    await prefs.remove('user_id');
    await prefs.remove('referral_code');
  }
}
