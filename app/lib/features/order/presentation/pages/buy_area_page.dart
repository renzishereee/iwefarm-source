import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/core/network/api_client.dart';
import 'package:iwefarm/features/order/presentation/pages/order_success_page.dart';
import 'package:iwefarm/features/order/presentation/widgets/order_terms_confirmation.dart';
import 'package:iwefarm/features/order/services/payment_method_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class BuyAreaPage extends StatefulWidget {
  const BuyAreaPage({super.key});

  @override
  State<BuyAreaPage> createState() => _BuyAreaPageState();
}

class _BuyAreaPageState extends State<BuyAreaPage> {
  List<Map<String, dynamic>> _gardens = [];
  List<Map<String, dynamic>> _beds = [];
  int? _gardenId;
  int? _bedId;
  Map<String, dynamic>? _preview;
  String? _previewError;
  bool _loadingPreview = false;
  bool _terms = false;
  bool _creating = false;
  Map<String, dynamic>? _result;
  int? _transferPaymentMethodId;
  bool _loadingPaymentMethod = true;

  DateTime? _deadline;
  Timer? _countdownTimer;
  Duration _remain = Duration.zero;

  final _fmt = NumberFormat('#,###', 'vi_VN');
  static final int _currentYear = DateTime.now().year;

  @override
  void initState() {
    super.initState();
    _loadGardens();
    _loadTransferPaymentMethod();
  }

  @override
  void dispose() {
    _countdownTimer?.cancel();
    super.dispose();
  }

  void _startCountdown(int minutes) {
    _deadline = DateTime.now().add(Duration(minutes: minutes));
    _remain = Duration(minutes: minutes);
    _countdownTimer?.cancel();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) {
        t.cancel();
        return;
      }
      final left = _deadline!.difference(DateTime.now());
      setState(() => _remain = left.isNegative ? Duration.zero : left);
      if (left.isNegative) t.cancel();
    });
  }

  bool get _expired => _result != null && _remain == Duration.zero;

  String get _remainText {
    final m = _remain.inMinutes.toString().padLeft(2, '0');
    final s = (_remain.inSeconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  List<Map<String, dynamic>> _asList(dynamic raw) {
    if (raw is List) {
      return raw
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    }
    return [];
  }

  Future<void> _loadGardens() async {
    try {
      final res = await ApiClient.get(
        '/gardens',
        queryParameters: {'page': '1', 'limit': '1000'},
      );
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body);
        final data = body['data'];
        final list = _asList(
          data is Map ? (data['gardens'] ?? data['rows'] ?? data) : data,
        );
        if (mounted) setState(() => _gardens = list);
      }
    } catch (_) {}
  }

  Future<void> _loadBeds(int gardenId) async {
    try {
      final res = await ApiClient.get(
        '/beds',
        queryParameters: {
          'page': '1',
          'limit': '1000',
          'garden_id': '$gardenId',
        },
      );
      if (res.statusCode == 200) {
        final body = jsonDecode(res.body);
        final data = body['data'];
        final list = _asList(
          data is Map ? (data['beds'] ?? data['rows'] ?? data) : data,
        );
        if (mounted) setState(() => _beds = list);
      }
    } catch (_) {}
  }

  Future<void> _loadTransferPaymentMethod() async {
    try {
      final methods = await PaymentMethodService.getPaymentMethods();
      PaymentMethod? selected;
      for (final method in methods) {
        if (method.active && method.code.trim().toLowerCase() == 'vnpay') {
          selected = method;
          break;
        }
      }
      if (mounted) {
        setState(() => _transferPaymentMethodId = selected?.id);
      }
    } catch (_) {
      if (mounted) setState(() => _transferPaymentMethodId = null);
    } finally {
      if (mounted) setState(() => _loadingPaymentMethod = false);
    }
  }

  Future<void> _loadPreview() async {
    if (_gardenId == null) return;
    setState(() {
      _loadingPreview = true;
      _preview = null;
      _previewError = null;
      _terms = false;
    });
    try {
      final params =
          _bedId != null ? {'bed_id': '$_bedId'} : {'garden_id': '$_gardenId'};
      final res = await ApiClient.get(
        '/orders/area/preview',
        queryParameters: params,
        authenticated: true,
      );
      final body = jsonDecode(res.body);
      if (res.statusCode == 200 && body['success'] == true) {
        if (mounted) {
          setState(() => _preview = Map<String, dynamic>.from(body['data']));
        }
      } else if (res.statusCode == 401) {
        if (mounted) {
          setState(
            () =>
                _previewError = AppLocalizations.of(context)!.buyAreaNeedLogin,
          );
        }
      } else {
        if (mounted) {
          setState(() => _previewError = '${body['message'] ?? 'Lỗi'}');
        }
      }
    } catch (e) {
      if (mounted) {
        setState(
          () =>
              _previewError =
                  AppLocalizations.of(context)!.buyAreaPreviewFailed,
        );
      }
    } finally {
      if (mounted) setState(() => _loadingPreview = false);
    }
  }

  Future<void> _submit() async {
    if (_preview == null || _creating) return;
    if (!_terms) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyAreaTermsRequired),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }
    if (_transferPaymentMethodId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.buyAreaCreateFailed),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }
    setState(() => _creating = true);
    try {
      final payload = <String, dynamic>{
        'payment_method_id': _transferPaymentMethodId,
        'terms_accepted': true,
        if (_bedId != null) 'bed_id': _bedId else 'garden_id': _gardenId,
      };
      final res = await ApiClient.post(
        '/orders/area',
        body: payload,
        authenticated: true,
      );
      final body = jsonDecode(res.body);
      if ((res.statusCode == 200 || res.statusCode == 201) &&
          body['success'] == true) {
        final data = Map<String, dynamic>.from(body['data']);
        if (mounted) {
          setState(() => _result = data);
          _startCountdown(
            (data['payment_timeout_minutes'] as num?)?.toInt() ??
                (_bedId != null ? 15 : 5),
          );
        }
      } else {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                '${body['message'] ?? AppLocalizations.of(context)!.buyAreaCreateFailed}',
              ),
              backgroundColor: Colors.red,
              duration: const Duration(seconds: 4),
            ),
          );
        }
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(AppLocalizations.of(context)!.buyAreaCreateFailed),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _creating = false);
    }
  }

  String _ageLabel(BuildContext context, int year) {
    final years = (_currentYear - year + 1).clamp(1, 99);
    return AppLocalizations.of(context)!.buyAreaAgeYears('$years', '$year');
  }

  Widget _row(
    String label,
    String value, {
    bool bold = false,
    Color? color,
    double size = 13,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(color: Colors.grey[400], fontSize: size),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: Text(
              value,
              textAlign: TextAlign.right,
              style: TextStyle(
                color: color ?? Colors.white,
                fontSize: size,
                fontWeight: bold ? FontWeight.bold : FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return PopScope(
      canPop: !_creating,
      child: Scaffold(
        backgroundColor: const Color(0xFF0B2540),
        appBar: CommonAppBar(title: l.buyAreaTitle, showBackButton: true),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: _result != null ? _buildResult(l) : _buildForm(l),
          ),
        ),
      ),
    );
  }

  Widget _buildForm(AppLocalizations l) {
    final timeout = _bedId != null ? 15 : 5;
    final gardenName =
        _gardens.firstWhere(
          (g) => g['id'] == _gardenId,
          orElse: () => {},
        )['name'] ??
        '';
    final bedName =
        _beds.firstWhere((b) => b['id'] == _bedId, orElse: () => {})['name'] ??
        '';
    final areaLabel =
        _bedId != null
            ? '${l.buyAreaBed} $bedName — $gardenName'
            : '${l.buyAreaWholeGardenShort} $gardenName';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          l.buyAreaDesc,
          style: TextStyle(color: Colors.grey[300], fontSize: 13),
        ),
        const SizedBox(height: 16),
        Text(
          l.buyAreaSelectGarden,
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<int>(
          value: _gardenId,
          isExpanded: true,
          dropdownColor: const Color(0xFF0F2B3E),
          style: const TextStyle(color: Colors.white),
          decoration: _inputDecoration(),
          hint: Text(
            l.buyAreaSelectGardenHint,
            style: TextStyle(color: Colors.grey[500]),
          ),
          items:
              _gardens
                  .map(
                    (g) => DropdownMenuItem<int>(
                      value: (g['id'] as num?)?.toInt(),
                      child: Text(
                        '${g['name'] ?? ''}',
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  )
                  .toList(),
          onChanged:
              _creating
                  ? null
                  : (v) {
                    setState(() {
                      _gardenId = v;
                      _bedId = null;
                      _beds = [];
                      _preview = null;
                    });
                    if (v != null) {
                      _loadBeds(v);
                      _loadPreview();
                    }
                  },
        ),
        if (_gardenId != null) ...[
          const SizedBox(height: 12),
          Text(
            l.buyAreaScope,
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<int?>(
            value: _bedId,
            isExpanded: true,
            dropdownColor: const Color(0xFF0F2B3E),
            style: const TextStyle(color: Colors.white),
            decoration: _inputDecoration(),
            items: [
              DropdownMenuItem<int?>(
                value: null,
                child: Text('🌿 ${l.buyAreaWholeGarden}'),
              ),
              ..._beds.map(
                (b) => DropdownMenuItem<int?>(
                  value: (b['id'] as num?)?.toInt(),
                  child: Text('${l.buyAreaBed} ${b['name'] ?? ''}'),
                ),
              ),
            ],
            onChanged:
                _creating
                    ? null
                    : (v) {
                      setState(() => _bedId = v);
                      _loadPreview();
                    },
          ),
        ],
        const SizedBox(height: 16),
        if (_loadingPreview)
          const Center(
            child: Padding(
              padding: EdgeInsets.all(12),
              child: CircularProgressIndicator(
                valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
              ),
            ),
          ),
        if (_previewError != null && !_loadingPreview)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color.fromRGBO(244, 67, 54, 0.12),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(
                color: const Color.fromRGBO(244, 67, 54, 0.45),
              ),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.warning_amber_rounded,
                  color: Colors.redAccent,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _previewError!,
                    style: const TextStyle(
                      color: Colors.redAccent,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ),
        if (_preview != null && !_loadingPreview) ...[
          Container(
            width: double.infinity,
            decoration: BoxDecoration(
              color: const Color(0xFF12202A),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  decoration: const BoxDecoration(
                    color: Color.fromRGBO(76, 175, 80, 0.15),
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(10),
                    ),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.place,
                        color: Color(0xFF4CAF50),
                        size: 16,
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          areaLabel,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 13,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    children: [
                      _row(
                        l.buyAreaTreeCount,
                        _fmt.format(_preview!['tree_count'] ?? 0),
                      ),
                      ..._asList(_preview!['age_summary']).map((rowData) {
                        final count =
                            (rowData['tree_count'] as num?)?.toInt() ?? 0;
                        final total =
                            (rowData['total'] as num?)?.toDouble() ?? 0;
                        final per = count > 0 ? total / count : 0;
                        return Container(
                          margin: const EdgeInsets.symmetric(vertical: 2),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 5,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0B2540),
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                '${_ageLabel(context, (rowData['year'] as num?)?.toInt() ?? _currentYear)} · ${_fmt.format(count)} ${l.buyAreaTrees}',
                                style: TextStyle(
                                  color: Colors.grey[300],
                                  fontSize: 12,
                                ),
                              ),
                              Text(
                                '~${_fmt.format(per)} ${l.buyAreaPerTree}',
                                style: TextStyle(
                                  color: Colors.grey[500],
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        );
                      }),
                      _row(
                        l.buyAreaSubtotal,
                        '${_fmt.format(_preview!['subtotal'] ?? 0)} đ',
                      ),
                      _row(
                        'VAT',
                        '${_fmt.format(_preview!['vat_amount'] ?? 0)} đ',
                      ),
                      const Divider(color: Color(0xFF223749), height: 14),
                      _row(
                        l.buyAreaTotal,
                        '${_fmt.format(_preview!['total_amount'] ?? 0)} đ',
                        bold: true,
                        color: const Color(0xFF4CAF50),
                        size: 15,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          if (_preview!['will_split'] == true) ...[
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color.fromRGBO(255, 193, 7, 0.10),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: const Color.fromRGBO(255, 193, 7, 0.4),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    l.buyAreaWillSplit('${_preview!['order_count']}'),
                    style: const TextStyle(
                      color: Colors.orangeAccent,
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 6),
                  ..._asList(_preview!['orders_preview']).map(
                    (o) => Padding(
                      padding: const EdgeInsets.symmetric(vertical: 1.5),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            '${l.buyAreaOrderN('${o['index']}', '${_preview!['order_count']}')} · ${_fmt.format(o['tree_count'] ?? 0)} ${l.buyAreaTrees}',
                            style: TextStyle(
                              color: Colors.orange[200],
                              fontSize: 12,
                            ),
                          ),
                          Text(
                            '${_fmt.format(o['total_amount'] ?? 0)} đ',
                            style: TextStyle(
                              color: Colors.orange[100],
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 10),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.schedule, size: 14, color: Colors.grey[500]),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  l.buyAreaTimeoutNote('$timeout'),
                  style: TextStyle(color: Colors.grey[400], fontSize: 12),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            l.buyAreaPriceNote,
            style: TextStyle(color: Colors.grey[500], fontSize: 11),
          ),
          const SizedBox(height: 8),
          OrderTermsConfirmation(
            confirmed: _terms,
            onChanged: (v) {
              if (!_creating) setState(() => _terms = v);
            },
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              onPressed:
                  _creating ||
                          _loadingPaymentMethod ||
                          _transferPaymentMethodId == null ||
                          !_terms
                      ? null
                      : _submit,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4CAF50),
                foregroundColor: Colors.white,
                disabledBackgroundColor: const Color.fromRGBO(
                  76,
                  175,
                  80,
                  0.35,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              child:
                  _creating
                      ? Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Text(
                            l.buyAreaCreating,
                            style: const TextStyle(fontSize: 15),
                          ),
                        ],
                      )
                      : Text(
                        l.buyAreaBuyButton(
                          _fmt.format(_preview!['total_amount'] ?? 0),
                        ),
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildResult(AppLocalizations l) {
    final orders = _asList(_result!['orders']);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color.fromRGBO(76, 175, 80, 0.12),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: const Color.fromRGBO(76, 175, 80, 0.4)),
          ),
          child: Row(
            children: [
              const Icon(
                Icons.check_circle,
                color: Color(0xFF4CAF50),
                size: 20,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  l.buyAreaCreated(
                    '${_result!['order_count']}',
                    _fmt.format(_result!['total_amount'] ?? 0),
                  ),
                  style: const TextStyle(
                    color: Color(0xFF4CAF50),
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        if (_expired)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color.fromRGBO(244, 67, 54, 0.12),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(
                color: const Color.fromRGBO(244, 67, 54, 0.45),
              ),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.warning_amber_rounded,
                  color: Colors.redAccent,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    l.buyAreaExpired,
                    style: const TextStyle(
                      color: Colors.redAccent,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          )
        else
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: const Color.fromRGBO(255, 193, 7, 0.10),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color.fromRGBO(255, 193, 7, 0.4)),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.timer_outlined,
                  color: Colors.orangeAccent,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    l.buyAreaPayWithin(
                      '${_result!['payment_timeout_minutes']}',
                    ),
                    style: const TextStyle(
                      color: Colors.orangeAccent,
                      fontSize: 12,
                    ),
                  ),
                ),
                Text(
                  _remainText,
                  style: const TextStyle(
                    color: Colors.orangeAccent,
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    fontFeatures: [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
          ),
        const SizedBox(height: 14),
        ...orders.asMap().entries.map((entry) {
          final i = entry.key;
          final o = entry.value;
          return Opacity(
            opacity: _expired ? 0.5 : 1,
            child: Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFF12202A),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${l.buyAreaOrderN('${i + 1}', '${orders.length}')} · ${_fmt.format(o['tree_count'] ?? 0)} ${l.buyAreaTrees}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w600,
                            fontSize: 13,
                          ),
                        ),
                        Text(
                          '${o['order_no']}',
                          style: TextStyle(
                            color: Colors.grey[500],
                            fontSize: 11,
                          ),
                        ),
                        Text(
                          '${_fmt.format(o['total_amount'] ?? 0)} đ',
                          style: const TextStyle(
                            color: Color(0xFF4CAF50),
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),
                  ElevatedButton(
                    onPressed:
                        _expired
                            ? null
                            : () {
                              Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder:
                                      (_) => OrderSuccessPage(
                                        orderId: '${o['id']}',
                                      ),
                                ),
                              );
                            },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4CAF50),
                      foregroundColor: Colors.white,
                      minimumSize: const Size(0, 40),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                    ),
                    child: Text(l.buyAreaPayNow),
                  ),
                ],
              ),
            ),
          );
        }),
        if (orders.length > 1 && !_expired)
          Text(
            l.buyAreaPayEachNote,
            style: TextStyle(color: Colors.grey[500], fontSize: 11),
          ),
      ],
    );
  }

  InputDecoration _inputDecoration() => InputDecoration(
    filled: true,
    fillColor: const Color(0xFF12202A),
    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(8),
      borderSide: BorderSide.none,
    ),
  );
}
