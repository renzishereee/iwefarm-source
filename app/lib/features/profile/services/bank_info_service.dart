import 'dart:convert';
import 'package:flutter/services.dart';
import '../models/bank_info.dart';

class BankInfoService {
  static List<BankInfo>? _cachedBanks;

  static Future<List<BankInfo>> loadBanks() async {
    if (_cachedBanks != null) {
      return _cachedBanks!;
    }

    try {
      final String jsonString = await rootBundle.loadString('assets/datas/datasetBanking.json');
      final List<dynamic> jsonData = json.decode(jsonString);

      _cachedBanks = jsonData.map((json) => BankInfo.fromJson(json)).toList();

      _cachedBanks!.sort((a, b) => a.displayName.compareTo(b.displayName));

      return _cachedBanks!;
    } catch (e) {
      throw Exception('Failed to load bank data: $e');
    }
  }

  static Future<List<BankInfo>> getBanksSupportingTransfer() async {
    final allBanks = await loadBanks();
    return allBanks.where((bank) => bank.supportsTransfer).toList();
  }

  static Future<BankInfo?> findBankByCode(String code) async {
    final allBanks = await loadBanks();
    try {
      return allBanks.firstWhere((bank) => bank.code == code);
    } catch (e) {
      return null;
    }
  }

  static Future<BankInfo?> findBankByBin(String bin) async {
    final allBanks = await loadBanks();
    try {
      return allBanks.firstWhere((bank) => bank.bin == bin);
    } catch (e) {
      return null;
    }
  }

  static Future<BankInfo?> findBankByShortName(String shortName) async {
    final allBanks = await loadBanks();
    try {
      return allBanks.firstWhere((bank) =>
          bank.shortName.toLowerCase() == shortName.toLowerCase() ||
          bank.shortNameAlt.toLowerCase() == shortName.toLowerCase());
    } catch (e) {
      return null;
    }
  }
}