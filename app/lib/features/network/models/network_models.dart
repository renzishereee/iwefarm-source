double _d(dynamic v) => v == null ? 0 : (v is num ? v.toDouble() : double.tryParse(v.toString()) ?? 0);
int _i(dynamic v) => v == null ? 0 : (v is num ? v.toInt() : int.tryParse(v.toString()) ?? 0);
String? _s(dynamic v) => v?.toString();

class NetworkNode {
  final int id;
  final String fullName;
  final String? phone;
  final String? avatarUrl;
  final String agentRole;
  final bool isActive;
  final int childrenCount;
  final double personalSales;
  final double commissionToMe;
  final int? levelFromViewer;

  NetworkNode({
    required this.id,
    required this.fullName,
    this.phone,
    this.avatarUrl,
    required this.agentRole,
    required this.isActive,
    required this.childrenCount,
    required this.personalSales,
    required this.commissionToMe,
    this.levelFromViewer,
  });

  factory NetworkNode.fromJson(Map<String, dynamic> j) => NetworkNode(
        id: _i(j['id']),
        fullName: _s(j['full_name']) ?? '?',
        phone: _s(j['phone']),
        avatarUrl: _s(j['avatar_url']),
        agentRole: _s(j['agent_role']) ?? 'customer',
        isActive: j['is_active'] == true || j['is_active'] == 1,
        childrenCount: _i(j['children_count']),
        personalSales: _d(j['personal_sales']),
        commissionToMe: _d(j['commission_to_me']),
        levelFromViewer: j['level_from_viewer'] == null ? null : _i(j['level_from_viewer']),
      );
}

class TreeResponse {
  final String mode;
  final Map<String, dynamic>? viewer;
  final List<NetworkNode> nodes;
  TreeResponse({required this.mode, this.viewer, required this.nodes});

  factory TreeResponse.fromJson(Map<String, dynamic> data) {
    final list = (data['children'] ?? data['matches'] ?? []) as List;
    return TreeResponse(
      mode: _s(data['mode']) ?? 'children',
      viewer: data['viewer'] as Map<String, dynamic>?,
      nodes: list.map((e) => NetworkNode.fromJson(e as Map<String, dynamic>)).toList(),
    );
  }
}

class PeriodSales {
  final double today, week, month, quarter, year, total;
  PeriodSales(this.today, this.week, this.month, this.quarter, this.year, this.total);
  factory PeriodSales.fromJson(Map<String, dynamic> j) =>
      PeriodSales(_d(j['today']), _d(j['week']), _d(j['month']), _d(j['quarter']), _d(j['year']), _d(j['total']));
}

class DashboardData {
  final int daiLy, ctv, customer, newToday, newThisMonth;
  final int custTotal, custNewToday, custNewThisMonth;
  final PeriodSales personal, team;
  final double commReceivedTotal, commProvisional, commAwaiting, commApproved, commPaid;

  DashboardData({
    required this.daiLy, required this.ctv, required this.customer, required this.newToday, required this.newThisMonth,
    required this.custTotal, required this.custNewToday, required this.custNewThisMonth,
    required this.personal, required this.team,
    required this.commReceivedTotal, required this.commProvisional, required this.commAwaiting,
    required this.commApproved, required this.commPaid,
  });

  factory DashboardData.fromJson(Map<String, dynamic> d) {
    final people = (d['people'] ?? {}) as Map<String, dynamic>;
    final cust = (d['customers'] ?? {}) as Map<String, dynamic>;
    final sales = (d['sales'] ?? {}) as Map<String, dynamic>;
    final comm = (d['commission'] ?? {}) as Map<String, dynamic>;
    final byStatus = (comm['by_status'] ?? {}) as Map<String, dynamic>;
    return DashboardData(
      daiLy: _i(people['dai_ly']), ctv: _i(people['ctv']), customer: _i(people['customer']),
      newToday: _i(people['new_today']), newThisMonth: _i(people['new_this_month']),
      custTotal: _i(cust['total']), custNewToday: _i(cust['new_today']), custNewThisMonth: _i(cust['new_this_month']),
      personal: PeriodSales.fromJson((sales['personal'] ?? {}) as Map<String, dynamic>),
      team: PeriodSales.fromJson((sales['team'] ?? {}) as Map<String, dynamic>),
      commReceivedTotal: _d(comm['received_total']),
      commProvisional: _d(byStatus['provisional']), commAwaiting: _d(byStatus['awaiting_approval']),
      commApproved: _d(byStatus['approved']), commPaid: _d(byStatus['paid']),
    );
  }
}

class QuotaProgress {
  final bool hasQuota;
  final String agentRole;
  final String periodKey;
  final double target, achieved, remaining, percent;
  final int daysLeft;
  final String status;
  QuotaProgress({
    required this.hasQuota, required this.agentRole, required this.periodKey,
    required this.target, required this.achieved, required this.remaining,
    required this.percent, required this.daysLeft, required this.status,
  });
  factory QuotaProgress.fromJson(Map<String, dynamic> j) => QuotaProgress(
        hasQuota: j['has_quota'] == true,
        agentRole: _s(j['agent_role']) ?? 'customer',
        periodKey: _s(j['period_key']) ?? '',
        target: _d(j['target']), achieved: _d(j['achieved']), remaining: _d(j['remaining']),
        percent: _d(j['percent']), daysLeft: _i(j['days_left']), status: _s(j['status']) ?? 'on_track',
      );
}

class CommissionRow {
  final int id;
  final String? createdAt, orderNo, buyerName, recipientName, status;
  final double? orderTotal, percent;
  final int level;
  final double amount;
  CommissionRow({
    required this.id, this.createdAt, this.orderNo, this.buyerName, this.recipientName,
    this.status, this.orderTotal, this.percent, required this.level, required this.amount,
  });
  factory CommissionRow.fromJson(Map<String, dynamic> j) => CommissionRow(
        id: _i(j['id']),
        createdAt: _s(j['created_at']),
        orderNo: _s(j['order_no']),
        buyerName: (j['buyer'] as Map<String, dynamic>?)?['full_name']?.toString(),
        recipientName: (j['recipient'] as Map<String, dynamic>?)?['full_name']?.toString(),
        status: _s(j['status']),
        orderTotal: j['order_total'] == null ? null : _d(j['order_total']),
        percent: j['percent'] == null ? null : _d(j['percent']),
        level: _i(j['level']),
        amount: _d(j['amount']),
      );
}

class CustomerRow {
  final int id;
  final String fullName;
  final String? phone, referrerName, createdAt;
  final double totalSales;
  CustomerRow({required this.id, required this.fullName, this.phone, this.referrerName, this.createdAt, required this.totalSales});
  factory CustomerRow.fromJson(Map<String, dynamic> j) => CustomerRow(
        id: _i(j['id']), fullName: _s(j['full_name']) ?? '?', phone: _s(j['phone']),
        referrerName: _s(j['referrer_name']), createdAt: _s(j['created_at']), totalSales: _d(j['total_sales']),
      );
}

class MemberSummary {
  final NetworkNode member;
  final PeriodSales sales;
  final double memberEarned, iReceived;
  final int f1Count;
  MemberSummary({required this.member, required this.sales, required this.memberEarned, required this.iReceived, required this.f1Count});
  factory MemberSummary.fromJson(Map<String, dynamic> d) {
    final ps = (d['personal_sales'] ?? {}) as Map<String, dynamic>;
    final comm = (d['commission'] ?? {}) as Map<String, dynamic>;
    return MemberSummary(
      member: NetworkNode.fromJson((d['member'] ?? {}) as Map<String, dynamic>),
      sales: PeriodSales(_d(ps['today']), 0, _d(ps['this_month']), 0, _d(ps['this_year']), _d(ps['total'])),
      memberEarned: _d(comm['member_earned_total']),
      iReceived: _d(comm['i_received_from_member']),
      f1Count: _i(d['f1_count']),
    );
  }
}
