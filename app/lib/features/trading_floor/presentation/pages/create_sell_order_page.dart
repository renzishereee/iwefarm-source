import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:iwefarm/core/network/api_client.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/select_plant_page.dart';
import 'package:intl/intl.dart';

class CreateSellOrderPage extends StatefulWidget {
  final int? initialProductId;
  const CreateSellOrderPage({super.key, this.initialProductId});

  @override
  State<CreateSellOrderPage> createState() => _CreateSellOrderPageState();
}

class _CreateSellOrderPageState extends State<CreateSellOrderPage> {
  final _formKey = GlobalKey<FormState>();
  final _productIdCtl = TextEditingController();
  final _priceCtl = TextEditingController();
  final _tradingTimeCtl = TextEditingController(text: '15');
  static const List<int> _durationOptions = [1, 3, 7, 15, 30];
  int _durationDays = 7;
  bool _taxTermsAccepted = false;
  final _bankingIdCtl = TextEditingController();

  bool _usePoint = true;
  bool _useBanking = false;
  bool _isSubmitting = false;
  Map<String, dynamic>? _selectedPlant;
  Map<String, dynamic>? _listedPrice;
  Map<String, dynamic>? _resaleQuote;
  int? _pctPick;
  List<dynamic>? _myBanks;
  int? _selectedProductId;
  int? _selectedBankingId;
  bool _loadingData = true;

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  int? _asNullableInt(dynamic value) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '');
  }

  @override
  void dispose() {
    _productIdCtl.dispose();
    _priceCtl.dispose();
    _tradingTimeCtl.dispose();
    _bankingIdCtl.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _loadUserData();
    if (widget.initialProductId != null) {
      _selectedProductId = widget.initialProductId;
      _productIdCtl.text = widget.initialProductId.toString();
    }
  }

  Future<void> _loadUserData() async {
    setState(() => _loadingData = true);
    final banks = await TradingFloorService.fetchMyBanks();
    if (mounted) {
      setState(() {
        _myBanks = banks;
        if (_myBanks != null && _myBanks!.isNotEmpty) {
          final first = _asMap(_myBanks!.first);
          _selectedBankingId = _asNullableInt(first['id']);
          _bankingIdCtl.text = _selectedBankingId?.toString() ?? '';
        }
        _loadingData = false;
      });
    }
  }

  Future<void> _selectPlant() async {
    final result = await Navigator.of(context).push<Map<String, dynamic>>(
      MaterialPageRoute(builder: (_) => const SelectPlantPage()),
    );
    if (result != null && mounted) {
      setState(() {
        _selectedPlant = result;
        _listedPrice = null;
        _resaleQuote = null;
        _pctPick = null;
        _selectedProductId = _asNullableInt(result['id']);
        _productIdCtl.text = _selectedProductId?.toString() ?? '';
      });
      _fetchListedPrice();
      _fetchResaleQuote();
    }
  }

  Widget _buildInfoRow(String label, String value, {bool highlight = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: TextStyle(color: Colors.grey[400], fontSize: 12)),
          Text(
            value,
            style: TextStyle(
              color: highlight ? const Color(0xFF4CAF50) : Colors.grey[100],
              fontSize: 12,
              fontWeight: highlight ? FontWeight.bold : FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }

  String? _getPlantImageUrl(Map<String, dynamic> plant) {
    final images = plant['images'];
    if (images is List && images.isNotEmpty) {
      final first = images.first?.toString() ?? '';
      return first.isEmpty ? null : first;
    }
    return null;
  }

  String _getPlantLocation(Map<String, dynamic> plant) {
    final gardenName = plant['garden_name']?.toString();
    final bedName = plant['bed_name']?.toString();
    final cellNumber = plant['cell_number'];

    String location = '';
    if (gardenName != null && gardenName.isNotEmpty) {
      location = gardenName;
      if (bedName != null && bedName.isNotEmpty) {
        location += ' • $bedName';
      }
      if (cellNumber != null) {
        location +=
            ' • ${AppLocalizations.of(context)!.createSellOrderPageCellLabel(cellNumber)}';
      }
    } else {
      location = AppLocalizations.of(context)!.createSellOrderPageNoLocation;
    }
    return location;
  }

  Future<void> _fetchResaleQuote() async {
    final plantId = _selectedPlant?['id'];
    if (plantId == null) return;
    try {
      final response = await ApiClient.get(
        '/sell-orders/resale-price',
        queryParameters: {'product_id': '$plantId'},
        authenticated: true,
      );
      if (response.statusCode == 200) {
        final body = jsonDecode(response.body);
        if (mounted && body is Map && body['success'] == true) {
          final data = Map<String, dynamic>.from(body['data']);
          if (((data['suggested_price'] as num?) ?? 0) > 0) {
            setState(() => _resaleQuote = data);
          }
        }
      }
    } catch (_) {
    }
  }

  Future<void> _fetchListedPrice() async {
    final birth = _selectedPlant?['birth_date']?.toString();
    if (birth == null || birth.isEmpty) return;
    try {
      final response = await ApiClient.get(
        '/price-schedule/current',
        queryParameters: {'birth_date': birth.split('T').first},
      );
      if (response.statusCode == 200) {
        final body = jsonDecode(response.body);
        if (mounted && body is Map && body['success'] == true) {
          setState(() => _listedPrice = Map<String, dynamic>.from(body['data']));
        }
      }
    } catch (_) {
    }
  }

  int _numOf(dynamic v) => (v is num) ? v.round() : int.tryParse('$v') ?? 0;

  Map<String, dynamic>? _quoteService(String type) {
    final list = _resaleQuote?['services'];
    if (list is! List) return null;
    for (final e in list) {
      if (e is Map && e['service_type'] == type) return Map<String, dynamic>.from(e);
    }
    return null;
  }

  Color _remainColor(int? days) {
    if (days == null) return Colors.grey.shade400;
    if (days <= 30) return Colors.redAccent;
    if (days <= 90) return Colors.orange;
    return const Color(0xFF4CAF50);
  }

  bool get _hasResaleQuote => _numOf(_resaleQuote?['suggested_price']) > 0;

  int? get _suggestedPrice {
    if (_hasResaleQuote) return _numOf(_resaleQuote!['suggested_price']);
    final d = _listedPrice;
    if (d == null) return null;
    return _numOf(d['base_price']) + _numOf(d['care_fee']) + _numOf(d['guarantee_fee']);
  }

  void _applyPct(int pct) {
    final base = _suggestedPrice;
    if (base == null) return;
    final price = (base * (1 + pct / 100)).round();
    final formatted = NumberFormat('#,###', 'en_US').format(price);
    setState(() {
      _pctPick = pct;
      _priceCtl.value = TextEditingValue(
        text: formatted,
        selection: TextSelection.collapsed(offset: formatted.length),
      );
    });
  }

  String _fmtDate(dynamic v) {
    final s = v?.toString();
    if (s == null || s.isEmpty) return '—';
    final d = DateTime.tryParse(s);
    if (d == null) return s;
    return '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}/${d.year}';
  }

  Map<String, dynamic>? _serviceOf(String type) {
    for (final svc in _getAllServices(_selectedPlant ?? const {})) {
      final st = svc['status']?.toString();
      if (svc['service_type'] == type && (st == 'active' || st == 'extended')) {
        return svc;
      }
    }
    return null;
  }

  List<Map<String, dynamic>> _getAllServices(Map<String, dynamic> plant) {
    final services = plant['product_services'];
    if (services is List) {
      return services
          .whereType<Map>()
          .map((item) => Map<String, dynamic>.from(item))
          .toList();
    }
    return [];
  }

  String _getServiceLabel(String serviceType) {
    switch (serviceType) {
      case 'care':
        return AppLocalizations.of(context)!.createSellOrderPageServiceCare;
      case 'insurance':
        return AppLocalizations.of(
          context,
        )!.createSellOrderPageServiceInsurance;
      default:
        return serviceType;
    }
  }

  int _getDaysRemaining(String? endDateStr) {
    if (endDateStr == null) return 0;
    final endDate = DateTime.tryParse(endDateStr);
    if (endDate == null) return 0;
    final now = DateTime.now();
    return (endDate.difference(now).inMinutes / 1440).ceil();
  }

  Widget _buildServiceTags(List<Map<String, dynamic>> services) {
    if (services.isEmpty) return const SizedBox.shrink();
    return Wrap(
      spacing: 6,
      runSpacing: 4,
      children:
          services.map((s) {
            final type = s['service_type']?.toString() ?? '';
            final serviceStatus = s['status']?.toString() ?? '';
            final endDateStr = s['end_date']?.toString();
            final daysRemaining = _getDaysRemaining(endDateStr);

            Color tagColor;
            String label;

            if (serviceStatus == 'cancelled') {
              tagColor = Colors.grey;
              label = AppLocalizations.of(
                context,
              )!.createSellOrderPageServiceCancelled(_getServiceLabel(type));
            } else if (serviceStatus == 'expired') {
              tagColor = Colors.red;
              label = '${_getServiceLabel(type)}: Hết hạn';
            } else {
              final isWarning = daysRemaining > 0 && daysRemaining <= 30;
              if (daysRemaining <= 0) {
                tagColor = Colors.red;
                label = AppLocalizations.of(
                  context,
                )!.createSellOrderPageServiceExpired(_getServiceLabel(type));
              } else if (isWarning) {
                tagColor = Colors.orange;
                label = AppLocalizations.of(
                  context,
                )!.createSellOrderPageServiceDaysLeft(
                  _getServiceLabel(type),
                  daysRemaining,
                );
              } else {
                tagColor = const Color(0xFF4CAF50);
                label = AppLocalizations.of(
                  context,
                )!.createSellOrderPageServiceDaysLeft(
                  _getServiceLabel(type),
                  daysRemaining,
                );
              }
            }

            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(
                color: tagColor.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(4),
              ),
              child: Text(
                label,
                style: TextStyle(
                  color: tagColor,
                  fontSize: 11,
                  fontWeight: FontWeight.w500,
                ),
              ),
            );
          }).toList(),
    );
  }

  void _onPriceChanged(String value) {
    if (_pctPick != null) setState(() => _pctPick = null);
    final digits = value.replaceAll(RegExp(r'[^0-9]'), '');

    if (digits.isEmpty) {
      if (_priceCtl.text.isNotEmpty) {
        _priceCtl.value = const TextEditingValue(text: '');
      }
      return;
    }

    try {
      final formatted = NumberFormat(
        '#,###',
        'en_US',
      ).format(int.parse(digits));
      if (formatted != value) {
        _priceCtl.value = TextEditingValue(
          text: formatted,
          selection: TextSelection.collapsed(offset: formatted.length),
        );
      }
    } catch (_) {
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    if (_selectedProductId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.createSellOrderPageSelectPlantError),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    final productId = _selectedProductId!;
    final priceString = _priceCtl.text.replaceAll(RegExp(r'[^0-9]'), '');
    final price = int.tryParse(priceString) ?? 0;
    final tradingTime = _durationDays * 1440;
    final bankingId =
        _bankingIdCtl.text.trim().isEmpty
            ? null
            : int.tryParse(_bankingIdCtl.text.trim());
    final methods = <String>[];
    if (_usePoint) methods.add('point');
    if (_useBanking) methods.add('banking');

    if (methods.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.createSellOrderPageSelectPaymentError),
        ),
      );
      return;
    }

    if (!_taxTermsAccepted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.createSellOrderPageTaxTermsRequired),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    setState(() => _isSubmitting = true);
    final res = await TradingFloorService.createSellOrder(
      productId: productId,
      price: price,
      tradingTime: tradingTime,
      durationDays: _durationDays,
      taxTermsAccepted: true,
      paymentMethods: methods,
      bankingId: bankingId,
    );
    if (!mounted) return;
    setState(() => _isSubmitting = false);
    if (res != null && res['success'] == true && res['data'] != null) {
      final sellOrder = res['data']['sellOrder'];
      final id = '${sellOrder != null ? (sellOrder['id'] ?? '') : ''}';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.createSellOrderPageCreateSuccess(id)),
          backgroundColor: const Color(0xFF4CAF50),
        ),
      );
      Navigator.of(context).pop();
    } else {
      String errorMessage = AppLocalizations.of(context)!.createSellOrderPageCreateFailed;
      if (res != null && res['message'] != null) {
        errorMessage = res['message'].toString();
      }
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(errorMessage),
          backgroundColor: Colors.red,
          duration: const Duration(seconds: 4),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(title: AppLocalizations.of(context)!.createSellOrderPageTitle, showBackButton: true),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF0F2B3E),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: const Color.fromRGBO(255, 255, 255, 0.04),
              ),
            ),
            child: Form(
              key: _formKey,
              child: Column(
                children: [
                  if (_loadingData)
                    const Padding(
                      padding: EdgeInsets.only(bottom: 8.0),
                      child: LinearProgressIndicator(
                        valueColor: AlwaysStoppedAnimation(Color(0xFF4CAF50)),
                        backgroundColor: Colors.transparent,
                      ),
                    ),
                  GestureDetector(
                    onTap: _selectPlant,
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color.fromRGBO(255, 255, 255, 0.02),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: const Color.fromRGBO(255, 255, 255, 0.04),
                        ),
                      ),
                      child: Row(
                        children: [
                          if (_selectedPlant != null) ...[
                            ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child:
                                  _getPlantImageUrl(_selectedPlant!) != null
                                      ? Image.network(
                                        _getPlantImageUrl(_selectedPlant!)!,
                                        width: 60,
                                        height: 60,
                                        fit: BoxFit.cover,
                                        errorBuilder:
                                            (_, __, ___) => Container(
                                              width: 60,
                                              height: 60,
                                              color: Colors.grey[800],
                                              child: const Icon(
                                                Icons.eco,
                                                color: Colors.grey,
                                              ),
                                            ),
                                      )
                                      : Container(
                                        width: 60,
                                        height: 60,
                                        color: Colors.grey[800],
                                        child: const Icon(
                                          Icons.eco,
                                          color: Colors.grey,
                                          size: 30,
                                        ),
                                      ),
                            ),
                            const SizedBox(width: 12),
                          ],
                          Expanded(
                            child:
                                _selectedPlant == null
                                    ? Text(
                                      AppLocalizations.of(context)!.createSellOrderPageSelectPlantHint,
                                      style: TextStyle(
                                        color: Colors.grey[400],
                                        fontSize: 16,
                                      ),
                                    )
                                    : Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          _selectedPlant!['name']?.toString() ??
                                              AppLocalizations.of(context)!.createSellOrderPageNoName,
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 16,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Row(
                                          children: [
                                            Container(
                                              padding:
                                                  const EdgeInsets.symmetric(
                                                    horizontal: 8,
                                                    vertical: 2,
                                                  ),
                                              decoration: BoxDecoration(
                                                color: const Color(
                                                  0xFF4CAF50,
                                                ).withValues(alpha: 0.15),
                                                borderRadius:
                                                    BorderRadius.circular(4),
                                              ),
                                              child: Text(
                                                AppLocalizations.of(context)!.createSellOrderPagePlantAge(_selectedPlant!['age'] ?? '?'),
                                                style: const TextStyle(
                                                  color: Color(0xFF4CAF50),
                                                  fontSize: 12,
                                                  fontWeight: FontWeight.w500,
                                                ),
                                              ),
                                            ),
                                            if ((_selectedPlant!['status']
                                                        ?.toString() ??
                                                    '')
                                                .isNotEmpty) ...[
                                              const SizedBox(width: 6),
                                              Container(
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                      horizontal: 8,
                                                      vertical: 2,
                                                    ),
                                                decoration: BoxDecoration(
                                                  color: Colors.blue.withValues(
                                                    alpha: 0.15,
                                                  ),
                                                  borderRadius:
                                                      BorderRadius.circular(4),
                                                ),
                                                child: Text(
                                                  _selectedPlant!['status']
                                                      .toString(),
                                                  style: const TextStyle(
                                                    color: Colors.blue,
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.w500,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          _getPlantLocation(_selectedPlant!),
                                          style: TextStyle(
                                            color: Colors.grey[400],
                                            fontSize: 13,
                                          ),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        if (_getAllServices(
                                          _selectedPlant!,
                                        ).isNotEmpty) ...[
                                          const SizedBox(height: 4),
                                          _buildServiceTags(
                                            _getAllServices(_selectedPlant!),
                                          ),
                                        ],
                                      ],
                                    ),
                          ),
                          Icon(Icons.chevron_right, color: Colors.grey[400]),
                        ],
                      ),
                    ),
                  ),
                  if (_selectedPlant != null) ...[
                    const SizedBox(height: 12),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color.fromRGBO(255, 255, 255, 0.06),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _buildInfoRow(
                            AppLocalizations.of(context)!.createSellOrderPageTreeCode,
                            '${(_selectedPlant!['code']?.toString().isNotEmpty ?? false) ? _selectedPlant!['code'] : '#${_selectedPlant!['id']}'}',
                          ),
                          if (_selectedPlant!['birth_date'] != null)
                            _buildInfoRow(
                              AppLocalizations.of(context)!.createSellOrderPageBirthDate,
                              '${_fmtDate(_selectedPlant!['birth_date'])}'
                              '${_listedPrice != null ? ' (${_listedPrice!['day_age']} ${AppLocalizations.of(context)!.createSellOrderPageDays})' : ''}',
                            ),
                          ...['care', 'insurance'].map((type) {
                            final q = _quoteService(type);
                            final legacy = _serviceOf(type);
                            if (q == null && legacy == null) return const SizedBox.shrink();
                            final label = type == 'care'
                                ? AppLocalizations.of(context)!.createSellOrderPageCareExpiry
                                : AppLocalizations.of(context)!.createSellOrderPageProtectExpiry;
                            final endDate = q?['end_date'] ?? legacy?['end_date'];
                            final days = q == null ? null : _numOf(q['days_remaining']);
                            return Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 2),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text(label, style: TextStyle(color: Colors.grey[400], fontSize: 12)),
                                      Row(
                                        children: [
                                          Text(
                                            _fmtDate(endDate),
                                            style: TextStyle(color: Colors.grey[100], fontSize: 12, fontWeight: FontWeight.w500),
                                          ),
                                          if (days != null) ...[
                                            const SizedBox(width: 4),
                                            Text(
                                              AppLocalizations.of(context)!.createSellOrderPageDaysLeft('$days'),
                                              style: TextStyle(
                                                color: _remainColor(days),
                                                fontSize: 12,
                                                fontWeight: FontWeight.w600,
                                              ),
                                            ),
                                          ],
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                if (q?['last_paid_at'] != null)
                                  Padding(
                                    padding: const EdgeInsets.only(bottom: 2),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          AppLocalizations.of(context)!.createSellOrderPageLastPaid,
                                          style: TextStyle(color: Colors.grey[500], fontSize: 11),
                                        ),
                                        Text(
                                          _fmtDate(q!['last_paid_at']),
                                          style: TextStyle(color: Colors.grey[400], fontSize: 11),
                                        ),
                                      ],
                                    ),
                                  ),
                              ],
                            );
                          }),
                          if (_suggestedPrice != null)
                            _buildInfoRow(
                              _hasResaleQuote
                                  ? AppLocalizations.of(context)!.createSellOrderPageResaleStandard
                                  : AppLocalizations.of(context)!.createSellOrderPageListedToday,
                              '${NumberFormat('#,###', 'en_US').format(_suggestedPrice)} đ',
                              highlight: true,
                            ),
                          if (_hasResaleQuote)
                            Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Text(
                                AppLocalizations.of(context)!.createSellOrderPageResaleBreakdown(
                                  NumberFormat('#,###', 'en_US').format(_numOf(_resaleQuote!['age_price'])),
                                  NumberFormat('#,###', 'en_US')
                                      .format(_numOf(_resaleQuote!['service_fee_remaining'])),
                                ),
                                style: TextStyle(color: Colors.grey[500], fontSize: 11),
                              ),
                            ),
                          if (_hasResaleQuote && _resaleQuote!['price_band_enabled'] == true)
                            Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Text(
                                AppLocalizations.of(context)!.createSellOrderPageResaleBandHint(
                                  NumberFormat('#,###', 'en_US').format(_numOf(_resaleQuote!['min_price'])),
                                  NumberFormat('#,###', 'en_US').format(_numOf(_resaleQuote!['max_price'])),
                                ),
                                style: TextStyle(color: Colors.grey[500], fontSize: 11),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                  if (_suggestedPrice != null) ...[
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final pct in const [-10, -5, 0, 5, 10])
                          ChoiceChip(
                            label: Text(
                              pct == 0
                                  ? AppLocalizations.of(context)!.createSellOrderPagePctListed
                                  : '${pct > 0 ? '+' : ''}$pct%',
                              style: TextStyle(
                                fontSize: 12,
                                color: _pctPick == pct ? Colors.white : Colors.grey[300],
                              ),
                            ),
                            selected: _pctPick == pct,
                            onSelected: (_) => _applyPct(pct),
                            selectedColor: const Color(0xFF4CAF50),
                            checkmarkColor: Colors.white,
                            backgroundColor: const Color(0xFF12202A),
                            surfaceTintColor: Colors.transparent,
                          ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 12),
                  _buildTextField(
                    controller: _priceCtl,
                    label: AppLocalizations.of(context)!.createSellOrderPagePriceLabel,
                    keyboardType: TextInputType.number,
                    validator:
                        (v) =>
                            (v == null || v.trim().isEmpty) ? AppLocalizations.of(context)!.createSellOrderPagePriceRequired : null,
                    onChanged: _onPriceChanged,
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<int>(
                    value: _durationDays,
                    isExpanded: true,
                    dropdownColor: const Color(0xFF0F2B3E),
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      labelText: AppLocalizations.of(context)!.createSellOrderPageDurationLabel,
                      labelStyle: TextStyle(color: Colors.grey[400]),
                      filled: true,
                      fillColor: const Color(0xFF12202A),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(8),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    items: _durationOptions
                        .map((d) => DropdownMenuItem<int>(
                              value: d,
                              child: Text(
                                AppLocalizations.of(context)!.createSellOrderPageDurationDays('$d'),
                              ),
                            ))
                        .toList(),
                    onChanged: _isSubmitting
                        ? null
                        : (v) => setState(() => _durationDays = v ?? 7),
                  ),
                  const SizedBox(height: 6),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      AppLocalizations.of(context)!.createSellOrderPageDurationHelp,
                      style: TextStyle(color: Colors.grey[500], fontSize: 11),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      AppLocalizations.of(context)!.createSellOrderPagePaymentMethodTitle,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  CheckboxListTile(
                    value: _usePoint,
                    onChanged: (v) => setState(() => _usePoint = v ?? false),
                    title: Text(
                      AppLocalizations.of(context)!.createSellOrderPagePointMethod,
                      style: TextStyle(color: Colors.grey[200]),
                    ),
                    controlAffinity: ListTileControlAffinity.trailing,
                    activeColor: const Color(0xFF4CAF50),
                  ),
                  CheckboxListTile(
                    value: _useBanking,
                    onChanged: (v) => setState(() => _useBanking = v ?? false),
                    title: Text(
                      AppLocalizations.of(context)!.createSellOrderPageBankingMethod,
                      style: TextStyle(color: Colors.grey[200]),
                    ),
                    controlAffinity: ListTileControlAffinity.trailing,
                    activeColor: const Color(0xFF4CAF50),
                  ),
                  if (_useBanking) ...[
                    const SizedBox(height: 8),
                    if (_myBanks == null || _myBanks!.isEmpty)
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.orange.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: Colors.orange.withValues(alpha: 0.3),
                          ),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.warning_amber_rounded,
                              color: Colors.orange,
                              size: 20,
                            ),
                            SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                AppLocalizations.of(context)!.createSellOrderPageNoBankWarning,
                                style: const TextStyle(
                                  color: Colors.orange,
                                  fontSize: 14,
                                ),
                              ),
                            ),
                          ],
                        ),
                      )
                    else
                      DropdownButtonFormField<int>(
                        value: _selectedBankingId,
                        dropdownColor: const Color(0xFF0F2B3E),
                        style: const TextStyle(color: Colors.white),
                        decoration: InputDecoration(
                          labelText: AppLocalizations.of(context)!.createSellOrderPageSelectBankLabel,
                          labelStyle: TextStyle(color: Colors.grey[300]),
                          filled: true,
                          fillColor: const Color.fromRGBO(255, 255, 255, 0.02),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 12,
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(
                              color: Color.fromRGBO(160, 36, 36, 0.967),
                              width: 1.5,
                            ),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(
                              color: Color(0xFF4CAF50),
                              width: 2,
                            ),
                          ),
                        ),
                        items:
                            _myBanks!
                                .map((b) {
                                  final map = _asMap(b);
                                  final id = _asNullableInt(map['id']);
                                  if (id == null) return null;
                                  final title =
                                      (map['bank_name'] ??
                                              map['name'] ??
                                              map['shortName'] ??
                                              'ID $id')
                                          .toString();
                                  return DropdownMenuItem<int>(
                                    value: id,
                                    child: Text(
                                      title,
                                      style: const TextStyle(
                                        color: Colors.white,
                                      ),
                                    ),
                                  );
                                })
                                .whereType<DropdownMenuItem<int>>()
                                .toList(),
                        onChanged: (v) {
                          setState(() {
                            _selectedBankingId = v;
                            _bankingIdCtl.text = v?.toString() ?? '';
                          });
                        },
                      ),
                  ],
                  const SizedBox(height: 16),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: const Color.fromRGBO(255, 193, 7, 0.10),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color.fromRGBO(255, 193, 7, 0.45)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SizedBox(
                              width: 24,
                              height: 24,
                              child: Checkbox(
                                value: _taxTermsAccepted,
                                activeColor: const Color(0xFF4CAF50),
                                onChanged: _isSubmitting
                                    ? null
                                    : (v) => setState(() => _taxTermsAccepted = v ?? false),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: GestureDetector(
                                onTap: _isSubmitting
                                    ? null
                                    : () => setState(() => _taxTermsAccepted = !_taxTermsAccepted),
                                child: Text(
                                  AppLocalizations.of(context)!.createSellOrderPageTaxTermsAccept,
                                  style: TextStyle(color: Colors.grey[200], fontSize: 12, height: 1.4),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Padding(
                          padding: const EdgeInsets.only(left: 32),
                          child: Text(
                            AppLocalizations.of(context)!.createSellOrderPageTaxTermsNote,
                            style: TextStyle(color: Colors.grey[500], fontSize: 11, height: 1.4),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed:
                          _isSubmitting ||
                                  !_taxTermsAccepted ||
                                  (_useBanking &&
                                      (_myBanks == null || _myBanks!.isEmpty))
                              ? null
                              : _submit,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4CAF50),
                        foregroundColor: Colors.black,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        child:
                            _isSubmitting
                                ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    color: Colors.black,
                                    strokeWidth: 2,
                                  ),
                                )
                                : Text(
                                  AppLocalizations.of(context)!.createSellOrderPageSubmitButton,
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    TextInputType keyboardType = TextInputType.text,
    String? Function(String?)? validator,
    void Function(String)? onChanged,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      validator: validator,
      onChanged: onChanged,
      style: const TextStyle(color: Colors.white),
      decoration: InputDecoration(
        labelText: label,
        labelStyle: TextStyle(color: Colors.grey[300]),
        filled: true,
        fillColor: const Color.fromRGBO(255, 255, 255, 0.02),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(
            color: Color.fromRGBO(255, 255, 255, 0.04),
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color.fromRGBO(76, 175, 80, 0.9)),
        ),
      ),
    );
  }
}
