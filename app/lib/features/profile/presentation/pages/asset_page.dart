import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/profile/models/wallet.dart';
import 'package:iwefarm/features/profile/models/transaction.dart';
import 'package:iwefarm/features/profile/services/wallet_service.dart';
import 'package:iwefarm/features/profile/presentation/pages/transfer_screen.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/features/settings/models/setting.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class AssetScreen extends StatefulWidget {
  const AssetScreen({super.key});

  @override
  State<AssetScreen> createState() => _AssetScreenState();
}

class _AssetScreenState extends State<AssetScreen>
    with TickerProviderStateMixin {
  AnimationController? _fadeController;
  AnimationController? _slideController;
  Animation<double>? _fadeAnimation;
  Animation<Offset>? _slideAnimation;

  Wallet? _wallet;
  bool _isLoading = true;
  String? _errorMessage;

  SettingsResponse? _settings;

  final List<Transaction> _transactions = [];
  int _currentPage = 1;
  bool _hasMore = true;

  DateTime? _startDate;
  DateTime? _endDate;
  bool _isFetchingTransactions = false;
  final RefreshController _refreshController = RefreshController(
    initialRefresh: false,
  );

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
    _loadSettings();
    _loadWalletData();
    _loadTransactionHistory();
  }

  Future<void> _loadSettings() async {
    try {
      final settings = await SettingsService.fetchPublicSettings();
      if (mounted) {
        setState(() {
          _settings = settings;
        });
      }
    } catch (e) {
      log('Lỗi khi load settings: $e', 'error');
    }
  }

  void _initializeAnimations() {
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );
    _slideController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    _fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _fadeController!, curve: Curves.easeInOut),
    );

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, 0.3),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(parent: _slideController!, curve: Curves.easeOutCubic),
    );

    _fadeController?.forward();
    _slideController?.forward();
  }

  Future<void> _loadWalletData({bool showFullLoading = true}) async {
    try {
      if (showFullLoading) {
        setState(() {
          _isLoading = true;
          _errorMessage = null;
        });
      }

      final wallet = await WalletService.fetchMyWallet();

      if (showFullLoading) {
        setState(() {
          _wallet = wallet;
          _isLoading = false;
        });
      } else {
        if (mounted) setState(() => _wallet = wallet);
      }
    } catch (e) {
      if (showFullLoading) {
        setState(() {
          _errorMessage = AppLocalizations.of(context)!
              .assetPageWalletLoadError(e.toString());
          _isLoading = false;
        });
      } else {
        if (mounted)
          setState(() => _errorMessage = AppLocalizations.of(context)!
              .assetPageWalletLoadError(e.toString()));
      }
    }
  }

  Future<void> _loadTransactionHistory() async {
    if (_isFetchingTransactions) return;
    if (!mounted) return;
    print('[AssetScreen] _loadTransactionHistory page=$_currentPage');
    setState(() {
      _isFetchingTransactions = true;
      _errorMessage = null;
    });

    try {
      final result = await WalletService.fetchTransactionHistory(
        page: _currentPage,
        startDate: _startDate,
        endDate: _endDate,
      );
      if (!mounted) return;

      final rawTransactions = result['transactions'];
      final transactions =
          rawTransactions is List
              ? rawTransactions.whereType<Transaction>().toList()
              : <Transaction>[];
      final hasMore = result['hasMore'] == true;

      setState(() {
        _transactions.addAll(transactions);
        _currentPage++;
        _hasMore = hasMore;
      });
    } catch (e) {
      log('Lỗi khi load lịch sử giao dịch: $e', 'error');
      if (mounted)
        setState(() => _errorMessage = AppLocalizations.of(context)!
            .assetPageTransactionHistoryLoadError(e.toString()));
    } finally {
      if (mounted) {
        setState(() {
          _isFetchingTransactions = false;
        });
        print(
          '[AssetScreen] _loadTransactionHistory finished page=${_currentPage - 1} fetched=${_transactions.length}',
        );
      }
    }
  }

  Future<void> _onLoading() async {
    print('[AssetScreen] pull-up loading triggered');
    await _loadTransactionHistory();
    if (_hasMore) {
      _refreshController.loadComplete();
    } else {
      _refreshController.loadNoData();
    }
  }

  @override
  void dispose() {
    _fadeController?.dispose();
    _slideController?.dispose();
    _refreshController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.assetPageAppBarTitle,
        showBackButton: true,
        showNotification: true,
        showCart: true,
      ),
      body:
          _isLoading
              ? _buildLoadingState()
              : _errorMessage != null
              ? _buildErrorState()
              : _buildMainContent(),
    );
  }

  Widget _buildLoadingState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const CircularProgressIndicator(
            valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF27ae60)),
          ),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context)!.assetPageLoadingWallet,
            style: const TextStyle(color: Color(0xFF2c3e50), fontSize: 16),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(Icons.error_outline, color: Color(0xFFe74c3c), size: 64),
          const SizedBox(height: 16),
          Text(
            _errorMessage ?? AppLocalizations.of(context)!.assetPageGenericError,
            style: const TextStyle(color: Color(0xFF2c3e50), fontSize: 16),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: _loadWalletData,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF27ae60),
              foregroundColor: Colors.white,
            ),
            child: Text(AppLocalizations.of(context)!.assetPageRetry),
          ),
        ],
      ),
    );
  }

  Widget _buildMainContent() {
    return SmartRefresher(
      controller: _refreshController,
      onRefresh: _loadData,
      onLoading: _onLoading,
      enablePullUp: true,
      enablePullDown: true,
      header: const WaterDropHeader(
        waterDropColor: Colors.green,
        complete: Icon(Icons.check, color: Colors.green),
      ),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20.0),
        children: [
          const SizedBox(height: 20),
          _buildCustomAppBar(),
          const SizedBox(height: 30),
          _slideAnimation != null && _fadeAnimation != null
              ? SlideTransition(
                position: _slideAnimation!,
                child: FadeTransition(
                  opacity: _fadeAnimation!,
                  child: _buildBalanceCard(),
                ),
              )
              : _buildBalanceCard(),
          const SizedBox(height: 30),
          const SizedBox(height: 35),
          _slideAnimation != null && _fadeAnimation != null
              ? SlideTransition(
                position: _slideAnimation!,
                child: FadeTransition(
                  opacity: _fadeAnimation!,
                  child: _buildTransactionHistory(),
                ),
              )
              : _buildTransactionHistory(),
        ],
      ),
    );
  }

  Widget _buildCustomAppBar() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        GestureDetector(
          onTap: () => Navigator.of(context).pop(),
          child: Container(
            width: 50,
            height: 50,
            decoration: BoxDecoration(
              color: Colors.grey.withOpacity(0.1),
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: Colors.grey.withOpacity(0.3)),
            ),
            child: const Icon(
              Icons.arrow_back_ios_new,
              color: Color(0xFF2c3e50),
              size: 20,
            ),
          ),
        ),
        Column(
          children: [
            Text(
              AppLocalizations.of(context)!.assetPageHeaderTitle,
              style: const TextStyle(
                color: Color(0xFF2c3e50),
                fontSize: 22,
                fontWeight: FontWeight.w600,
                letterSpacing: 1.2,
              ),
            ),
          ],
        ),
        GestureDetector(
          onTap: () => _loadData(),
          child: Container(
            width: 50,
            height: 50,
            decoration: BoxDecoration(
              color: Colors.grey.withOpacity(0.1),
              borderRadius: BorderRadius.circular(15),
              border: Border.all(color: Colors.grey.withOpacity(0.3)),
            ),
            child: const Icon(
              Icons.refresh,
              color: Color(0xFF2c3e50),
              size: 22,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildBalanceCard() {
    final balance = _wallet?.fullFormattedBalance ?? '0đ';
    final lastUpdated =
        _wallet?.updatedAt != null
            ? '${_wallet!.updatedAt.day.toString().padLeft(2, '0')}/${_wallet!.updatedAt.month.toString().padLeft(2, '0')}/${_wallet!.updatedAt.year}'
            : '18/09/2025';

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: Colors.green,
        borderRadius: BorderRadius.circular(25),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            spreadRadius: 0,
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
          BoxShadow(
            color: Colors.green.withOpacity(0.2),
            spreadRadius: 0,
            blurRadius: 20,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                AppLocalizations.of(context)!.assetPageCurrentBalance,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w500,
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  AppLocalizations.of(context)!.assetPagePoints,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            balance,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 42,
              fontWeight: FontWeight.w800,
              letterSpacing: -1,
            ),
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Icon(
                Icons.trending_up,
                color: Colors.white.withOpacity(0.8),
                size: 16,
              ),
              const SizedBox(width: 6),
              Text(
                AppLocalizations.of(context)!.assetPageLastUpdated(lastUpdated),
                style: TextStyle(
                  color: Colors.white.withOpacity(0.8),
                  fontSize: 13,
                  fontWeight: FontWeight.w400,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Align(
            alignment: Alignment.centerRight,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                ElevatedButton.icon(
                  onPressed:
                      (_settings?.boolValue(
                                'transfer_money',
                                defaultValue: true,
                              ) ??
                              true)
                          ? () async {
                            final res = await Navigator.of(context).push<bool?>(
                              MaterialPageRoute(
                                builder: (c) => const TransferScreen(),
                              ),
                            );
                            if (res == true) {
                              await _loadWalletData();
                            }
                          }
                          : null,
                  icon: const Icon(Icons.send, color: Colors.white),
                  label: Text(
                    AppLocalizations.of(context)!.assetPageTransferPoints,
                    style: const TextStyle(color: Colors.white),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white.withOpacity(0.15),
                    disabledBackgroundColor: Colors.white.withOpacity(0.05),
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ),
                if (!(_settings?.boolValue(
                      'transfer_money',
                      defaultValue: true,
                    ) ??
                    true)) ...[
                  const SizedBox(height: 6),
                  Text(
                    AppLocalizations.of(context)!.assetPageFeatureDisabled,
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.7),
                      fontSize: 11,
                      fontStyle: FontStyle.italic,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _loadData() async {
    print('[AssetScreen] pull-to-refresh triggered');
    try {
      await _loadWalletData(showFullLoading: false);

      if (mounted) {
        setState(() {
          _transactions.clear();
          _currentPage = 1;
          _hasMore = true;
        });
      }

      await _loadTransactionHistory();
    } catch (e) {
      log('Lỗi khi pull-to-refresh: $e', 'error');
    } finally {
      if (_refreshController.isRefresh) {
        _refreshController.refreshCompleted();
      } else {
        _refreshController.refreshCompleted();
      }
    }
  }

  Widget _buildTransactionHistory() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              AppLocalizations.of(context)!.assetPageTransactionHistory,
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w700,
                color: Color(0xFF2c3e50),
              ),
            ),
            IconButton(
              icon: Icon(
                Icons.filter_list,
                color:
                    (_startDate != null || _endDate != null)
                        ? const Color(0xFF27ae60)
                        : const Color(0xFF2c3e50).withOpacity(0.6),
              ),
              onPressed: _showDateFilterDialog,
            ),
          ],
        ),
        if (_startDate != null || _endDate != null) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: const Color(0xFF27ae60).withOpacity(0.1),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: const Color(0xFF27ae60).withOpacity(0.3),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    AppLocalizations.of(context)!.assetPageDateRange(
                      _startDate != null ? '${_startDate!.day.toString().padLeft(2, '0')}/${_startDate!.month.toString().padLeft(2, '0')}/${_startDate!.year}' : '...',
                      _endDate != null ? '${_endDate!.day.toString().padLeft(2, '0')}/${_endDate!.month.toString().padLeft(2, '0')}/${_endDate!.year}' : '...',
                    ),
                    style: const TextStyle(
                      color: Color(0xFF27ae60),
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                InkWell(
                  onTap: _clearDateFilter,
                  child: const Icon(
                    Icons.close,
                    color: Color(0xFF27ae60),
                    size: 18,
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 20),
        if (_transactions.isEmpty && !_isFetchingTransactions)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 30.0),
            child: Text(
              AppLocalizations.of(context)!.assetPageNoTransactions,
              style: TextStyle(color: const Color(0xFF2c3e50).withOpacity(0.6)),
            ),
          )
        else
          Column(
            children: [
              for (var i = 0; i < _transactions.length; i++)
                AnimatedContainer(
                  duration: Duration(milliseconds: 300 + (i * 80)),
                  child: _buildTransactionItem(_transactions[i], i),
                ),
              if (_isFetchingTransactions)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12.0),
                  child: Center(
                    child: SizedBox(
                      width: 24,
                      height: 24,
                      child: CircularProgressIndicator(
                        strokeWidth: 2.5,
                        valueColor: AlwaysStoppedAnimation<Color>(
                          Color(0xFF27ae60),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        const SizedBox(height: 30),
      ],
    );
  }

  Widget _buildTransactionItem(Transaction transaction, int index) {
    final bool isPositive =
        transaction.fluctuationType.toLowerCase() == 'increase';

    IconData icon;
    switch (transaction.type.toLowerCase()) {
      case 'purchase':
        icon = Icons.shopping_cart;
        break;
      case 'topup':
        icon = Icons.arrow_downward;
        break;
      case 'transfer_in':
        icon = Icons.trending_up;
        break;
      case 'transfer_out':
        icon = Icons.trending_down;
        break;
      case 'commission':
        icon = Icons.account_balance_wallet;
        break;
      case 'fee':
        icon = Icons.money_off;
        break;
      case 'refund':
        icon = Icons.replay;
        break;
      default:
        icon = isPositive ? Icons.trending_up : Icons.trending_down;
    }

    final title =
        (transaction.note.trim().isNotEmpty)
            ? transaction.displayNote
            : transaction.type
                .replaceAll('_', ' ')
                .replaceFirstMapped(
                  RegExp(r'^.'),
                  (m) => m.group(0)!.toUpperCase(),
                );

    final date = transaction.date;
    final dateOnly =
        '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year}';
    final timeOnly =
        '${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';

    String _formatAmount(double value) {
      final absVal = value.abs();
      final intPart = absVal.truncate();
      final frac = ((absVal - intPart) * 100).round();
      final intStr = intPart.toString().replaceAllMapped(
        RegExp(r'\B(?=(\d{3})+(?!\d))'),
        (m) => '.',
      );
      if (frac == 0) return intStr;
      return '$intStr,${frac.toString().padLeft(2, '0')}';
    }

    final sign = isPositive ? '+' : '-';
    final amountText = '$sign${_formatAmount(transaction.amount)}đ';
    final amountAfterText =
        '${_formatAmount(double.tryParse(transaction.balanceAfter) ?? 0)}đ';

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color:
            isPositive
                ? Colors.green.withOpacity(0.1)
                : Colors.red.withOpacity(0.1),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color:
              isPositive
                  ? Colors.green.withOpacity(0.3)
                  : Colors.red.withOpacity(0.3),
        ),
      ),
      child: ListTile(
        onTap: () => _showTransactionDetail(transaction),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16.0,
          vertical: 8.0,
        ),
        leading: Container(
          width: 50,
          height: 50,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors:
                  isPositive
                      ? [const Color(0xFF00b894), const Color(0xFF55e6c1)]
                      : [const Color(0xFFe17055), const Color(0xFFd63031)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(15),
          ),
          child: Icon(icon, color: Colors.white, size: 24),
        ),
        title: Text(
          title,
          maxLines: 3,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            color: Color(0xFF2c3e50),
            fontWeight: FontWeight.w400,
            fontSize: 13,
          ),
        ),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 6.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '$dateOnly - $timeOnly',
                style: TextStyle(
                  color: const Color(0xFF2c3e50).withOpacity(0.6),
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 4),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: _statusColor(transaction.status).withOpacity(0.2),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  transaction.status.toUpperCase(),
                  style: TextStyle(
                    color: _statusColor(transaction.status),
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
        ),

        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(
              amountText,
              style: TextStyle(
                color:
                    isPositive
                        ? const Color(0xFF2ecc71)
                        : const Color(0xFFe74c3c),
                fontWeight: FontWeight.bold,
                fontSize: 16,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              amountAfterText,
              style: TextStyle(
                color: const Color(0xFF2c3e50).withOpacity(0.6),
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Color _statusColor(String status) {
    final s = status.toLowerCase();
    if (s.contains('success') || s.contains('completed') || s.contains('done'))
      return const Color(0xFF00b894);
    if (s.contains('pending')) return const Color(0xFFf39c12);
    if (s.contains('fail') || s.contains('rejected') || s.contains('failed'))
      return const Color(0xFFe74c3c);
    return const Color(0xFF2c3e50).withOpacity(0.8);
  }

  void _showTransactionDetail(Transaction transaction) {
    final bool isPositive =
        transaction.fluctuationType.toLowerCase() == 'increase';
    final date = transaction.date;
    final dateTime =
        '${date.day.toString().padLeft(2, '0')}/${date.month.toString().padLeft(2, '0')}/${date.year} - ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';

    String _formatAmount(double value) {
      final absVal = value.abs();
      final intPart = absVal.truncate();
      final frac = ((absVal - intPart) * 100).round();
      final intStr = intPart.toString().replaceAllMapped(
        RegExp(r'\B(?=(\d{3})+(?!\d))'),
        (m) => '.',
      );
      if (frac == 0) return intStr;
      return '$intStr,${frac.toString().padLeft(2, '0')}';
    }

    final sign = isPositive ? '+' : '-';
    final amountText = '$sign${_formatAmount(transaction.amount)}đ';
    final amountAfterText =
        '${_formatAmount(double.tryParse(transaction.balanceAfter) ?? 0)}đ';

    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          insetPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 24,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          title: Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors:
                        isPositive
                            ? [const Color(0xFF00b894), const Color(0xFF55e6c1)]
                            : [
                              const Color(0xFFe17055),
                              const Color(0xFFd63031),
                            ],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  isPositive ? Icons.trending_up : Icons.trending_down,
                  color: Colors.white,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  AppLocalizations.of(context)!.assetPageTransactionDetailTitle,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
              ),
            ],
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildDetailRow(
                  AppLocalizations.of(context)!.assetPageDetailContent,
                  (transaction.note.isNotEmpty
                          ? transaction.displayNote
                          : transaction.type.replaceAll('_', ' '))
                      .replaceAll(RegExp(r'\s+'), ' ')
                      .trim(),
                ),
                const Divider(height: 24),
                _buildDetailRow(
                  AppLocalizations.of(context)!.assetPageDetailType,
                  _convertTransactionType(transaction.type),
                ),
                const SizedBox(height: 12),
                _buildDetailRow(
                  AppLocalizations.of(context)!.assetPageDetailAmount,
                  amountText,
                  valueColor:
                      isPositive
                          ? const Color(0xFF2ecc71)
                          : const Color(0xFFe74c3c),
                ),
                const SizedBox(height: 12),
                _buildDetailRow(AppLocalizations.of(context)!.assetPageDetailBalanceAfter, amountAfterText),
                const SizedBox(height: 12),
                _buildDetailRow(AppLocalizations.of(context)!.assetPageDetailTime, dateTime),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.assetPageDetailStatus,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF2c3e50),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: _statusColor(
                          transaction.status,
                        ).withOpacity(0.2),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        transaction.status.toUpperCase(),
                        style: TextStyle(
                          color: _statusColor(transaction.status),
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: Text(AppLocalizations.of(context)!.assetPageClose),
            ),
          ],
        );
      },
    );
  }

  void _showDateFilterDialog() async {
    await showDialog(
      context: context,
      builder: (BuildContext context) {
        DateTime? tempStartDate = _startDate;
        DateTime? tempEndDate = _endDate;

        return StatefulBuilder(
          builder: (context, setStateDialog) {
            return AlertDialog(
              insetPadding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 24,
              ),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              title: Text(AppLocalizations.of(context)!.assetPageFilterByDate),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(AppLocalizations.of(context)!.assetPageFromDate),
                      subtitle: Text(
                        tempStartDate != null
                            ? '${tempStartDate!.day.toString().padLeft(2, '0')}/${tempStartDate!.month.toString().padLeft(2, '0')}/${tempStartDate!.year}'
                            : AppLocalizations.of(context)!.assetPageSelectStartDate,
                        style: TextStyle(
                          color:
                              tempStartDate != null
                                  ? const Color(0xFF27ae60)
                                  : Colors.grey,
                        ),
                      ),
                      trailing: const Icon(Icons.calendar_today),
                      onTap: () async {
                        final picked = await showDatePicker(
                          context: context,
                          initialDate: tempStartDate ?? DateTime.now(),
                          firstDate: DateTime(2020),
                          lastDate: DateTime.now(),
                        );
                        if (picked != null) {
                          setStateDialog(() {
                            tempStartDate = picked;
                          });
                        }
                      },
                    ),
                    const SizedBox(height: 12),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(AppLocalizations.of(context)!.assetPageToDate),
                      subtitle: Text(
                        tempEndDate != null
                            ? '${tempEndDate!.day.toString().padLeft(2, '0')}/${tempEndDate!.month.toString().padLeft(2, '0')}/${tempEndDate!.year}'
                            : AppLocalizations.of(context)!.assetPageSelectEndDate,
                        style: TextStyle(
                          color:
                              tempEndDate != null
                                  ? const Color(0xFF27ae60)
                                  : Colors.grey,
                        ),
                      ),
                      trailing: const Icon(Icons.calendar_today),
                      onTap: () async {
                        final picked = await showDatePicker(
                          context: context,
                          initialDate: tempEndDate ?? DateTime.now(),
                          firstDate: tempStartDate ?? DateTime(2020),
                          lastDate: DateTime.now(),
                        );
                        if (picked != null) {
                          setStateDialog(() {
                            tempEndDate = picked;
                          });
                        }
                      },
                    ),
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: Text(AppLocalizations.of(context)!.assetPageCancel),
                ),
                ElevatedButton(
                  onPressed: () {
                    Navigator.of(context).pop();
                    _applyDateFilter(tempStartDate, tempEndDate);
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF27ae60),
                    foregroundColor: Colors.white,
                  ),
                  child: Text(AppLocalizations.of(context)!.assetPageApply),
                ),
              ],
            );
          },
        );
      },
    );
  }

  void _applyDateFilter(DateTime? startDate, DateTime? endDate) {
    setState(() {
      _startDate = startDate;
      _endDate = endDate;
      _transactions.clear();
      _currentPage = 1;
      _hasMore = true;
    });
    _loadTransactionHistory();
  }

  void _clearDateFilter() {
    setState(() {
      _startDate = null;
      _endDate = null;
      _transactions.clear();
      _currentPage = 1;
      _hasMore = true;
    });
    _loadTransactionHistory();
  }

  String _convertTransactionType(String type) {
    switch (type.toLowerCase()) {
      case 'purchase':
        return AppLocalizations.of(context)!.assetPageTypePurchase;
      case 'topup':
        return AppLocalizations.of(context)!.assetPageTypeTopup;
      case 'transfer_in':
        return AppLocalizations.of(context)!.assetPageTypeTransferIn;
      case 'transfer_out':
        return AppLocalizations.of(context)!.assetPageTypeTransferOut;
      case 'commission':
        return AppLocalizations.of(context)!.assetPageTypeCommission;
      case 'fee':
        return AppLocalizations.of(context)!.assetPageTypeFee;
      case 'refund':
        return AppLocalizations.of(context)!.assetPageTypeRefund;
      default:
        return type.replaceAll('_', ' ').toUpperCase();
    }
  }

  Widget _buildDetailRow(String label, String value, {Color? valueColor}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '$label:',
          style: const TextStyle(
            fontWeight: FontWeight.w600,
            color: Color(0xFF2c3e50),
            fontSize: 13,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          value,
          style: TextStyle(
            color: valueColor ?? const Color(0xFF2c3e50).withOpacity(0.8),
            fontWeight:
                valueColor != null ? FontWeight.bold : FontWeight.normal,
            fontSize: 14,
          ),
        ),
      ],
    );
  }
}
