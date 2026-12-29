import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';
import 'package:iwefarm/features/network/models/network_models.dart';
import 'package:iwefarm/features/network/services/network_service.dart';
import 'package:iwefarm/features/auth/services/auth_service.dart';

String _tr(String vi, String en) => LanguageCubit.currentLanguageCode == 'en' ? en : vi;
String _money(num v) => '${NumberFormat.decimalPattern(LanguageCubit.currentLanguageCode == 'en' ? 'en_US' : 'vi_VN').format(v.round())}₫';
String roleLabel(String r) {
  switch (r) {
    case 'tong_dai_ly': return _tr('Tổng đại lý', 'General Agent');
    case 'dai_ly': return _tr('Đại lý', 'Agent');
    case 'ctv': return _tr('Cộng tác viên', 'Collaborator');
    default: return _tr('Khách hàng', 'Customer');
  }
}
Color roleColor(String r) {
  switch (r) {
    case 'tong_dai_ly': return const Color(0xFFB45309);
    case 'dai_ly': return const Color(0xFF047857);
    case 'ctv': return const Color(0xFF0369A1);
    default: return const Color(0xFF6B7280);
  }
}

class NetworkPage extends StatefulWidget {
  const NetworkPage({super.key});
  @override
  State<NetworkPage> createState() => _NetworkPageState();
}

class _NetworkPageState extends State<NetworkPage> {
  bool _isLoggedIn = false;
  bool _checked = false;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    final ok = await AuthService.isLoggedIn();
    if (mounted) setState(() { _isLoggedIn = ok; _checked = true; });
  }

  Widget _loginRequired() => Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(Icons.lock_outline, size: 72, color: Colors.grey[400]),
            const SizedBox(height: 12),
            Text(_tr('Vui lòng đăng nhập để xem hệ thống của bạn', 'Please log in to view your network'),
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: Colors.grey[700])),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => Navigator.of(context).pushNamed('/auth'),
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF4CAF50), foregroundColor: Colors.white),
              child: Text(_tr('Đăng nhập', 'Log in')),
            ),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) {
    if (!_checked) {
      return Scaffold(
        appBar: AppBar(title: Text(_tr('Hệ thống của tôi', 'My Network'))),
        body: const Center(child: CircularProgressIndicator()),
      );
    }
    if (!_isLoggedIn) {
      return Scaffold(
        appBar: AppBar(title: Text(_tr('Hệ thống của tôi', 'My Network'))),
        body: _loginRequired(),
      );
    }
    return DefaultTabController(
      length: 5,
      child: Scaffold(
        appBar: AppBar(
          title: Text(_tr('Hệ thống của tôi', 'My Network')),
          bottom: const TabBar(
            isScrollable: true,
            labelColor: Colors.white,
            unselectedLabelColor: Colors.white70,
            indicatorColor: Colors.white,
            tabs: [
              _NetTab('Tổng quan', 'Overview'),
              _NetTab('Sơ đồ tổ chức', 'Organization chart'),
              _NetTab('Chỉ tiêu', 'Target'),
              _NetTab('Hoa hồng', 'Commission'),
              _NetTab('Khách hàng', 'Customers'),
            ],
          ),
        ),
        body: const TabBarView(
          children: [_OverviewTab(), _TreeTab(), _ProgressTab(), _CommissionTab(), _CustomersTab()],
        ),
      ),
    );
  }
}

class _NetTab extends StatelessWidget {
  final String vi;
  final String en;
  const _NetTab(this.vi, this.en);
  @override
  Widget build(BuildContext context) => Tab(text: _tr(vi, en));
}

Widget _err(Object e, VoidCallback retry) => Center(
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        Text(_tr('Lỗi tải dữ liệu', 'Failed to load'), style: const TextStyle(color: Colors.red)),
        const SizedBox(height: 8),
        OutlinedButton(onPressed: retry, child: Text(_tr('Thử lại', 'Retry'))),
      ]),
    );

class _OverviewTab extends StatefulWidget {
  const _OverviewTab();
  @override
  State<_OverviewTab> createState() => _OverviewTabState();
}

class _OverviewTabState extends State<_OverviewTab> with AutomaticKeepAliveClientMixin {
  late Future<DashboardData> _f;
  @override
  bool get wantKeepAlive => true;
  @override
  void initState() { super.initState(); _f = NetworkService.getDashboard(); }
  void _reload() => setState(() { _f = NetworkService.getDashboard(); });

  Widget _kpi(String label, String value, {Color? c}) => Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(border: Border.all(color: Colors.black12), borderRadius: BorderRadius.circular(10)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: const TextStyle(fontSize: 11, color: Colors.black54)),
          const SizedBox(height: 4),
          Text(value, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: c)),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return FutureBuilder<DashboardData>(
      future: _f,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
        if (snap.hasError) return _err(snap.error!, _reload);
        final d = snap.data!;
        return RefreshIndicator(
          onRefresh: () async => _reload(),
          child: ListView(padding: const EdgeInsets.all(16), children: [
            Text(_tr('Nhân sự', 'People'), style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            GridView.count(crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
                childAspectRatio: 2.4, crossAxisSpacing: 8, mainAxisSpacing: 8, children: [
              _kpi(_tr('Đại lý', 'Agents'), '${d.daiLy}'),
              _kpi(_tr('Cộng tác viên', 'Collaborators'), '${d.ctv}'),
              _kpi(_tr('Khách hàng', 'Customers'), '${d.custTotal}'),
              _kpi(_tr('Thành viên mới (tháng)', 'New (month)'), '${d.newThisMonth}'),
            ]),
            const SizedBox(height: 16),
            Text(_tr('Doanh số hệ thống', 'Team sales'), style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            GridView.count(crossAxisCount: 2, shrinkWrap: true, physics: const NeverScrollableScrollPhysics(),
                childAspectRatio: 2.2, crossAxisSpacing: 8, mainAxisSpacing: 8, children: [
              _kpi(_tr('Hôm nay', 'Today'), _money(d.team.today), c: const Color(0xFF047857)),
              _kpi(_tr('Tuần này', 'This week'), _money(d.team.week), c: const Color(0xFF047857)),
              _kpi(_tr('Tháng này', 'This month'), _money(d.team.month), c: const Color(0xFF047857)),
              _kpi(_tr('Quý này', 'This quarter'), _money(d.team.quarter), c: const Color(0xFF047857)),
              _kpi(_tr('Năm nay', 'This year'), _money(d.team.year), c: const Color(0xFF047857)),
              _kpi(_tr('Doanh số cá nhân', 'Personal'), _money(d.personal.total)),
            ]),
            const SizedBox(height: 16),
            Text(_tr('Hoa hồng của tôi', 'My commission'), style: const TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: _kpi(_tr('Đã thanh toán', 'Paid'), _money(d.commPaid), c: const Color(0xFF047857))),
              const Spacer(),
            ]),
          ]),
        );
      },
    );
  }
}

class _TreeTab extends StatefulWidget {
  const _TreeTab();
  @override
  State<_TreeTab> createState() => _TreeTabState();
}

class _TreeTabState extends State<_TreeTab> with AutomaticKeepAliveClientMixin {
  late Future<TreeResponse> _f;
  final _searchCtl = TextEditingController();
  String _q = '';
  @override
  bool get wantKeepAlive => true;
  @override
  void initState() { super.initState(); _f = NetworkService.getTree(); }
  void _reload() => setState(() { _f = NetworkService.getTree(q: _q.isEmpty ? null : _q); });

  @override
  void dispose() { _searchCtl.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return Column(children: [
      Padding(
        padding: const EdgeInsets.all(12),
        child: TextField(
          controller: _searchCtl,
          decoration: InputDecoration(
            prefixIcon: const Icon(Icons.search),
            hintText: _tr('Tìm theo tên hoặc SĐT...', 'Search name or phone...'),
            border: const OutlineInputBorder(),
            isDense: true,
            suffixIcon: _q.isNotEmpty ? IconButton(icon: const Icon(Icons.clear), onPressed: () { _searchCtl.clear(); _q = ''; _reload(); }) : null,
          ),
          onSubmitted: (v) { _q = v.trim(); _reload(); },
        ),
      ),
      Expanded(
        child: FutureBuilder<TreeResponse>(
          future: _f,
          builder: (context, snap) {
            if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
            if (snap.hasError) return _err(snap.error!, _reload);
            final nodes = snap.data!.nodes;
            if (nodes.isEmpty) {
              return Center(child: Text(_q.isEmpty ? _tr('Chưa có thành viên tuyến dưới.', 'No downline yet.') : _tr('Không tìm thấy.', 'No results.')));
            }
            return RefreshIndicator(
              onRefresh: () async => _reload(),
              child: ListView(children: nodes.map((n) => _TreeTile(node: n, depth: 0, search: _q.isNotEmpty)).toList()),
            );
          },
        ),
      ),
    ]);
  }
}

class _TreeTile extends StatefulWidget {
  final NetworkNode node;
  final int depth;
  final bool search;
  const _TreeTile({required this.node, required this.depth, this.search = false});
  @override
  State<_TreeTile> createState() => _TreeTileState();
}

class _TreeTileState extends State<_TreeTile> {
  bool _expanded = false;
  bool _loading = false;
  List<NetworkNode> _children = [];

  Future<void> _toggle() async {
    if (widget.node.childrenCount == 0) return;
    if (_expanded) { setState(() => _expanded = false); return; }
    setState(() { _expanded = true; _loading = _children.isEmpty; });
    if (_children.isEmpty) {
      try {
        final res = await NetworkService.getTree(parentId: widget.node.id);
        if (mounted) setState(() { _children = res.nodes; _loading = false; });
      } catch (_) {
        if (mounted) setState(() => _loading = false);
      }
    }
  }

  void _openDetail() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (_) => _MemberDetailSheet(node: widget.node),
    );
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.node;
    final canExpand = n.childrenCount > 0 && !widget.search;
    return Column(children: [
      InkWell(
        onTap: _openDetail,
        child: Padding(
          padding: EdgeInsets.only(left: 8.0 + widget.depth * 16, right: 8, top: 6, bottom: 6),
          child: Row(children: [
            SizedBox(
              width: 28,
              child: canExpand
                  ? IconButton(
                      padding: EdgeInsets.zero,
                      icon: Icon(_expanded ? Icons.expand_more : Icons.chevron_right, size: 22),
                      onPressed: _toggle,
                    )
                  : const SizedBox(width: 28),
            ),
            CircleAvatar(radius: 15, backgroundImage: (n.avatarUrl != null && n.avatarUrl!.isNotEmpty) ? NetworkImage(n.avatarUrl!) : null,
                child: (n.avatarUrl == null || n.avatarUrl!.isEmpty) ? Text(n.fullName.characters.take(1).toString().toUpperCase(), style: const TextStyle(fontSize: 12)) : null),
            const SizedBox(width: 8),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(n.fullName, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
                  const SizedBox(width: 6),
                  _roleBadge(n.agentRole),
                ]),
                Row(children: [
                  if (n.phone != null) ...[const Icon(Icons.phone, size: 11, color: Colors.black45), const SizedBox(width: 2), Text(n.phone!, style: const TextStyle(fontSize: 11, color: Colors.black54))],
                  if (canExpand) ...[const SizedBox(width: 8), const Icon(Icons.people, size: 11, color: Colors.black45), const SizedBox(width: 2), Text('${n.childrenCount}', style: const TextStyle(fontSize: 11, color: Colors.black54))],
                ]),
              ]),
            ),
            Text(_money(n.personalSales), style: const TextStyle(fontSize: 12, color: Color(0xFF047857), fontWeight: FontWeight.w600)),
          ]),
        ),
      ),
      if (_expanded)
        _loading
            ? const Padding(padding: EdgeInsets.all(8), child: SizedBox(height: 18, width: 18, child: CircularProgressIndicator(strokeWidth: 2)))
            : Column(children: _children.map((c) => _TreeTile(node: c, depth: widget.depth + 1)).toList()),
      const Divider(height: 1),
    ]);
  }
}

Widget _roleBadge(String role) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      decoration: BoxDecoration(color: roleColor(role).withOpacity(0.12), borderRadius: BorderRadius.circular(4)),
      child: Text(roleLabel(role), style: TextStyle(fontSize: 9, color: roleColor(role), fontWeight: FontWeight.w600)),
    );

class _MemberDetailSheet extends StatelessWidget {
  final NetworkNode node;
  const _MemberDetailSheet({required this.node});

  Widget _row(String label, String value, {Color? c}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text(label, style: const TextStyle(color: Colors.black54, fontSize: 13)),
          Text(value, style: TextStyle(fontWeight: FontWeight.w600, color: c)),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: FutureBuilder<MemberSummary>(
        future: NetworkService.getMemberSummary(node.id),
        builder: (context, snap) {
          return Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              CircleAvatar(child: Text(node.fullName.characters.take(1).toString().toUpperCase())),
              const SizedBox(width: 10),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(node.fullName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                _roleBadge(node.agentRole),
              ])),
            ]),
            const Divider(height: 20),
            if (snap.connectionState != ConnectionState.done)
              const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator()))
            else if (snap.hasError)
              Text(_tr('Không tải được chi tiết', 'Could not load details'), style: const TextStyle(color: Colors.red))
            else ...[
              Text(_tr('Doanh số', 'Sales'), style: const TextStyle(fontWeight: FontWeight.bold)),
              _row(_tr('Hôm nay', 'Today'), _money(snap.data!.sales.today)),
              _row(_tr('Tháng này', 'This month'), _money(snap.data!.sales.month)),
              _row(_tr('Năm nay', 'This year'), _money(snap.data!.sales.year)),
              _row(_tr('Tổng cộng', 'Total'), _money(snap.data!.sales.total), c: const Color(0xFF047857)),
              const SizedBox(height: 8),
              Text(_tr('Hoa hồng', 'Commission'), style: const TextStyle(fontWeight: FontWeight.bold)),
              _row(_tr('Thành viên đã nhận', 'Member earned'), _money(snap.data!.memberEarned)),
              _row(_tr('Tôi nhận từ họ', 'I received'), _money(snap.data!.iReceived)),
              _row(_tr('Số F1', 'F1 count'), '${snap.data!.f1Count}'),
            ],
            const SizedBox(height: 12),
          ]);
        },
      ),
    );
  }
}

class _ProgressTab extends StatefulWidget {
  const _ProgressTab();
  @override
  State<_ProgressTab> createState() => _ProgressTabState();
}

class _ProgressTabState extends State<_ProgressTab> with AutomaticKeepAliveClientMixin {
  late Future<QuotaProgress> _f;
  @override
  bool get wantKeepAlive => true;
  @override
  void initState() { super.initState(); _f = NetworkService.getProgress(); }
  void _reload() => setState(() { _f = NetworkService.getProgress(); });

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return FutureBuilder<QuotaProgress>(
      future: _f,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
        if (snap.hasError) return _err(snap.error!, _reload);
        final p = snap.data!;
        if (!p.hasQuota) return Center(child: Text(_tr('Cấp bậc của bạn chưa có chỉ tiêu.', 'No quota for your level.')));
        final pct = (p.percent / 100).clamp(0.0, 1.0);
        final statusText = {
          'reached': _tr('Đã đạt', 'Reached'), 'near': _tr('Sắp đạt', 'Almost'),
          'at_risk': _tr('Nguy cơ', 'At risk'), 'on_track': _tr('Đang tiến triển', 'On track'),
        }[p.status] ?? '';
        final statusColor = {
          'reached': const Color(0xFF047857), 'near': const Color(0xFFB45309),
          'at_risk': const Color(0xFFB91C1C), 'on_track': const Color(0xFF0369A1),
        }[p.status] ?? Colors.grey;
        return RefreshIndicator(
          onRefresh: () async => _reload(),
          child: ListView(padding: const EdgeInsets.all(16), children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    Text('${_tr('Chỉ tiêu quý', 'Quarterly target')} ${p.periodKey}', style: const TextStyle(fontWeight: FontWeight.bold)),
                    Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(color: statusColor.withOpacity(0.12), borderRadius: BorderRadius.circular(6)),
                        child: Text(statusText, style: TextStyle(color: statusColor, fontSize: 12, fontWeight: FontWeight.w600))),
                  ]),
                  const SizedBox(height: 4),
                  Text(roleLabel(p.agentRole), style: const TextStyle(fontSize: 12, color: Colors.black54)),
                  const SizedBox(height: 12),
                  Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Text(_money(p.achieved), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Color(0xFF0369A1))),
                    Text('/ ${_money(p.target)}', style: const TextStyle(color: Colors.black54)),
                  ]),
                  const SizedBox(height: 6),
                  ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: pct, minHeight: 10)),
                  const SizedBox(height: 4),
                  Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    Text('${p.percent}%', style: const TextStyle(fontSize: 12)),
                    Text(_tr('Còn ${p.daysLeft} ngày', '${p.daysLeft} days left'), style: const TextStyle(fontSize: 12, color: Colors.black54)),
                  ]),
                  const SizedBox(height: 14),
                  Row(children: [
                    Expanded(child: _stat(_tr('Đã đạt', 'Achieved'), _money(p.achieved))),
                    Expanded(child: _stat(_tr('Còn thiếu', 'Remaining'), _money(p.remaining))),
                  ]),
                  if (p.status == 'reached') Padding(padding: const EdgeInsets.only(top: 12), child: Container(width: double.infinity, padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(8)), child: Text(_tr('🎉 Bạn đã đạt chỉ tiêu quý! Liên hệ admin để được xét thăng cấp.', '🎉 You reached your quarterly target! Contact admin for a possible level upgrade.'), style: const TextStyle(color: Color(0xFF065F46), fontSize: 13)))),
                  if (p.status == 'at_risk') Padding(padding: const EdgeInsets.only(top: 12), child: Container(width: double.infinity, padding: const EdgeInsets.all(10), decoration: BoxDecoration(color: const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(8)), child: Text(_tr('⚠️ Sắp hết quý mà chưa đạt chỉ tiêu (chỉ nhắc nhở, không hạ cấp).', '⚠️ Quarter ending and target not met (reminder only, no demotion).'), style: const TextStyle(color: Color(0xFF991B1B), fontSize: 13)))),
                ]),
              ),
            ),
            const SizedBox(height: 8),
            Text(_tr('Doanh số tính theo đơn đã thanh toán của bạn và toàn tuyến dưới trong quý; đơn hoàn/hủy bị trừ.', 'Sales count paid orders from you and your whole downline this quarter; refunds are deducted.'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: Colors.black45)),
          ]),
        );
      },
    );
  }

  Widget _stat(String label, String value) => Container(
        margin: const EdgeInsets.symmetric(horizontal: 4),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(border: Border.all(color: Colors.black12), borderRadius: BorderRadius.circular(8)),
        child: Column(children: [
          Text(label, style: const TextStyle(fontSize: 10, color: Colors.black54)),
          const SizedBox(height: 2),
          Text(value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        ]),
      );
}

class _CommissionTab extends StatefulWidget {
  const _CommissionTab();
  @override
  State<_CommissionTab> createState() => _CommissionTabState();
}

class _CommissionTabState extends State<_CommissionTab> with AutomaticKeepAliveClientMixin {
  late Future<List<CommissionRow>> _f;
  @override
  bool get wantKeepAlive => true;
  @override
  void initState() { super.initState(); _f = NetworkService.getCommissionReport(); }
  void _reload() => setState(() { _f = NetworkService.getCommissionReport(); });

  String _levelLabel(int lv) => lv == 0 ? _tr('Trực tiếp', 'Direct') : 'F$lv';

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return FutureBuilder<List<CommissionRow>>(
      future: _f,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
        if (snap.hasError) return _err(snap.error!, _reload);
        final rows = snap.data!;
        if (rows.isEmpty) return Center(child: Text(_tr('Chưa có giao dịch hoa hồng.', 'No commission yet.')));
        return RefreshIndicator(
          onRefresh: () async => _reload(),
          child: ListView.separated(
            padding: const EdgeInsets.all(12),
            itemCount: rows.length,
            separatorBuilder: (_, __) => const Divider(height: 1),
            itemBuilder: (_, i) {
              final r = rows[i];
              return ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text('${r.buyerName ?? '-'} → ${r.recipientName ?? '-'}', style: const TextStyle(fontSize: 13)),
                subtitle: Text('${_levelLabel(r.level)}${r.percent != null ? ' · ${r.percent}%' : ''} · ${r.createdAt != null ? r.createdAt!.substring(0, 10) : ''}', style: const TextStyle(fontSize: 11)),
                trailing: Text(_money(r.amount), style: const TextStyle(color: Color(0xFF047857), fontWeight: FontWeight.w600)),
              );
            },
          ),
        );
      },
    );
  }
}

class _CustomersTab extends StatefulWidget {
  const _CustomersTab();
  @override
  State<_CustomersTab> createState() => _CustomersTabState();
}

class _CustomersTabState extends State<_CustomersTab> with AutomaticKeepAliveClientMixin {
  late Future<List<CustomerRow>> _f;
  final _ctl = TextEditingController();
  String _q = '';
  @override
  bool get wantKeepAlive => true;
  @override
  void initState() { super.initState(); _f = NetworkService.getCustomers(); }
  void _reload() => setState(() { _f = NetworkService.getCustomers(q: _q.isEmpty ? null : _q); });
  @override
  void dispose() { _ctl.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return Column(children: [
      Padding(
        padding: const EdgeInsets.all(12),
        child: TextField(
          controller: _ctl,
          decoration: InputDecoration(prefixIcon: const Icon(Icons.search), hintText: _tr('Tìm khách hàng...', 'Search customer...'), border: const OutlineInputBorder(), isDense: true),
          onSubmitted: (v) { _q = v.trim(); _reload(); },
        ),
      ),
      Expanded(
        child: FutureBuilder<List<CustomerRow>>(
          future: _f,
          builder: (context, snap) {
            if (snap.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
            if (snap.hasError) return _err(snap.error!, _reload);
            final rows = snap.data!;
            if (rows.isEmpty) return Center(child: Text(_tr('Chưa có khách hàng liên kết.', 'No linked customers.')));
            return RefreshIndicator(
              onRefresh: () async => _reload(),
              child: ListView.separated(
                itemCount: rows.length,
                separatorBuilder: (_, __) => const Divider(height: 1),
                itemBuilder: (_, i) {
                  final c = rows[i];
                  return ListTile(
                    dense: true,
                    title: Text(c.fullName, style: const TextStyle(fontSize: 13)),
                    subtitle: Text([if (c.phone != null) c.phone!, if (c.referrerName != null) '${_tr('GT', 'Ref')}: ${c.referrerName}'].join(' · '), style: const TextStyle(fontSize: 11)),
                    trailing: Text(_money(c.totalSales), style: const TextStyle(color: Color(0xFF047857), fontWeight: FontWeight.w600, fontSize: 12)),
                  );
                },
              ),
            );
          },
        ),
      ),
    ]);
  }
}
