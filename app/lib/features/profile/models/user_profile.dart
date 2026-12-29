import 'package:flutter/material.dart';
import 'address.dart';

int? _asNullableInt(dynamic value) {
  if (value == null) return null;
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value);
  return null;
}

double? _asNullableDouble(dynamic value) {
  if (value == null) return null;
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value);
  return null;
}

Map<String, dynamic>? _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return null;
}

List<Address>? _asAddresses(dynamic value) {
  if (value is! List) return null;
  return value
      .whereType<Map>()
      .map((item) => Address.fromJson(Map<String, dynamic>.from(item)))
      .toList();
}

class UserProfile {
  final int? id;
  final String fullName;
  final String? avatarUrl;
  final String rank;
  final Color? rankColor;
  final String? phone;
  final List<Address>? addresses;
  final String? email;
  final String? role;
  final String? gender;
  final String? dateOfBirth;
  final String? bio;
  final String? referralCode;
  final int? referredBy;
  final bool canSetReferral;
  final String? referrerName;
  final String? referrerCode;
  final String? createdAt;
  final String? updatedAt;
  final String? rankCode;
  final int? rankLevel;
  final double? requiredRevenue;
  final double? currentSales;

  final double? nextRankRequiredSales;
  final double? remainingPersonalSales;
  final int? nextRankLevel;
  final String? nextRankName;
  final int? requiredF1Count;
  final int? requiredF1Level;
  final bool hasPassword;

  UserProfile({
    this.id,
    required this.fullName,
    this.avatarUrl,
    required this.rank,
    this.rankColor,
    this.phone,
    this.addresses,
    this.email,
    this.role,
    this.gender,
    this.dateOfBirth,
    this.bio,
    this.referralCode,
    this.referredBy,
    this.canSetReferral = false,
    this.referrerName,
    this.referrerCode,
    this.createdAt,
    this.updatedAt,
    this.rankCode,
    this.rankLevel,
    this.requiredRevenue,
    this.currentSales,
    this.nextRankRequiredSales,
    this.remainingPersonalSales,
    this.nextRankLevel,
    this.nextRankName,
    this.requiredF1Count,
    this.requiredF1Level,
    this.hasPassword = true,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    final rankData = _asMap(json['rank']);
    final rankColorHex = rankData?['color']?.toString();
    Color? rankColor;
    if (rankColorHex != null) {
      final parsedColor = int.tryParse(rankColorHex.replaceFirst('#', '0xff'));
      if (parsedColor != null) rankColor = Color(parsedColor);
    }

    double? currentSales;
    final userSales = json['UserSales'] is List ? json['UserSales'] : null;
    if (userSales != null && userSales.isNotEmpty) {
      final salesData = _asMap(userSales.first);
      currentSales = _asNullableDouble(salesData?['amount']);
    }

    final nextRankCondition = _asMap(json['next_rank_condition']);
    final nextRankRequiredSales = _asNullableDouble(
      nextRankCondition?['required_personal_sales'],
    );
    final remainingPersonalSales = _asNullableDouble(
      json['remaining_personal_sales'],
    );

    return UserProfile(
      id: _asNullableInt(json['id']),
      fullName: '${json['full_name'] ?? ''}',
      avatarUrl: json['avatar_url']?.toString(),
      rank: rankData?['name']?.toString() ?? 'Chưa có hạng',
      rankColor: rankColor,
      phone: json['phone']?.toString(),
      addresses: _asAddresses(json['address']),
      email: json['email']?.toString(),
      role: json['role']?.toString(),
      gender: json['gender']?.toString(),
      dateOfBirth: json['dob']?.toString(),
      bio: json['bio']?.toString(),
      referralCode: json['referral_code']?.toString(),
      referredBy: _asNullableInt(json['referred_by']),
      canSetReferral: json['can_set_referral'] == true,
      referrerName: _asMap(json['referrer'])?['full_name']?.toString(),
      referrerCode: _asMap(json['referrer'])?['referral_code']?.toString(),
      createdAt: json['created_at']?.toString(),
      updatedAt: json['updated_at']?.toString(),
      rankCode: rankData?['code']?.toString(),
      rankLevel: _asNullableInt(rankData?['level']),
      requiredRevenue: _asNullableDouble(rankData?['required_revenue']),
      currentSales: currentSales,
      nextRankRequiredSales: nextRankRequiredSales,
      remainingPersonalSales: remainingPersonalSales,
      nextRankLevel: _asNullableInt(nextRankCondition?['rank']),
      nextRankName: nextRankCondition?['next_rank_name']?.toString(),
      requiredF1Count: _asNullableInt(nextRankCondition?['required_f1_count']),
      requiredF1Level: _asNullableInt(nextRankCondition?['required_f1_level']),
      hasPassword: json['has_password'] == true,
    );
  }

  String? get defaultAddress {
    if (addresses == null || addresses!.isEmpty) return null;
    final defaultAddr = addresses!.firstWhere(
      (addr) => addr.isDefault,
      orElse: () => addresses!.first,
    );
    return defaultAddr.address;
  }
}
