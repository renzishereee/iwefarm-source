import 'dart:async';
import 'package:iwefarm/features/profile/models/wallet.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'dart:convert';
import '../models/transaction.dart';

const Duration _kTimeout = Duration(seconds: 20);

class WalletService {
  static Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  static int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? fallback;
  }

  static Future<Wallet?> fetchMyWallet() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.get(
        Uri.parse(ApiEndpoints.myWallet),
        headers: headers,
      ).timeout(_kTimeout);

      logApiDebug('GET', ApiEndpoints.myWallet, headers, null);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          return Wallet.fromJson(data['data']);
        } else {
          log('Invalid wallet data format', 'error');
          return null;
        }
      } else {
        log('Failed to load wallet: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return null;
      }
    } catch (e) {
      log('Error fetching wallet: $e', 'error');
      return null;
    }
  }

  static Future<Map<String, dynamic>> topup(int amount) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = jsonEncode({'amount': amount});

      final response = await http.post(
        Uri.parse(ApiEndpoints.depositWallet),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      if (response.statusCode == 201 || response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          log('Response: ${data['data']}', 'debug');
          return data['data'];
        }
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Phản hồi nạp tiền không hợp lệ',
          ),
        );
      } else {
        log('Topup failed: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        throw Exception(
          ApiResponseUtils.message(response, fallback: 'Nạp tiền thất bại'),
        );
      }
    } catch (e) {
      log('Error topup: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> findUserByEmail(String email) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final url =
          '${ApiEndpoints.findTransferedUser}${Uri.encodeQueryComponent(email)}';

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          return data['data'];
        }
        throw Exception('User not found');
      } else if (response.statusCode.toString().startsWith('40')) {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không tìm thấy người dùng',
          ),
        );
      } else {
        log('Find user failed: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        throw Exception('Lỗi tìm kiếm người dùng');
      }
    } catch (e) {
      log('Error finding user: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> transferMoney({
    required int toUserId,
    required int amount,
    String? description,
    String? pin,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final requestBody = {
        'to_user_id': toUserId,
        'amount': amount,
        if (description != null) 'description': description,
        if (pin != null) 'pin': pin,
      };
      final body = jsonEncode(requestBody);

      final response = await http.post(
        Uri.parse(ApiEndpoints.transferWallet),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      logApiDebug('POST', ApiEndpoints.transferWallet, headers, requestBody);

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        log('Response wallet transfer: $data', 'debug');
        if (data['success'] == true && data['data'] != null) {
          return data['data'];
        }
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Phản hồi chuyển tiền không hợp lệ',
          ),
        );
      } else {
        throw Exception(
          ApiResponseUtils.message(response, fallback: 'Chuyển tiền thất bại'),
        );
      }
    } catch (e) {
      log('Error transferring money: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> fetchTransactionHistory({
    int limit = 15,
    int page = 1,
    DateTime? startDate,
    DateTime? endDate,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      var url = '${ApiEndpoints.transactionHistory}page=$page&limit=$limit';

      if (startDate != null) {
        final startStr =
            '${startDate.year}-${startDate.month.toString().padLeft(2, '0')}-${startDate.day.toString().padLeft(2, '0')}';
        url += '&startDate=$startStr';
      }
      if (endDate != null) {
        final endStr =
            '${endDate.year}-${endDate.month.toString().padLeft(2, '0')}-${endDate.day.toString().padLeft(2, '0')}';
        url += '&endDate=$endStr';
      }

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final res = ApiResponseUtils.tryDecodeMap(response);
        final data = _asMap(res['data']);
        if (res['success'] == true && data.isNotEmpty) {
          final rawTransactions = data['transactions'];
          final transactionsJson =
              rawTransactions is List ? rawTransactions : [];
          final transactions =
              transactionsJson
                  .whereType<Map>()
                  .map(
                    (json) =>
                        Transaction.fromJson(Map<String, dynamic>.from(json)),
                  )
                  .toList();
          final pagination = _asMap(data['pagination']);
          final currentPage = _asInt(pagination['currentPage'], fallback: page);
          final totalPages = _asInt(pagination['totalPages'], fallback: 1);

          return {
            'transactions': transactions,
            'currentPage': currentPage,
            'totalPages': totalPages,
            'hasMore': currentPage < totalPages,
          };
        } else {
          log('Invalid transaction data format', 'error');
          return {
            'transactions': [],
            'currentPage': page,
            'totalPages': 1,
            'hasMore': false,
          };
        }
      } else {
        log('Failed to load transactions: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return {
          'transactions': [],
          'currentPage': page,
          'totalPages': 1,
          'hasMore': false,
        };
      }
    } catch (e) {
      log('Error fetching transactions: $e', 'error');
      return {
        'transactions': [],
        'currentPage': page,
        'totalPages': 1,
        'hasMore': false,
      };
    }
  }
}
