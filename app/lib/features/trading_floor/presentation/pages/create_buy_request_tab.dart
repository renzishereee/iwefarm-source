import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/features/trading_floor/services/trading_floor_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/pin/services/pin_guard.dart';

class CreateBuyRequestTab extends StatefulWidget {
  const CreateBuyRequestTab({super.key});

  @override
  State<CreateBuyRequestTab> createState() => _CreateBuyRequestTabState();
}

class _CreateBuyRequestTabState extends State<CreateBuyRequestTab> {
  final _formKey = GlobalKey<FormState>();
  final _ageCtl = TextEditingController();
  final _plantStatusCtl = TextEditingController();
  final _priceCtl = TextEditingController();
  final _quantityCtl = TextEditingController(text: '1');
  final _tradingTimeCtl = TextEditingController(text: '30');
  static const List<int> _buyDurationOptions = [1, 3, 7, 15, 30];
  static const List<int> _buyPctOptions = [-10, -5, 0, 5, 10];
  int _durationDays = 7;
  String _plantType = 'ginseng';
  List<Map<String, dynamic>> _plantTypes = [
    {'code': 'ginseng', 'label': 'Sâm Ngọc Linh'},
  ];
  int? _marketRef;
  int? _pctPick;
  bool _bandOn = false;
  int? _bandMin;
  int? _bandMax;
  int? _lowestAsk;
  String _matchMode = 'auto';
  final _noteCtl = TextEditingController();

  bool _loading = true;
  bool _submitting = false;
  String _paymentMethod = 'point';
  List<Map<String, dynamic>> _myRequests = [];
  List<Map<String, dynamic>> _matchedRequests = [];
  List<Map<String, dynamic>> _myBanks = [];
  int? _selectedBankingId;

  final _currencyFormatter = NumberFormat('#,###', 'vi_VN');

  @override
  void initState() {
    super.initState();
    _loadData();
    _loadPlantTypes();
    _ageCtl.addListener(_onAgeChanged);
  }

  Future<void> _loadPlantTypes() async {
    final types = await TradingFloorService.fetchPlantTypes();
    if (!mounted || types.isEmpty) return;
    setState(() {
      _plantTypes = types;
      if (!types.any((t) => '${t['code']}' == _plantType)) {
        _plantType = '${types.first['code']}';
      }
    });
  }

  void _onAgeChanged() {
    final years = int.tryParse(_ageCtl.text.trim()) ?? 0;
    if (years <= 0) {
      if (_marketRef != null && mounted)
        setState(() {
          _marketRef = null;
          _pctPick = null;
        });
      return;
    }
    _fetchMarketRef(years);
  }

  Future<void> _fetchMarketRef(int years) async {
    final data = await TradingFloorService.fetchAgeClassPrice(years);
    if (!mounted) return;
    if (data == null) {
      setState(() {
        _marketRef = null;
        _bandMin = null;
        _bandMax = null;
        _lowestAsk = null;
      });
      return;
    }
    int n(dynamic v) => (v is num) ? v.round() : int.tryParse('$v') ?? 0;
    setState(() {
      _marketRef = n(data['listed_price']);
      _bandOn = data['price_band_enabled'] == true;
      _bandMin = n(data['min_price']);
      _bandMax = n(data['max_price']);
      _lowestAsk = data['lowest_ask'] == null ? null : n(data['lowest_ask']);
    });
    if (_pctPick != null) _applyBuyPct(_pctPick!, keepPick: true);
  }

  void _applyBuyPct(int pct, {bool keepPick = false}) {
    final base = _marketRef;
    if (base == null) return;
    final price = (base * (1 + pct / 100)).round();
    final formatted = _currencyFormatter.format(price);
    setState(() {
      _pctPick = pct;
      _priceCtl.value = TextEditingValue(
        text: formatted,
        selection: TextSelection.collapsed(offset: formatted.length),
      );
    });
  }

  bool get _priceOutOfBand {
    if (!_bandOn || _bandMin == null || _bandMax == null) return false;
    final price =
        int.tryParse(_priceCtl.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
    if (price <= 0) return false;
    return price < _bandMin! || price > _bandMax!;
  }

  @override
  void dispose() {
    _ageCtl.removeListener(_onAgeChanged);
    _ageCtl.dispose();
    _plantStatusCtl.dispose();
    _priceCtl.dispose();
    _quantityCtl.dispose();
    _tradingTimeCtl.dispose();
    _noteCtl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    setState(() => _loading = true);

    final results = await Future.wait<dynamic>([
      TradingFloorService.fetchMyBuyRequests(limit: 20),
      TradingFloorService.fetchSellerMatchedBuyRequests(limit: 50),
      TradingFloorService.fetchMyBanks(),
    ]);

    if (!mounted) return;

    final myRequestsResp = _asMap(results[0]);
    final matchedResp = _asMap(results[1]);
    final banksResp = results[2];

    final banks = _asMapList(banksResp);
    setState(() {
      _myRequests = _asMapList(myRequestsResp['data']);
      _matchedRequests = _asMapList(matchedResp['data']);
      _myBanks = banks;
      if (_selectedBankingId == null && banks.isNotEmpty) {
        _selectedBankingId = _asInt(banks.first['id']);
      }
      _loading = false;
    });
  }

  List<Map<String, dynamic>> _asMapList(dynamic value) {
    if (value is! List) return [];
    return value
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? fallback;
  }

  String _formatMoney(dynamic value) {
    return '${_currencyFormatter.format(_asInt(value))} đ';
  }

  String _formatDate(dynamic value) {
    final raw = value?.toString();
    if (raw == null || raw.isEmpty) return '';
    final parsed = DateTime.tryParse(raw);
    if (parsed == null) return raw;
    return DateFormat('dd/MM/yyyy HH:mm').format(parsed);
  }

  String _statusText(String status) {
    switch (status) {
      case 'active':
        return AppLocalizations.of(context)!.createBuyRequestTabStatusActive;
      case 'partially_matched':
        return AppLocalizations.of(
          context,
        )!.createBuyRequestTabStatusPartiallyMatched;
      case 'matched':
        return AppLocalizations.of(context)!.createBuyRequestTabStatusMatched;
      case 'completed':
        return AppLocalizations.of(context)!.createBuyRequestTabStatusCompleted;
      case 'cancelled':
        return AppLocalizations.of(context)!.createBuyRequestTabStatusCancelled;
      default:
        return status;
    }
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'active':
        return const Color(0xFF4CAF50);
      case 'partially_matched':
      case 'matched':
        return Colors.orange;
      case 'completed':
        return Colors.blueGrey;
      case 'cancelled':
        return Colors.redAccent;
      default:
        return Colors.grey;
    }
  }

  String _paymentText(String method) {
    switch (method) {
      case 'banking':
        return AppLocalizations.of(context)!.createBuyRequestTabPaymentBanking;
      case 'point':
        return AppLocalizations.of(context)!.createBuyRequestTabPaymentPoint;
      default:
        return method;
    }
  }

  void _onPriceChanged(String value) {
    final digits = value.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.isEmpty) {
      if (_priceCtl.text.isNotEmpty) {
        _priceCtl.value = const TextEditingValue(text: '');
      }
      return;
    }

    final amount = int.tryParse(digits);
    if (amount == null) return;

    final formatted = NumberFormat('#,###', 'vi_VN').format(amount);
    if (formatted != value) {
      _priceCtl.value = TextEditingValue(
        text: formatted,
        selection: TextSelection.collapsed(offset: formatted.length),
      );
    }
  }

  Future<void> _submitBuyRequest() async {
    if (!_formKey.currentState!.validate()) return;

    if (_priceOutOfBand) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.createBuyRequestTabOutOfBand(
              _currencyFormatter.format(_bandMin),
              _currencyFormatter.format(_bandMax),
            ),
          ),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    final age =
        _ageCtl.text.trim().isEmpty ? null : int.tryParse(_ageCtl.text.trim());
    if (age == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.createBuyRequestTabValidatorAge,
          ),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }
    final price =
        int.tryParse(_priceCtl.text.replaceAll(RegExp(r'[^0-9]'), '')) ?? 0;
    final quantity = int.tryParse(_quantityCtl.text.trim()) ?? 1;
    final tradingTime = _durationDays * 1440;
    String? pin;
    if (requiresPinForImmediateBuyMatch(
      paymentMethod: _paymentMethod,
      matchMode: _matchMode,
    )) {
      final guardedPin = await PinGuard.request(context);
      if (guardedPin == PinGuard.cancelled) return;
      if (guardedPin.isNotEmpty) pin = guardedPin;
    }

    setState(() => _submitting = true);
    final res = await TradingFloorService.createBuyRequest(
      age: age,
      plantStatus: _plantStatusCtl.text,
      price: price,
      quantity: quantity,
      tradingTime: tradingTime,
      plantType: _plantType,
      durationDays: _durationDays,
      pctAdjust: _pctPick,
      matchMode: _matchMode,
      paymentMethod: _paymentMethod,
      note: _noteCtl.text,
      pin: pin,
    );

    if (!mounted) return;
    setState(() => _submitting = false);

    final success = res?['success'] == true;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res?['message']?.toString() ??
              (success
                  ? AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabCreateSuccess
                  : AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabCreateFailed),
        ),
        backgroundColor: success ? Colors.green : Colors.red,
      ),
    );

    if (success) {
      _priceCtl.clear();
      _noteCtl.clear();
      await _loadData();
    }
  }

  Future<void> _cancelBuyRequest(int buyOrderId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            backgroundColor: const Color(0xFF0F2B3E),
            title: Text(
              AppLocalizations.of(
                context,
              )!.createBuyRequestTabCancelDialogTitle,
              style: const TextStyle(color: Colors.white),
            ),
            content: Text(
              AppLocalizations.of(
                context,
              )!.createBuyRequestTabCancelDialogContent,
              style: TextStyle(color: Colors.grey[300]),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: _buildConfirmDialogActions(
              context,
              confirmLabel:
                  AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabCancelConfirm,
              confirmColor: Colors.redAccent,
            ),
          ),
    );
    if (confirmed != true) return;

    final res = await TradingFloorService.cancelBuyRequest(
      buyOrderId: buyOrderId,
    );
    if (!mounted) return;

    final success = res?['success'] == true;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res?['message']?.toString() ??
              (success
                  ? AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabCancelSuccess
                  : AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabCancelFailed),
        ),
        backgroundColor: success ? Colors.green : Colors.red,
      ),
    );
    if (success) await _loadData();
  }

  Future<void> _acceptBuyRequest(
    Map<String, dynamic> buyOrder,
    Map<String, dynamic> product,
  ) async {
    final paymentMethod = buyOrder['payment_method']?.toString() ?? 'point';
    final buyOrderId = _asInt(buyOrder['id']);
    final productId = _asInt(product['id']);

    if (paymentMethod == 'banking' && _selectedBankingId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            AppLocalizations.of(context)!.createBuyRequestTabAddBankBeforeSell,
          ),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            backgroundColor: const Color(0xFF0F2B3E),
            title: Text(
              AppLocalizations.of(context)!.createBuyRequestTabSellDialogTitle,
              style: const TextStyle(color: Colors.white),
            ),
            content: Text(
              AppLocalizations.of(
                context,
              )!.createBuyRequestTabSellDialogContent(
                product['name'] ?? product['code'] ?? productId,
                _formatMoney(buyOrder['price']),
              ),
              style: TextStyle(color: Colors.grey[300]),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: _buildConfirmDialogActions(
              context,
              confirmLabel:
                  AppLocalizations.of(context)!.createBuyRequestTabSellConfirm,
              confirmColor: const Color(0xFF4CAF50),
            ),
          ),
    );
    if (confirmed != true) return;

    final taxTermsAccepted = await _confirmSellerTaxTerms();
    if (taxTermsAccepted != true) return;
    if (!mounted) return;

    final guardPin = await PinGuard.request(context);
    if (guardPin == PinGuard.cancelled) return;

    final res = await TradingFloorService.acceptBuyRequest(
      buyOrderId: buyOrderId,
      productId: productId,
      bankingId: paymentMethod == 'banking' ? _selectedBankingId : null,
      taxTermsAccepted: true,
      pin: guardPin.isEmpty ? null : guardPin,
    );

    if (!mounted) return;
    Navigator.of(context).maybePop();

    final success = res?['success'] == true;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          res?['message']?.toString() ??
              (success
                  ? AppLocalizations.of(context)!.createBuyRequestTabSellSuccess
                  : AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabSellFailed),
        ),
        backgroundColor: success ? Colors.green : Colors.red,
      ),
    );
    if (success) await _loadData();
  }

  Future<bool?> _confirmSellerTaxTerms() {
    bool accepted = false;
    return showDialog<bool>(
      context: context,
      builder:
          (dialogContext) => StatefulBuilder(
            builder:
                (context, setDialogState) => AlertDialog(
                  backgroundColor: const Color(0xFF0F2B3E),
                  title: Text(
                    AppLocalizations.of(
                      context,
                    )!.createBuyRequestTabSellDialogTitle,
                    style: const TextStyle(color: Colors.white),
                  ),
                  content: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      CheckboxListTile(
                        value: accepted,
                        onChanged:
                            (value) =>
                                setDialogState(() => accepted = value == true),
                        controlAffinity: ListTileControlAffinity.leading,
                        contentPadding: EdgeInsets.zero,
                        activeColor: const Color(0xFF4CAF50),
                        title: Text(
                          AppLocalizations.of(
                            context,
                          )!.createSellOrderPageTaxTermsAccept,
                          style: TextStyle(
                            color: Colors.grey[200],
                            fontSize: 13,
                          ),
                        ),
                      ),
                      Text(
                        AppLocalizations.of(
                          context,
                        )!.createSellOrderPageTaxTermsNote,
                        style: TextStyle(color: Colors.grey[400], fontSize: 12),
                      ),
                    ],
                  ),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.of(dialogContext).pop(false),
                      child: Text(
                        AppLocalizations.of(context)!.createBuyRequestTabClose,
                      ),
                    ),
                    ElevatedButton(
                      onPressed:
                          accepted
                              ? () => Navigator.of(dialogContext).pop(true)
                              : null,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF4CAF50),
                        foregroundColor: Colors.white,
                      ),
                      child: Text(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabSellConfirm,
                      ),
                    ),
                  ],
                ),
          ),
    );
  }

  List<Widget> _buildConfirmDialogActions(
    BuildContext dialogContext, {
    required String confirmLabel,
    required Color confirmColor,
  }) {
    return [
      _buildDialogActionButton(
        label: AppLocalizations.of(dialogContext)!.createBuyRequestTabClose,
        onPressed: () => Navigator.of(dialogContext).pop(false),
        foregroundColor: Colors.grey[300]!,
      ),
      _buildDialogActionButton(
        label: confirmLabel,
        onPressed: () => Navigator.of(dialogContext).pop(true),
        backgroundColor: confirmColor,
        foregroundColor: Colors.white,
      ),
    ];
  }

  Widget _buildDialogActionButton({
    required String label,
    required VoidCallback onPressed,
    required Color foregroundColor,
    Color? backgroundColor,
  }) {
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(8),
    );
    final child = Text(
      label,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      textAlign: TextAlign.center,
    );

    if (backgroundColor != null) {
      return ElevatedButton(
        onPressed: onPressed,
        style: ElevatedButton.styleFrom(
          backgroundColor: backgroundColor,
          foregroundColor: foregroundColor,
          minimumSize: const Size.fromHeight(46),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          shape: shape,
        ),
        child: child,
      );
    }

    return OutlinedButton(
      onPressed: onPressed,
      style: OutlinedButton.styleFrom(
        foregroundColor: foregroundColor,
        side: BorderSide(color: foregroundColor.withValues(alpha: 0.5)),
        minimumSize: const Size.fromHeight(46),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        shape: shape,
      ),
      child: child,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _loadData,
          child:
              _loading
                  ? const Center(
                    child: CircularProgressIndicator(color: Color(0xFF4CAF50)),
                  )
                  : ListView(
                    padding: const EdgeInsets.all(12),
                    children: [
                      _buildCreateForm(),
                      const SizedBox(height: 14),
                      _buildSectionHeader(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabMyRequestsHeader,
                      ),
                      if (_myRequests.isEmpty)
                        _buildEmptyBox(
                          AppLocalizations.of(
                            context,
                          )!.createBuyRequestTabNoMyRequests,
                        )
                      else
                        ..._myRequests.map(_buildMyRequestCard),
                      const SizedBox(height: 14),
                      _buildSectionHeader(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabMatchedHeader,
                      ),
                      if (_matchedRequests.isEmpty)
                        _buildEmptyBox(
                          AppLocalizations.of(
                            context,
                          )!.createBuyRequestTabNoMatchedRequests,
                        )
                      else
                        ..._matchedRequests.map(_buildMatchedRequestCard),
                    ],
                  ),
        ),
      ),
    );
  }

  Widget _buildCreateForm() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color.fromRGBO(255, 255, 255, 0.06)),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppLocalizations.of(context)!.createBuyRequestTabFormTitle,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<int>(
                    value: int.tryParse(_ageCtl.text.trim()),
                    isExpanded: true,
                    dropdownColor: const Color(0xFF0F2B3E),
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      labelText:
                          AppLocalizations.of(
                            context,
                          )!.createBuyRequestTabFieldAge,
                      labelStyle: TextStyle(color: Colors.grey[400]),
                      filled: true,
                      fillColor: const Color(0xFF12202A),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(8),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    items:
                        [1, 2, 3, 4, 5]
                            .map(
                              (a) => DropdownMenuItem<int>(
                                value: a,
                                child: Text(
                                  '$a ${AppLocalizations.of(context)!.tradingFloorYears}',
                                ),
                              ),
                            )
                            .toList(),
                    onChanged:
                        _submitting
                            ? null
                            : (v) {
                              _ageCtl.text = v == null ? '' : '$v';
                            },
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: DropdownButtonFormField<String>(
                    value:
                        _plantStatusCtl.text.isEmpty
                            ? ''
                            : _plantStatusCtl.text,
                    isExpanded: true,
                    dropdownColor: const Color(0xFF0F2B3E),
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      labelText:
                          AppLocalizations.of(
                            context,
                          )!.createBuyRequestTabFieldStatus,
                      labelStyle: TextStyle(color: Colors.grey[400]),
                      filled: true,
                      fillColor: const Color(0xFF12202A),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(8),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    items: [
                      DropdownMenuItem<String>(
                        value: '',
                        child: Text(
                          AppLocalizations.of(
                            context,
                          )!.createBuyRequestTabStatusAny,
                        ),
                      ),
                      const DropdownMenuItem<String>(
                        value: 'Cây Khỏe',
                        child: Text('🌿 Cây khỏe'),
                      ),
                      const DropdownMenuItem<String>(
                        value: 'cây đang ra hoa',
                        child: Text('🌸 Cây đang ra hoa'),
                      ),
                    ],
                    onChanged:
                        _submitting
                            ? null
                            : (v) =>
                                setState(() => _plantStatusCtl.text = v ?? ''),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              value: _plantType,
              isExpanded: true,
              dropdownColor: const Color(0xFF0F2B3E),
              style: const TextStyle(color: Colors.white),
              decoration: InputDecoration(
                labelText:
                    AppLocalizations.of(
                      context,
                    )!.createBuyRequestTabFieldPlantType,
                labelStyle: TextStyle(color: Colors.grey[400]),
                filled: true,
                fillColor: const Color(0xFF12202A),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                  borderSide: BorderSide.none,
                ),
              ),
              items:
                  _plantTypes
                      .map(
                        (pt) => DropdownMenuItem<String>(
                          value: '${pt['code']}',
                          child: Text('${pt['label'] ?? pt['code']}'),
                        ),
                      )
                      .toList(),
              onChanged:
                  _submitting
                      ? null
                      : (v) => setState(() => _plantType = v ?? 'ginseng'),
            ),
            const SizedBox(height: 10),
            if (_marketRef != null) ...[
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children:
                    _buyPctOptions.map((p) {
                      final selected = _pctPick == p;
                      return ChoiceChip(
                        label: Text(
                          p == 0
                              ? AppLocalizations.of(
                                context,
                              )!.createBuyRequestTabPctMarket
                              : '${p > 0 ? '+' : ''}$p%',
                          style: TextStyle(
                            color: selected ? Colors.white : Colors.grey[300],
                            fontSize: 12,
                          ),
                        ),
                        selected: selected,
                        selectedColor: const Color(0xFF4CAF50),
                        backgroundColor: const Color(0xFF12202A),
                        onSelected: (_) => _applyBuyPct(p),
                      );
                    }).toList(),
              ),
              const SizedBox(height: 6),
              Align(
                alignment: Alignment.centerLeft,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppLocalizations.of(
                        context,
                      )!.createBuyRequestTabMarketRef(
                        _currencyFormatter.format(_marketRef),
                      ),
                      style: TextStyle(color: Colors.grey[500], fontSize: 11),
                    ),
                    if (_bandOn && _bandMin != null && _bandMax != null)
                      Text(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabBandHint(
                          _currencyFormatter.format(_bandMin),
                          _currencyFormatter.format(_bandMax),
                        ),
                        style: TextStyle(color: Colors.grey[500], fontSize: 11),
                      ),
                    if (_lowestAsk != null)
                      Text(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabLowestAsk(
                          _currencyFormatter.format(_lowestAsk),
                        ),
                        style: TextStyle(color: Colors.grey[500], fontSize: 11),
                      ),
                    if (_priceOutOfBand)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          AppLocalizations.of(
                            context,
                          )!.createBuyRequestTabOutOfBand(
                            _currencyFormatter.format(_bandMin),
                            _currencyFormatter.format(_bandMax),
                          ),
                          style: const TextStyle(
                            color: Color(0xFFEF5350),
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
            ],
            _buildTextField(
              controller: _priceCtl,
              label:
                  AppLocalizations.of(context)!.createBuyRequestTabFieldPrice,
              hint: AppLocalizations.of(context)!.createBuyRequestTabHintPrice,
              keyboardType: TextInputType.number,
              onChanged: _onPriceChanged,
              validator: (value) {
                final price =
                    int.tryParse(
                      (value ?? '').replaceAll(RegExp(r'[^0-9]'), ''),
                    ) ??
                    0;
                if (price <= 0)
                  return AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabValidatorPrice;
                return null;
              },
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: _buildTextField(
                    controller: _quantityCtl,
                    label:
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabFieldQuantity,
                    keyboardType: TextInputType.number,
                    validator:
                        (value) =>
                            _asInt(value) <= 0
                                ? AppLocalizations.of(
                                  context,
                                )!.createBuyRequestTabValidatorQuantity
                                : null,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: DropdownButtonFormField<int>(
                    value: _durationDays,
                    isExpanded: true,
                    dropdownColor: const Color(0xFF0F2B3E),
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      labelText:
                          AppLocalizations.of(
                            context,
                          )!.createSellOrderPageDurationLabel,
                      labelStyle: TextStyle(color: Colors.grey[400]),
                      filled: true,
                      fillColor: const Color(0xFF12202A),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(8),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    items:
                        _buyDurationOptions
                            .map(
                              (d) => DropdownMenuItem<int>(
                                value: d,
                                child: Text(
                                  AppLocalizations.of(
                                    context,
                                  )!.createSellOrderPageDurationDays('$d'),
                                ),
                              ),
                            )
                            .toList(),
                    onChanged:
                        _submitting
                            ? null
                            : (v) => setState(() => _durationDays = v ?? 7),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              initialValue: _paymentMethod,
              dropdownColor: const Color(0xFF0F2B3E),
              decoration: _inputDecoration(
                AppLocalizations.of(context)!.createBuyRequestTabFieldPayment,
              ),
              style: const TextStyle(color: Colors.white),
              items: [
                DropdownMenuItem(
                  value: 'point',
                  child: Text(
                    AppLocalizations.of(
                      context,
                    )!.createBuyRequestTabPaymentPoint,
                  ),
                ),
                DropdownMenuItem(
                  value: 'banking',
                  child: Text(
                    AppLocalizations.of(
                      context,
                    )!.createBuyRequestTabPaymentBanking,
                  ),
                ),
              ],
              onChanged:
                  (value) => setState(() => _paymentMethod = value ?? 'point'),
            ),
            const SizedBox(height: 10),
            Align(
              alignment: Alignment.centerLeft,
              child: Text(
                AppLocalizations.of(context)!.createBuyRequestTabMatchModeLabel,
                style: TextStyle(
                  color: Colors.grey[300],
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            RadioListTile<String>(
              value: 'auto',
              groupValue: _matchMode,
              onChanged:
                  _submitting
                      ? null
                      : (v) => setState(() => _matchMode = v ?? 'auto'),
              dense: true,
              contentPadding: EdgeInsets.zero,
              activeColor: const Color(0xFF4CAF50),
              title: Text(
                AppLocalizations.of(context)!.createBuyRequestTabMatchAuto,
                style: const TextStyle(color: Colors.white, fontSize: 13),
              ),
              subtitle: Text(
                AppLocalizations.of(context)!.createBuyRequestTabMatchAutoHint,
                style: TextStyle(color: Colors.grey[500], fontSize: 11),
              ),
            ),
            RadioListTile<String>(
              value: 'manual',
              groupValue: _matchMode,
              onChanged:
                  _submitting
                      ? null
                      : (v) => setState(() => _matchMode = v ?? 'auto'),
              dense: true,
              contentPadding: EdgeInsets.zero,
              activeColor: const Color(0xFF4CAF50),
              title: Text(
                AppLocalizations.of(context)!.createBuyRequestTabMatchManual,
                style: const TextStyle(color: Colors.white, fontSize: 13),
              ),
              subtitle: Text(
                AppLocalizations.of(
                  context,
                )!.createBuyRequestTabMatchManualHint,
                style: TextStyle(color: Colors.grey[500], fontSize: 11),
              ),
            ),
            const SizedBox(height: 10),
            _buildTextField(
              controller: _noteCtl,
              label: AppLocalizations.of(context)!.createBuyRequestTabFieldNote,
              hint: AppLocalizations.of(context)!.createBuyRequestTabHintNote,
              maxLines: 3,
            ),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: _submitting ? null : _submitBuyRequest,
                icon:
                    _submitting
                        ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.black,
                          ),
                        )
                        : const Icon(
                          Icons.add_shopping_cart,
                          color: Colors.black,
                        ),
                label: Text(
                  _submitting
                      ? AppLocalizations.of(
                        context,
                      )!.createBuyRequestTabSubmitting
                      : AppLocalizations.of(
                        context,
                      )!.createBuyRequestTabSubmitButton,
                  style: const TextStyle(color: Colors.black),
                ),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4CAF50),
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    String? hint,
    TextInputType? keyboardType,
    int maxLines = 1,
    String? Function(String?)? validator,
    void Function(String)? onChanged,
  }) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      validator: validator,
      onChanged: onChanged,
      style: const TextStyle(color: Colors.white),
      decoration: _inputDecoration(label, hint: hint),
    );
  }

  InputDecoration _inputDecoration(String label, {String? hint}) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      labelStyle: TextStyle(color: Colors.grey[300]),
      hintStyle: TextStyle(color: Colors.grey[500]),
      filled: true,
      fillColor: const Color(0xFF0B2540),
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: Color.fromRGBO(255, 255, 255, 0.1)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: Color(0xFF4CAF50)),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: Colors.redAccent),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(8),
        borderSide: const BorderSide(color: Colors.redAccent),
      ),
    );
  }

  Widget _buildSectionHeader(String title) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text(
        title,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 17,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }

  Widget _buildEmptyBox(String text) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(text, style: TextStyle(color: Colors.grey[300])),
    );
  }

  Widget _buildMyRequestCard(Map<String, dynamic> request) {
    final status = request['status']?.toString() ?? '';
    final canCancel = status == 'active' || status == 'partially_matched';
    return _buildRequestShell(
      request,
      trailing:
          canCancel
              ? TextButton.icon(
                onPressed: () => _cancelBuyRequest(_asInt(request['id'])),
                icon: const Icon(
                  Icons.close,
                  size: 18,
                  color: Colors.redAccent,
                ),
                label: Text(
                  AppLocalizations.of(context)!.createBuyRequestTabCancel,
                  style: const TextStyle(color: Colors.redAccent),
                ),
              )
              : null,
    );
  }

  Widget _buildMatchedRequestCard(Map<String, dynamic> request) {
    final matchingProducts = _asMapList(request['matching_products']);
    return _buildRequestShell(
      request,
      trailing: ElevatedButton.icon(
        onPressed:
            matchingProducts.isEmpty
                ? null
                : () => _showProductPicker(request, matchingProducts),
        icon: const Icon(Icons.sell, size: 18, color: Colors.black),
        label: Text(
          AppLocalizations.of(context)!.createBuyRequestTabSell,
          style: const TextStyle(color: Colors.black),
        ),
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFF4CAF50),
        ),
      ),
      extra:
          matchingProducts.isEmpty
              ? null
              : Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabMatchingCount(matchingProducts.length),
                  style: const TextStyle(
                    color: Color(0xFF4CAF50),
                    fontSize: 12,
                  ),
                ),
              ),
    );
  }

  Widget _buildRequestShell(
    Map<String, dynamic> request, {
    Widget? trailing,
    Widget? extra,
  }) {
    final user =
        request['User'] is Map
            ? Map<String, dynamic>.from(request['User'] as Map)
            : null;
    final status = request['status']?.toString() ?? '';
    final age = request['age'];
    final plantStatus = request['plant_status']?.toString();
    final note = request['note']?.toString();
    final createdAt = _formatDate(request['created_at']);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF0F2B3E),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color.fromRGBO(255, 255, 255, 0.06)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _formatMoney(request['price']),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 17,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      AppLocalizations.of(
                        context,
                      )!.createBuyRequestTabQuantityPayment(
                        (_asInt(request['quantity']) -
                                _asInt(request['remaining_quantity']))
                            .clamp(0, 1 << 31),
                        request['quantity'],
                        _paymentText(
                          request['payment_method']?.toString() ?? '',
                        ),
                      ),
                      style: TextStyle(color: Colors.grey[300], fontSize: 12),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: _statusColor(status).withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  _statusText(status),
                  style: TextStyle(color: _statusColor(status), fontSize: 11),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              if (age != null)
                _buildMiniChip(
                  AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabAgeYears(age),
                ),
              if (plantStatus != null && plantStatus.isNotEmpty)
                _buildMiniChip(plantStatus),
              _buildMiniChip(() {
                final phut = (request['trading_time'] ?? 30) as num;
                return (phut >= 1440 && phut % 1440 == 0)
                    ? AppLocalizations.of(
                      context,
                    )!.createSellOrderPageDurationDays('${phut ~/ 1440}')
                    : AppLocalizations.of(
                      context,
                    )!.createBuyRequestTabMinutes(phut);
              }()),
              if (createdAt.isNotEmpty) _buildMiniChip(createdAt),
            ],
          ),
          if (user != null) ...[
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.createBuyRequestTabBuyer(
                user['full_name'] ?? user['email'] ?? user['id'],
              ),
              style: TextStyle(color: Colors.grey[300], fontSize: 12),
            ),
          ],
          if (note != null && note.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(note, style: TextStyle(color: Colors.grey[300], fontSize: 12)),
          ],
          if (extra != null) extra,
          if (trailing != null) ...[
            const SizedBox(height: 8),
            Align(alignment: Alignment.centerRight, child: trailing),
          ],
        ],
      ),
    );
  }

  Widget _buildMiniChip(String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: const Color(0xFF0B2540),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        text,
        style: TextStyle(color: Colors.grey[300], fontSize: 11),
      ),
    );
  }

  void _showProductPicker(
    Map<String, dynamic> request,
    List<Map<String, dynamic>> products,
  ) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF0F2B3E),
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return DraggableScrollableSheet(
              initialChildSize: 0.72,
              minChildSize: 0.45,
              maxChildSize: 0.95,
              expand: false,
              builder:
                  (context, scrollController) => ListView(
                    controller: scrollController,
                    padding: const EdgeInsets.all(16),
                    children: [
                      Center(
                        child: Container(
                          width: 40,
                          height: 4,
                          decoration: BoxDecoration(
                            color: Colors.grey[600],
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabPickerTitle,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        AppLocalizations.of(
                          context,
                        )!.createBuyRequestTabMatchedPrice(
                          _formatMoney(request['price']),
                        ),
                        style: TextStyle(color: Colors.grey[300]),
                      ),
                      if (request['payment_method'] == 'banking') ...[
                        const SizedBox(height: 12),
                        DropdownButtonFormField<int>(
                          initialValue: _selectedBankingId,
                          dropdownColor: const Color(0xFF0F2B3E),
                          decoration: _inputDecoration(
                            AppLocalizations.of(
                              context,
                            )!.createBuyRequestTabReceivingAccount,
                          ),
                          style: const TextStyle(color: Colors.white),
                          items:
                              _myBanks.map((bank) {
                                final id = _asInt(bank['id']);
                                final label =
                                    '${bank['bank_name'] ?? bank['bank_code'] ?? AppLocalizations.of(context)!.createBuyRequestTabBankDefault} • ${bank['account_number'] ?? ''}';
                                return DropdownMenuItem<int>(
                                  value: id,
                                  child: Text(
                                    label,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                );
                              }).toList(),
                          onChanged: (value) {
                            setModalState(() => _selectedBankingId = value);
                            setState(() => _selectedBankingId = value);
                          },
                        ),
                      ],
                      const SizedBox(height: 14),
                      ...products.map(
                        (product) => _buildProductOption(request, product),
                      ),
                    ],
                  ),
            );
          },
        );
      },
    );
  }

  Widget _buildProductOption(
    Map<String, dynamic> request,
    Map<String, dynamic> product,
  ) {
    final images = product['images'];
    final imageUrl =
        images is List && images.isNotEmpty ? images.first.toString() : null;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: const Color(0xFF0B2540),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child:
                imageUrl != null && imageUrl.isNotEmpty
                    ? Image.network(
                      imageUrl,
                      width: 58,
                      height: 58,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => _buildImageFallback(),
                    )
                    : _buildImageFallback(),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product['name']?.toString() ??
                      product['code']?.toString() ??
                      AppLocalizations.of(
                        context,
                      )!.createBuyRequestTabPlantNumber(product['id']),
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  AppLocalizations.of(
                    context,
                  )!.createBuyRequestTabProductAgeStatus(
                    product['age'] ?? '?',
                    product['status'] ?? 'N/A',
                  ),
                  style: TextStyle(color: Colors.grey[400], fontSize: 12),
                ),
                Text(
                  AppLocalizations.of(context)!.createBuyRequestTabBasePrice(
                    _formatMoney(product['price']),
                  ),
                  style: TextStyle(color: Colors.grey[400], fontSize: 12),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          ElevatedButton(
            onPressed: () => _acceptBuyRequest(request, product),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF4CAF50),
              padding: const EdgeInsets.symmetric(horizontal: 12),
            ),
            child: Text(
              AppLocalizations.of(context)!.createBuyRequestTabSell,
              style: const TextStyle(color: Colors.black),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildImageFallback() {
    return Container(
      width: 58,
      height: 58,
      color: Colors.grey[800],
      child: const Icon(Icons.eco, color: Colors.grey),
    );
  }
}
