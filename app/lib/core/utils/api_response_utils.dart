import 'dart:convert';

import 'package:http/http.dart' as http;

class ApiResponseUtils {
  ApiResponseUtils._();

  static Map<String, dynamic> decodeMap(http.Response response) {
    final decoded = jsonDecode(response.body);
    if (decoded is Map<String, dynamic>) return _normalizeMap(decoded);
    throw const FormatException('Expected JSON object response');
  }

  static Map<String, dynamic> tryDecodeMap(http.Response response) {
    try {
      return decodeMap(response);
    } catch (_) {
      return const <String, dynamic>{};
    }
  }

  static String message(http.Response response, {required String fallback}) {
    final data = tryDecodeMap(response);
    final message = data['message'] ?? data['error'];
    if (message is String && message.trim().isNotEmpty) {
      return message.trim();
    }

    if (response.statusCode == 401) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    }
    if (response.statusCode == 403) {
      return 'Bạn không có quyền thực hiện thao tác này.';
    }
    if (response.statusCode >= 500) {
      return 'Server đang gặp lỗi. Vui lòng thử lại sau.';
    }

    return fallback;
  }

  static Map<String, dynamic> _normalizeMap(Map<String, dynamic> input) {
    return input.map((key, value) => MapEntry(key, _normalizeValue(value)));
  }

  static dynamic _normalizeValue(dynamic value) {
    if (value is String) {
      return _repairMojibake(value);
    }
    if (value is Map<String, dynamic>) {
      return _normalizeMap(value);
    }
    if (value is Map) {
      return value.map((key, nested) => MapEntry(key, _normalizeValue(nested)));
    }
    if (value is List) {
      return value.map(_normalizeValue).toList();
    }
    return value;
  }

  static String _repairMojibake(String value) {
    if (!_looksLikeMojibake(value)) return value;

    try {
      final bytes = <int>[];
      for (final rune in value.runes) {
        final byte = _windows1252Byte(rune);
        if (byte == null) return value;
        bytes.add(byte);
      }

      final decoded = utf8.decode(bytes);
      return _looksLikeMojibake(decoded) ? value : decoded;
    } catch (_) {
      return value;
    }
  }

  static bool _looksLikeMojibake(String value) {
    return RegExp(r'[ÃÂÆáºá»]').hasMatch(value);
  }

  static int? _windows1252Byte(int rune) {
    if (rune <= 0xFF) return rune;

    const reverseMap = <int, int>{
      0x20AC: 0x80,
      0x201A: 0x82,
      0x0192: 0x83,
      0x201E: 0x84,
      0x2026: 0x85,
      0x2020: 0x86,
      0x2021: 0x87,
      0x02C6: 0x88,
      0x2030: 0x89,
      0x0160: 0x8A,
      0x2039: 0x8B,
      0x0152: 0x8C,
      0x017D: 0x8E,
      0x2018: 0x91,
      0x2019: 0x92,
      0x201C: 0x93,
      0x201D: 0x94,
      0x2022: 0x95,
      0x2013: 0x96,
      0x2014: 0x97,
      0x02DC: 0x98,
      0x2122: 0x99,
      0x0161: 0x9A,
      0x203A: 0x9B,
      0x0153: 0x9C,
      0x017E: 0x9E,
      0x0178: 0x9F,
    };

    return reverseMap[rune];
  }
}
