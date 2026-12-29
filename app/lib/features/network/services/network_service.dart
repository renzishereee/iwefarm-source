import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/network/models/network_models.dart';

const Duration _kTimeout = Duration(seconds: 20);

class NetworkService {
  static String get _base => '${ApiEndpoints.baseUrl}/network';

  static Future<Map<String, dynamic>> _getData(String url, {String fallback = 'Không thể tải dữ liệu'}) async {
    final headers = await ApiEndpoints.authHeaders();
    final res = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);
    final json = ApiResponseUtils.tryDecodeMap(res);
    final ok = res.statusCode >= 200 && res.statusCode < 300 && json['success'] == true;
    if (!ok) throw Exception(ApiResponseUtils.message(res, fallback: fallback));
    return (json['data'] ?? {}) as Map<String, dynamic>;
  }

  static Future<TreeResponse> getTree({int? parentId, String? q, String? agentRole}) async {
    final params = <String, String>{'limit': '100'};
    if (parentId != null) params['parent_id'] = '$parentId';
    if (q != null && q.trim().isNotEmpty) params['q'] = q.trim();
    if (agentRole != null) params['agent_role'] = agentRole;
    final uri = Uri.parse('$_base/tree').replace(queryParameters: params);
    final data = await _getData(uri.toString(), fallback: 'Không thể tải cây hệ thống');
    return TreeResponse.fromJson(data);
  }

  static Future<MemberSummary> getMemberSummary(int id) async {
    final data = await _getData('$_base/members/$id/summary', fallback: 'Không thể tải thông tin thành viên');
    return MemberSummary.fromJson(data);
  }

  static Future<DashboardData> getDashboard() async {
    final data = await _getData('$_base/dashboard', fallback: 'Không thể tải tổng quan');
    return DashboardData.fromJson(data);
  }

  static Future<QuotaProgress> getProgress() async {
    final data = await _getData('$_base/progress', fallback: 'Không thể tải chỉ tiêu');
    return QuotaProgress.fromJson(data);
  }

  static Future<List<CommissionRow>> getCommissionReport({int page = 1}) async {
    final uri = Uri.parse('$_base/commission-report').replace(queryParameters: {'page': '$page', 'limit': '30'});
    final data = await _getData(uri.toString(), fallback: 'Không thể tải báo cáo hoa hồng');
    return ((data['rows'] ?? []) as List).map((e) => CommissionRow.fromJson(e as Map<String, dynamic>)).toList();
  }

  static Future<List<CustomerRow>> getCustomers({String? q, int page = 1}) async {
    final params = <String, String>{'page': '$page', 'limit': '30'};
    if (q != null && q.trim().isNotEmpty) params['q'] = q.trim();
    final uri = Uri.parse('$_base/customers').replace(queryParameters: params);
    final data = await _getData(uri.toString(), fallback: 'Không thể tải khách hàng');
    return ((data['customers'] ?? []) as List).map((e) => CustomerRow.fromJson(e as Map<String, dynamic>)).toList();
  }
}
