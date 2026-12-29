import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class TransferSuccessScreen extends StatefulWidget {
  final Map<String, dynamic> transactionData;
  final Map<String, dynamic> recipientInfo;
  final String? description;

  const TransferSuccessScreen({
    super.key,
    required this.transactionData,
    required this.recipientInfo,
    this.description,
  });

  @override
  State<TransferSuccessScreen> createState() => _TransferSuccessScreenState();
}

class _TransferSuccessScreenState extends State<TransferSuccessScreen>
    with TickerProviderStateMixin {
  late AnimationController _successAnimationController;
  late AnimationController _fadeController;
  late Animation<double> _successAnimation;
  late Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
    _startAnimations();
  }

  void _initializeAnimations() {
    _successAnimationController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _successAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _successAnimationController,
        curve: Curves.elasticOut,
      ),
    );

    _fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeInOut),
    );
  }

  void _startAnimations() {
    _successAnimationController.forward();
    Future.delayed(const Duration(milliseconds: 500), () {
      if (mounted) _fadeController.forward();
    });
  }

  @override
  void dispose() {
    _successAnimationController.dispose();
    _fadeController.dispose();
    super.dispose();
  }

  String _formatCurrency(double amount) {
    final formatter = NumberFormat('#,###', 'vi_VN');
    return '${formatter.format(amount)}đ';
  }

  String _formatDateTime(String dateTimeString) {
    final dateTime = DateTime.tryParse(dateTimeString) ?? DateTime.now();
    final formatter = DateFormat('dd/MM/yyyy HH:mm:ss', 'vi_VN');
    return formatter.format(dateTime);
  }

  Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  double _asDouble(dynamic value) {
    if (value is num) return value.toDouble();
    if (value is String) return double.tryParse(value) ?? 0;
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final fromTransaction = _asMap(widget.transactionData['fromTransaction']);
    final amount = _asDouble(fromTransaction['amount']);
    final balanceAfter = _asDouble(fromTransaction['balance_after']);
    final createdAt = fromTransaction['created_at']?.toString() ?? '';
    final transactionId = fromTransaction['id'].toString();

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.close, color: Colors.black87),
          onPressed:
              () => Navigator.of(context).popUntil((route) => route.isFirst),
        ),
        title: Text(
          AppLocalizations.of(context)!.transferSuccessScreenAppBarTitle,
          style: const TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.w600,
            color: Colors.black87,
          ),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const SizedBox(height: 40),
              _buildSuccessHeader(amount),
              const SizedBox(height: 32),
              FadeTransition(
                opacity: _fadeAnimation,
                child: _buildDetailsCard(
                  transactionId,
                  balanceAfter,
                  createdAt,
                ),
              ),
              const SizedBox(height: 24),
              FadeTransition(
                opacity: _fadeAnimation,
                child: _buildRecipientCard(),
              ),
              if (widget.description != null &&
                  widget.description!.isNotEmpty) ...[
                const SizedBox(height: 16),
                FadeTransition(
                  opacity: _fadeAnimation,
                  child: _buildDescriptionCard(),
                ),
              ],
              const SizedBox(height: 40),
              FadeTransition(
                opacity: _fadeAnimation,
                child: _buildActionButtons(),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSuccessHeader(double amount) {
    return Column(
      children: [
        ScaleTransition(
          scale: _successAnimation,
          child: Container(
            width: 100,
            height: 100,
            decoration: const BoxDecoration(
              color: Colors.green,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.check_rounded,
              color: Colors.white,
              size: 60,
            ),
          ),
        ),
        const SizedBox(height: 24),
        FadeTransition(
          opacity: _fadeAnimation,
          child: Column(
            children: [
              Text(
                AppLocalizations.of(context)!.transferSuccessScreenHeaderTitle,
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w700,
                  color: Colors.black87,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                _formatCurrency(amount.toDouble()),
                style: const TextStyle(
                  fontSize: 36,
                  fontWeight: FontWeight.w800,
                  color: Colors.green,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildDetailsCard(
    String transactionId,
    double balanceAfter,
    String createdAt,
  ) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildDetailRow(
            AppLocalizations.of(context)!.transferSuccessScreenTransactionIdLabel,
            '#$transactionId',
            copyable: true,
          ),
          const Divider(height: 24, thickness: 1, color: Color(0xFFE2E8F0)),
          _buildDetailRow(
            AppLocalizations.of(context)!.transferSuccessScreenTimeLabel,
            _formatDateTime(createdAt),
          ),
          const Divider(height: 24, thickness: 1, color: Color(0xFFE2E8F0)),
          _buildDetailRow(
            AppLocalizations.of(context)!.transferSuccessScreenBalanceAfterLabel,
            _formatCurrency(balanceAfter),
            valueWeight: FontWeight.w700,
          ),
        ],
      ),
    );
  }

  Widget _buildRecipientCard() {
    final recipientName = widget.recipientInfo['full_name'] ?? 'Unknown';
    final recipientEmail = widget.recipientInfo['email'] ?? '';

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.transferSuccessScreenRecipientInfoTitle,
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: const BoxDecoration(
                  color: Color(0xFFD6EAF8),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.person_rounded,
                  color: Color(0xFF3498DB),
                  size: 28,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      recipientName,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        color: Colors.black87,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      recipientEmail,
                      style: TextStyle(
                        fontSize: 14,
                        color: Colors.grey.shade600,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildDescriptionCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: const Color(0xFFF1F5F9),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.transferSuccessScreenMessageTitle,
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            widget.description!,
            style: const TextStyle(fontSize: 16, color: Colors.black87),
          ),
        ],
      ),
    );
  }

  Widget _buildDetailRow(
    String label,
    String value, {
    FontWeight? valueWeight,
    bool copyable = false,
  }) {
    final displayValue = _wrapLongInlineText(value);

    final labelText = Text(
      label,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
    );
    final valueRow = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.end,
      children: [
        Flexible(
          child: Text(
            displayValue,
            textAlign: TextAlign.end,
            softWrap: true,
            style: TextStyle(
              fontSize: 14,
              fontWeight: valueWeight ?? FontWeight.w500,
              color: Colors.black87,
            ),
          ),
        ),
        if (copyable) ...[
          const SizedBox(width: 8),
          InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: () {
              Clipboard.setData(ClipboardData(text: value));
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(
                    AppLocalizations.of(context)!.transferSuccessScreenCopiedSnackBar,
                  ),
                ),
              );
            },
            child: Padding(
              padding: const EdgeInsets.all(4),
              child: Icon(Icons.copy, size: 16, color: Colors.grey.shade600),
            ),
          ),
        ],
      ],
    );

    return LayoutBuilder(
      builder: (context, constraints) {
        final textScale = MediaQuery.textScalerOf(context).scale(1);
        final stackRow = constraints.maxWidth < 320 || textScale > 1.2;

        if (stackRow) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              labelText,
              const SizedBox(height: 4),
              Align(alignment: Alignment.centerRight, child: valueRow),
            ],
          );
        }

        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(flex: 2, child: labelText),
            const SizedBox(width: 12),
            Expanded(flex: 3, child: valueRow),
          ],
        );
      },
    );
  }

  String _wrapLongInlineText(String text) {
    return text.replaceAllMapped(
      RegExp(r'([/_.\-:?=&])'),
      (match) => '${match.group(1)}\u200B',
    );
  }

  Widget _buildActionButtons() {
    return Column(
      children: [
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          child: ElevatedButton(
            onPressed: () {
              Navigator.of(context).popUntil((route) => route.isFirst);
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF0984e3),
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 16),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              elevation: 0,
            ),
            child: Text(
              AppLocalizations.of(context)!.transferSuccessScreenHomeButton,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
            ),
          ),
        ),
      ],
    );
  }
}
