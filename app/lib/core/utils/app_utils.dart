import 'package:flutter/material.dart';
import 'package:iwefarm/core/constants/api.dart';
import 'package:iwefarm/core/global_keys.dart';

class AppUtils {
  AppUtils._();

  static const Duration _snackBarDuration = Duration(seconds: 2);

  static String formatCurrency(num amount, {String symbol = 'VND'}) {
    return '${formatNumberWithDot(amount)} $symbol';
  }

  static String formatNumberWithDot(num amount, {int decimals = 0}) {
    final isNegative = amount < 0;
    final absAmount = amount.abs();

    String plain;
    if (decimals > 0) {
      plain = absAmount.toStringAsFixed(decimals);
    } else {
      plain =
          (absAmount % 1 == 0)
              ? absAmount.toInt().toString()
              : absAmount.toString();
    }

    final parts = plain.split('.');
    final intPart = parts[0];
    final fracPart = parts.length > 1 ? parts[1] : '';

    final sb = StringBuffer();
    int count = 0;
    for (int i = intPart.length - 1; i >= 0; i--) {
      sb.write(intPart[i]);
      count++;
      if (count % 3 == 0 && i != 0) sb.write('.');
    }
    final formattedInt = sb.toString().split('').reversed.join();

    final sign = isNegative ? '-' : '';
    if (decimals > 0 || fracPart.isNotEmpty) {
      return '$sign$formattedInt,${fracPart.padRight(decimals, '0')}';
    }

    return '$sign$formattedInt';
  }

  static void _showSnackBar(
    BuildContext context,
    String message,
    Color backgroundColor,
  ) {
    final messenger =
        rootScaffoldMessengerKey.currentState ?? ScaffoldMessenger.of(context);
    messenger.clearSnackBars();
    messenger.showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: backgroundColor,
        behavior: SnackBarBehavior.fixed,
        duration: _snackBarDuration,
      ),
    );
  }

  static void showSuccessSnackBar(BuildContext context, String message) {
    _showSnackBar(context, message, Colors.green);
  }

  static void showErrorSnackBar(BuildContext context, String message) {
    _showSnackBar(context, message, Colors.red);
  }

  static void showInfoSnackBar(BuildContext context, String message) {
    _showSnackBar(context, message, Colors.blue);
  }

  static Future<bool?> showConfirmDialog(
    BuildContext context, {
    required String title,
    required String content,
    String confirmText = 'Confirm',
    String cancelText = 'Cancel',
  }) {
    return showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            title: Text(title),
            content: Text(content),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: Text(cancelText),
              ),
              TextButton(
                onPressed: () => Navigator.of(context).pop(true),
                child: Text(confirmText),
              ),
            ],
          ),
    );
  }

  static bool isMobile(BuildContext context) {
    return MediaQuery.of(context).size.width < 768;
  }

  static bool isTablet(BuildContext context) {
    final width = MediaQuery.of(context).size.width;
    return width >= 768 && width < 1024;
  }

  static bool isDesktop(BuildContext context) {
    return MediaQuery.of(context).size.width >= 1024;
  }

  static List<String> imageUrl(List<String> path) {
    return path.map((url) {
      if (url.isNotEmpty && url.startsWith('/')) {
        return '${ApiEndpoints.mediaBaseUrl}$url';
      } else {
        return '${ApiEndpoints.mediaBaseUrl}/$url';
      }
    }).toList();
  }
}
