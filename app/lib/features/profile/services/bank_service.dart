import 'dart:async';
import 'package:iwefarm/features/profile/models/bank_account.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'dart:convert';

const Duration _kTimeout = Duration(seconds: 20);

class BankService {
  static Future<List<BankAccount>> fetchMyBanks() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.get(
        Uri.parse(ApiEndpoints.myBanks),
        headers: headers,
      ).timeout(_kTimeout);

      logApiDebug('GET', ApiEndpoints.myBanks, headers, null);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        final banks = data['data'];
        if (data['success'] == true && banks is List) {
          return banks
              .whereType<Map>()
              .map(
                (bank) => BankAccount.fromJson(Map<String, dynamic>.from(bank)),
              )
              .toList();
        } else {
          log('Invalid banks data format', 'error');
          return [];
        }
      } else {
        log('Failed to load banks: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return [];
      }
    } catch (e) {
      log('Error fetching banks: $e', 'error');
      return [];
    }
  }

  static Future<BankAccount?> addBankAccount({
    required String accountName,
    required String accountNumber,
    required String bankName,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = jsonEncode({
        'account_name': accountName,
        'account_number': accountNumber,
        'bank_name': bankName,
      });

      final response = await http.post(
        Uri.parse(ApiEndpoints.addBank),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      logApiDebug('POST', ApiEndpoints.addBank, headers, null);

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          return BankAccount.fromJson(data['data']);
        } else {
          log('Invalid add bank response format', 'error');
          return null;
        }
      } else {
        log('Failed to add bank: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return null;
      }
    } catch (e) {
      log('Error adding bank: $e', 'error');
      return null;
    }
  }

  static Future<bool> deleteBankAccount(int bankId) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.delete(
        Uri.parse('${ApiEndpoints.myBanks}/$bankId'),
        headers: headers,
      ).timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 204) {
        return true;
      } else {
        log('Failed to delete bank: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return false;
      }
    } catch (e) {
      log('Error deleting bank: $e', 'error');
      return false;
    }
  }
}
