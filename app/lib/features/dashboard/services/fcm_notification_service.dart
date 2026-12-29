import 'package:flutter/material.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:iwefarm/features/dashboard/services/notification_service.dart';
import 'package:iwefarm/features/dashboard/services/notification_navigation_service.dart';
import 'package:iwefarm/core/core.dart' as core;
import 'package:iwefarm/core/global_keys.dart';
import 'dart:io' show Platform;

class FCMNotificationService {
  static final FCMNotificationService _instance =
      FCMNotificationService._internal();
  factory FCMNotificationService() => _instance;
  FCMNotificationService._internal();

  static Map<String, dynamic>? _pendingTargetData;
  static bool _targetRetryScheduled = false;

  final FirebaseMessaging _firebaseMessaging = FirebaseMessaging.instance;

  Function? onNotificationReceived;

  Future<void> initialize() async {
    if (!core.AppConfig.isProduction) {
      core.log('FCM notification service disabled in dev', 'debug');
      return;
    }

    await _firebaseMessaging.requestPermission();

    if (Platform.isIOS) {
      await _setupAPNSToken();
    }

    FirebaseMessaging.onMessage.listen(_handleForegroundMessage);

    FirebaseMessaging.onBackgroundMessage(_handleBackgroundMessage);

    FirebaseMessaging.onMessageOpenedApp.listen(_handleMessageOpenedApp);

    final initialMessage = await _firebaseMessaging.getInitialMessage();
    if (initialMessage != null) {
      _handleMessageOpenedApp(initialMessage);
    }
  }

  Future<void> _setupAPNSToken() async {
    try {
      String? apnsToken = await _firebaseMessaging.getAPNSToken();

      if (apnsToken != null) {
        core.log(
          'APNS Token obtained: ${apnsToken.substring(0, 10)}...',
          'info',
        );
      } else {
        core.log('APNS Token not available yet, will retry...', 'warning');

        await Future.delayed(const Duration(seconds: 3));
        apnsToken = await _firebaseMessaging.getAPNSToken();

        if (apnsToken != null) {
          core.log(
            'APNS Token obtained on retry: ${apnsToken.substring(0, 10)}...',
            'info',
          );
        } else {
          core.log('APNS Token still not available after retry', 'error');
        }
      }
    } catch (e) {
      core.log('Error setting up APNS token: $e', 'error');
    }
  }

  void _handleForegroundMessage(RemoteMessage message) {
    core.log(
      'Received foreground message: ${message.notification?.title}',
      'info',
    );

    _syncNotificationData();
  }

  static Future<void> _handleBackgroundMessage(RemoteMessage message) async {
    core.log(
      'Received background message: ${message.notification?.title}',
      'info',
    );

    try {
      await NotificationService.getUnreadCount();
    } catch (e) {
      core.log('Failed to sync notification data in background: $e', 'error');
    }
  }

  void _handleMessageOpenedApp(RemoteMessage message) {
    core.log(
      'App opened from notification: ${message.notification?.title}',
      'info',
    );

    openMessageTarget(message.data);
    _syncNotificationData();
  }

  static void openMessageTarget(Map<String, dynamic> data) {
    final navigator = rootNavigatorKey.currentState;
    if (navigator == null) {
      _pendingTargetData = data;
      _schedulePendingTargetOpen();
      return;
    }

    NotificationNavigationService.openFromData(data);
  }

  static void _schedulePendingTargetOpen() {
    if (_targetRetryScheduled) return;
    _targetRetryScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _targetRetryScheduled = false;
      final data = _pendingTargetData;
      _pendingTargetData = null;
      if (data != null) openMessageTarget(data);
    });
  }

  void _syncNotificationData() async {
    try {
      final count = await NotificationService.getUnreadCount();
      core.log('Synced unread count: $count', 'info');

      if (onNotificationReceived != null) {
        onNotificationReceived!();
      }
    } catch (e) {
      core.log('Failed to sync notification data: $e', 'error');
    }
  }

  void syncNow() {
    _syncNotificationData();
  }
}
