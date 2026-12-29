import 'package:flutter/material.dart';
import 'package:iwefarm/shared/widgets/pin_dialog.dart';
import 'package:iwefarm/features/pin/services/pin_service.dart';

class PinGuard {
  static const String cancelled = '__cancelled__';

  static Future<bool> isEnabled() async {
    try {
      final status = await PinService.getPinStatus();
      final data = status.data;
      if (data == null) return false;
      return data.hasPin && data.pinEnabled;
    } catch (_) {
      return false;
    }
  }

  static Future<String> request(
    BuildContext context, {
    String? title,
    String? subtitle,
  }) async {
    if (!await isEnabled()) return '';
    if (!context.mounted) return cancelled;

    final pin = await showPinDialog(
      context: context,
      title: title ?? 'Nhập mã PIN',
      message: subtitle ?? 'Giao dịch này cần mã PIN 4 số của bạn',
    );
    if (pin == null || pin.isEmpty) return cancelled;

    final valid = await PinService.verifyPin(pin);
    if (!valid) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Mã PIN không chính xác'),
            backgroundColor: Color(0xFFE53935),
          ),
        );
      }
      return cancelled;
    }
    return pin;
  }
}
