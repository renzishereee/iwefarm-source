import 'dart:async';

import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';

const Duration _campaignTimeout = Duration(seconds: 20);

class FreeTreeCampaign {
  final bool shouldShowPopup;
  final bool hasAvailableRewards;
  final bool eligible;
  final String? reason;
  final int remainingCount;
  final String title;
  final String description;
  final String ctaLabel;

  const FreeTreeCampaign({
    required this.shouldShowPopup,
    required this.hasAvailableRewards,
    required this.eligible,
    this.reason,
    required this.remainingCount,
    required this.title,
    required this.description,
    required this.ctaLabel,
  });

  factory FreeTreeCampaign.fromJson(Map<String, dynamic> json) {
    int asInt(dynamic value) {
      if (value is int) return value;
      if (value is num) return value.toInt();
      return int.tryParse(value?.toString() ?? '') ?? 0;
    }

    return FreeTreeCampaign(
      shouldShowPopup: json['should_show_popup'] == true,
      hasAvailableRewards: json['has_available_rewards'] == true,
      eligible: json['eligible'] == true,
      reason: json['reason']?.toString(),
      remainingCount: asInt(json['remaining_count']),
      title: json['title']?.toString() ?? 'Tặng cây sâm 1 năm',
      description:
          json['description']?.toString() ??
          'Chọn cây sâm 1 năm phù hợp, hoàn tất gói chăm sóc và bảo vệ cây để nhận ưu đãi dành riêng cho tài khoản đủ điều kiện.',
      ctaLabel: json['cta_label']?.toString() ?? 'Nhận cây',
    );
  }
}

class CampaignService {
  static Future<FreeTreeCampaign?> fetchFirstVerifiedFreeTreeCampaign() async {
    final headers = await ApiEndpoints.authHeaders();
    final response = await http
        .get(
          Uri.parse(ApiEndpoints.firstVerifiedFreeTreeCampaign),
          headers: headers,
        )
        .timeout(_campaignTimeout);

    if (response.statusCode != 200) return null;

    final data = ApiResponseUtils.tryDecodeMap(response);
    final raw = data['data'];
    if (raw is Map<String, dynamic>) {
      return FreeTreeCampaign.fromJson(raw);
    }
    if (raw is Map) {
      return FreeTreeCampaign.fromJson(Map<String, dynamic>.from(raw));
    }
    return null;
  }
}
