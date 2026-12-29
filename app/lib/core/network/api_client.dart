import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/config/app_config.dart';
import 'package:iwefarm/core/global_keys.dart';
import 'package:iwefarm/core/utils/api_response_utils.dart';
import 'package:iwefarm/core/utils/logger.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ApiClient {
  ApiClient._();

  static const Duration _timeout = Duration(seconds: 20);

  static bool _redirectingToLogin = false;

  static bool isJwtExpired(String token) {
    try {
      final parts = token.split('.');
      if (parts.length != 3) return false;
      var payload = parts[1].replaceAll('-', '+').replaceAll('_', '/');
      switch (payload.length % 4) {
        case 2:
          payload += '==';
          break;
        case 3:
          payload += '=';
          break;
        case 1:
          return false;
      }
      final decoded = utf8.decode(base64.decode(payload));
      final map = jsonDecode(decoded);
      if (map is! Map || map['exp'] is! int) return false;
      final expiryMs = (map['exp'] as int) * 1000;
      return DateTime.now().millisecondsSinceEpoch >= expiryMs;
    } catch (_) {
      return false;
    }
  }

  static Future<void> _redirectToLogin() async {
    if (_redirectingToLogin) return;
    _redirectingToLogin = true;
    rootNavigatorKey.currentState?.pushNamedAndRemoveUntil(
      '/login',
      (_) => false,
    );
    Future.delayed(const Duration(seconds: 2), () {
      _redirectingToLogin = false;
    });
  }

  static Future<void> _handleUnauthorized(String usedToken) async {
    final prefs = await SharedPreferences.getInstance();
    final currentToken = prefs.getString('access_token') ?? '';
    if (usedToken.isNotEmpty &&
        currentToken.isNotEmpty &&
        usedToken != currentToken) {
      return;
    }
    await _clearSession();
    await _redirectToLogin();
  }

  static Uri uri(String path, [Map<String, dynamic>? queryParameters]) {
    final normalizedPath = path.startsWith('/') ? path : '/$path';
    final filteredQuery = <String, String>{};

    queryParameters?.forEach((key, value) {
      if (value == null) return;
      filteredQuery[key] = value.toString();
    });

    final baseUri = Uri.parse(AppConfig.apiBaseUrl);
    return baseUri.replace(
      path: '${baseUri.path}$normalizedPath',
      queryParameters: filteredQuery.isEmpty ? null : filteredQuery,
    );
  }

  static Future<Map<String, String>> _headers({
    bool authenticated = false,
    Map<String, String>? headers,
  }) async {
    final baseHeaders = <String, String>{
      'Content-Type': 'application/json',
      ...?headers,
    };

    if (!authenticated) return baseHeaders;

    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('access_token') ?? '';
    if (token.isNotEmpty) {
      baseHeaders['Authorization'] = 'Bearer $token';
    }
    return baseHeaders;
  }

  static Future<http.Response> get(
    String path, {
    Map<String, dynamic>? queryParameters,
    bool authenticated = false,
    Map<String, String>? headers,
  }) {
    return _send(
      'GET',
      path,
      queryParameters: queryParameters,
      authenticated: authenticated,
      headers: headers,
    );
  }

  static Future<http.Response> post(
    String path, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = false,
    Map<String, String>? headers,
  }) {
    return _send(
      'POST',
      path,
      body: body,
      queryParameters: queryParameters,
      authenticated: authenticated,
      headers: headers,
    );
  }

  static Future<http.Response> put(
    String path, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = false,
    Map<String, String>? headers,
  }) {
    return _send(
      'PUT',
      path,
      body: body,
      queryParameters: queryParameters,
      authenticated: authenticated,
      headers: headers,
    );
  }

  static Future<http.Response> delete(
    String path, {
    Map<String, dynamic>? queryParameters,
    bool authenticated = false,
    Map<String, String>? headers,
  }) {
    return _send(
      'DELETE',
      path,
      queryParameters: queryParameters,
      authenticated: authenticated,
      headers: headers,
    );
  }

  static Future<http.Response> _send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, dynamic>? queryParameters,
    bool authenticated = false,
    Map<String, String>? headers,
  }) async {
    final requestUri = uri(path, queryParameters);
    final requestHeaders = await _headers(
      authenticated: authenticated,
      headers: headers,
    );
    final usedToken = (requestHeaders['Authorization'] ?? '')
        .replaceFirst('Bearer ', '')
        .trim();

    if (authenticated && usedToken.isNotEmpty && isJwtExpired(usedToken)) {
      await _clearSession();
      await _redirectToLogin();
      return http.Response(
        jsonEncode({
          'success': false,
          'message': 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
        }),
        401,
        headers: {'content-type': 'application/json'},
      );
    }

    final encodedBody = body == null ? null : jsonEncode(body);

    logApiDebug(method, requestUri.toString(), requestHeaders, body);

    late final http.Response response;
    switch (method) {
      case 'GET':
        response = await http
            .get(requestUri, headers: requestHeaders)
            .timeout(_timeout);
        break;
      case 'POST':
        response = await http
            .post(requestUri, headers: requestHeaders, body: encodedBody)
            .timeout(_timeout);
        break;
      case 'PUT':
        response = await http
            .put(requestUri, headers: requestHeaders, body: encodedBody)
            .timeout(_timeout);
        break;
      case 'DELETE':
        response = await http
            .delete(requestUri, headers: requestHeaders)
            .timeout(_timeout);
        break;
      default:
        throw UnsupportedError('HTTP method $method not supported');
    }

    if (authenticated && response.statusCode == 401) {
      await _handleUnauthorized(usedToken);
    }
    return response;
  }

  static Map<String, dynamic> decodeObject(http.Response response) {
    return ApiResponseUtils.decodeMap(response);
  }

  static String messageFromResponse(
    http.Response response, {
    required String fallback,
  }) {
    try {
      final data = decodeObject(response);
      final message = data['message'];
      if (message is String && message.isNotEmpty) return message;
    } catch (_) {}
    return fallback;
  }

  static Future<void> _clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('access_token');
    await prefs.remove('user_id');
    await prefs.remove('referral_code');
  }
}
