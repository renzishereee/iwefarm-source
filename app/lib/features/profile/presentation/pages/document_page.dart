import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';
import 'package:iwefarm/features/profile/services/document_service.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/profile/services/local_document_ocr_service.dart';
import 'package:iwefarm/features/profile/models/user_document.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
import 'dart:io';

class DocumentPage extends StatefulWidget {
  const DocumentPage({super.key});

  @override
  State<DocumentPage> createState() => _DocumentPageState();
}

class _DocumentPageState extends State<DocumentPage>
    with TickerProviderStateMixin {
  UserDocument? _document;
  bool _isLoading = true;
  String? _error;

  late AnimationController _fadeController;
  late AnimationController _slideController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
    _loadDocument();
  }

  void _initializeAnimations() {
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );
    _slideController = AnimationController(
      duration: const Duration(milliseconds: 600),
      vsync: this,
    );

    _fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeInOut),
    );

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, 0.2),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(parent: _slideController, curve: Curves.easeOutCubic),
    );
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    super.dispose();
  }

  Future<void> _loadDocument() async {
    try {
      final document = await DocumentService.fetchMyDocument();
      if (mounted) {
        setState(() {
          _document = document;
          _isLoading = false;
          _error = null;
        });
        _fadeController.forward();
        _slideController.forward();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _showUploadDialog() async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder:
          (context) => _UploadDocumentSheet(
            onUploaded: () {
              _loadDocument();
            },
            existingDocument:
                _document?.isRejectedStatus == true ? _document : null,
          ),
    );
  }

  Color _getApprovalStatusColor() {
    if (_document == null) return Colors.grey;
    switch (_document!.isApproved.toLowerCase()) {
      case 'approved':
        return const Color(0xFF4D785E);
      case 'rejected':
        return Colors.red;
      case 'pending':
      default:
        return Colors.orange;
    }
  }

  IconData _getApprovalStatusIcon() {
    if (_document == null) return Icons.help_outline;
    switch (_document!.isApproved.toLowerCase()) {
      case 'approved':
        return Icons.verified;
      case 'rejected':
        return Icons.cancel;
      case 'pending':
      default:
        return Icons.pending;
    }
  }

  IconData _getInfoBoxIcon() {
    if (_document == null) return Icons.info_outline;
    switch (_document!.isApproved.toLowerCase()) {
      case 'approved':
        return Icons.check_circle_outline;
      case 'rejected':
        return Icons.error_outline;
      case 'pending':
      default:
        return Icons.info_outline;
    }
  }

  String _getInfoBoxMessage() {
    if (_document == null) return '';
    switch (_document!.isApproved.toLowerCase()) {
      case 'approved':
        return AppLocalizations.of(context)!.documentPageInfoApproved;
      case 'rejected':
        return AppLocalizations.of(context)!.documentPageInfoRejected;
      case 'pending':
      default:
        return AppLocalizations.of(context)!.documentPageInfoPending;
    }
  }

  void _showImagePreview(String imageUrl, String title) {
    showDialog(
      context: context,
      builder:
          (context) => Dialog(
            backgroundColor: Colors.transparent,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: const BoxDecoration(
                    color: Colors.black87,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(12),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 16,
                        ),
                      ),
                      IconButton(
                        onPressed: () => Navigator.pop(context),
                        icon: const Icon(Icons.close, color: Colors.white),
                      ),
                    ],
                  ),
                ),
                Container(
                  constraints: BoxConstraints(
                    maxHeight: MediaQuery.of(context).size.height * 0.7,
                  ),
                  decoration: const BoxDecoration(
                    color: Colors.black87,
                    borderRadius: BorderRadius.vertical(
                      bottom: Radius.circular(12),
                    ),
                  ),
                  child: InteractiveViewer(
                    child: Image.network(
                      imageUrl,
                      fit: BoxFit.contain,
                      errorBuilder:
                          (context, error, stackTrace) => const Center(
                            child: Icon(Icons.error, color: Colors.white),
                          ),
                    ),
                  ),
                ),
              ],
            ),
          ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF4D785E), Color(0xFF6B9080)],
          ),
        ),
        child: SafeArea(
          child: Column(
            children: [_buildAppBar(), Expanded(child: _buildBody())],
          ),
        ),
      ),
    );
  }

  Widget _buildAppBar() {
    return Container(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          Container(
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(12),
            ),
            child: IconButton(
              onPressed: () => Navigator.pop(context),
              icon: const Icon(Icons.arrow_back_ios, color: Colors.white),
            ),
          ),
          Expanded(
            child: Text(
              AppLocalizations.of(context)!.documentPageTitle,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w600,
                color: Colors.white,
              ),
            ),
          ),
          const SizedBox(width: 48),
        ],
      ),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(color: Colors.white),
      );
    }

    if (_error != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.white70),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.documentPageLoadError,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.white,
              ),
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                setState(() {
                  _isLoading = true;
                  _error = null;
                });
                _loadDocument();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF4D785E),
              ),
              child: Text(AppLocalizations.of(context)!.documentPageRetry),
            ),
          ],
        ),
      );
    }

    return FadeTransition(
      opacity: _fadeAnimation,
      child: SlideTransition(
        position: _slideAnimation,
        child: Container(
          margin: const EdgeInsets.only(top: 20),
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
          ),
          child: _document == null ? _buildEmptyState() : _buildDocumentView(),
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.credit_card, size: 80, color: Colors.grey),
            const SizedBox(height: 16),
            Text(
              AppLocalizations.of(context)!.documentPageEmptyTitle,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              AppLocalizations.of(context)!.documentPageEmptySubtitle,
              style: const TextStyle(fontSize: 14, color: Colors.grey),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              onPressed: _showUploadDialog,
              icon: const Icon(Icons.add),
              label: Text(AppLocalizations.of(context)!.documentPageAddButton),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF4D785E),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 12,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDocumentView() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFF4D785E).withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: const Color(0xFF4D785E).withValues(alpha: 0.3),
              ),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF4D785E),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Icon(
                    Icons.credit_card,
                    color: Colors.white,
                    size: 24,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _document!.typeName,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        AppLocalizations.of(context)!.documentPageIdNumberLabel(_document!.displayIdNumber),
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.grey.shade600,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: _getApprovalStatusColor().withValues(
                            alpha: 0.1,
                          ),
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(
                            color: _getApprovalStatusColor().withValues(
                              alpha: 0.3,
                            ),
                          ),
                        ),
                        child: Text(
                          _document!.approvalStatusText,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w500,
                            color: _getApprovalStatusColor(),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                Icon(
                  _getApprovalStatusIcon(),
                  color: _getApprovalStatusColor(),
                  size: 28,
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          Text(
            AppLocalizations.of(context)!.documentPageImagesSection,
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: Colors.black87,
            ),
          ),
          const SizedBox(height: 16),

          _buildImageCard(title: AppLocalizations.of(context)!.documentPageFrontSide, imageUrl: _document!.frontImage),
          const SizedBox(height: 16),

          _buildImageCard(title: AppLocalizations.of(context)!.documentPageBackSide, imageUrl: _document!.behindImage),
          const SizedBox(height: 32),

          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: _getApprovalStatusColor().withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: _getApprovalStatusColor().withValues(alpha: 0.3),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  _getInfoBoxIcon(),
                  color: _getApprovalStatusColor(),
                  size: 24,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    _getInfoBoxMessage(),
                    style: TextStyle(
                      fontSize: 14,
                      color: _getApprovalStatusColor().withValues(alpha: 0.9),
                      height: 1.4,
                    ),
                  ),
                ),
              ],
            ),
          ),

          if (_document!.isRejectedStatus) ...[
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: _showUploadDialog,
                icon: const Icon(Icons.upload_file),
                label: Text(AppLocalizations.of(context)!.documentPageReuploadButton),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF4D785E),
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildImageCard({required String title, required String imageUrl}) {
    return GestureDetector(
      onTap: () => _showImagePreview(imageUrl, title),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.grey.shade200),
          boxShadow: [
            BoxShadow(
              color: Colors.grey.shade200,
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                      color: Colors.black87,
                    ),
                  ),
                  const Icon(Icons.zoom_in, size: 20, color: Colors.grey),
                ],
              ),
            ),
            ClipRRect(
              borderRadius: const BorderRadius.vertical(
                bottom: Radius.circular(12),
              ),
              child: Image.network(
                imageUrl,
                height: 200,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder:
                    (context, error, stackTrace) => Container(
                      height: 200,
                      color: Colors.grey.shade200,
                      child: const Center(
                        child: Icon(Icons.error, size: 48, color: Colors.grey),
                      ),
                    ),
                loadingBuilder: (context, child, loadingProgress) {
                  if (loadingProgress == null) return child;
                  return Container(
                    height: 200,
                    color: Colors.grey.shade200,
                    child: Center(
                      child: CircularProgressIndicator(
                        value:
                            loadingProgress.expectedTotalBytes != null
                                ? loadingProgress.cumulativeBytesLoaded /
                                    loadingProgress.expectedTotalBytes!
                                : null,
                        color: const Color(0xFF4D785E),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SlashDateInputFormatter extends TextInputFormatter {
  const _SlashDateInputFormatter();

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final digits = newValue.text.replaceAll(RegExp(r'\D'), '');
    final limitedDigits = digits.length > 8 ? digits.substring(0, 8) : digits;
    final buffer = StringBuffer();

    for (var i = 0; i < limitedDigits.length; i++) {
      if (i == 2 || i == 4) buffer.write('/');
      buffer.write(limitedDigits[i]);
    }

    final formatted = buffer.toString();
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

class _UploadDocumentSheet extends StatefulWidget {
  final VoidCallback onUploaded;
  final UserDocument? existingDocument;

  const _UploadDocumentSheet({required this.onUploaded, this.existingDocument});

  @override
  State<_UploadDocumentSheet> createState() => _UploadDocumentSheetState();
}

class _UploadDocumentSheetState extends State<_UploadDocumentSheet> {
  final _formKey = GlobalKey<FormState>();
  final _idNumberController = TextEditingController();
  final _fullNameController = TextEditingController();
  final _dobController = TextEditingController();
  final _genderController = TextEditingController();
  final _addressController = TextEditingController();
  final _issueDateController = TextEditingController();
  final _expiryDateController = TextEditingController();
  final _issuePlaceController = TextEditingController();
  String _selectedType = 'cccd';
  File? _frontImage;
  File? _behindImage;
  bool _isUploading = false;
  bool _isOcrLoading = false;
  bool _acceptTerms = false;
  String? _errorMessage;

  final ImagePicker _picker = ImagePicker();

  final List<Map<String, String>> _documentTypes = [
    {'value': 'cccd', 'label': 'Căn cước công dân'},
    {'value': 'driver-license', 'label': 'Bằng lái xe'},
    {'value': 'passport', 'label': 'Hộ chiếu'},
  ];

  String _docTypeLabel(String value) {
    final en = LanguageCubit.currentLanguageCode == 'en';
    switch (value) {
      case 'cccd':
        return en ? 'Citizen ID card' : 'Căn cước công dân';
      case 'driver-license':
        return en ? "Driver's license" : 'Bằng lái xe';
      case 'passport':
        return en ? 'Passport' : 'Hộ chiếu';
      default:
        return value;
    }
  }

  @override
  void initState() {
    super.initState();
    if (widget.existingDocument != null) {
      _idNumberController.text = widget.existingDocument!.idNumber;
      _fullNameController.text = widget.existingDocument!.fullName;
      _dobController.text = _formatDocumentDate(widget.existingDocument!.dob);
      _genderController.text = widget.existingDocument!.gender;
      _addressController.text = widget.existingDocument!.address;
      _issueDateController.text = _formatDocumentDate(
        widget.existingDocument!.issueDate,
      );
      _expiryDateController.text = _formatDocumentDate(
        widget.existingDocument!.expiryDate,
      );
      _issuePlaceController.text = widget.existingDocument!.issuePlace;
      _selectedType = widget.existingDocument!.type;
    }
  }

  @override
  void dispose() {
    _idNumberController.dispose();
    _fullNameController.dispose();
    _dobController.dispose();
    _genderController.dispose();
    _addressController.dispose();
    _issueDateController.dispose();
    _expiryDateController.dispose();
    _issuePlaceController.dispose();
    super.dispose();
  }

  Future<void> _pickImage(bool isFront) async {
    try {
      final XFile? image = await _picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 1920,
        maxHeight: 1080,
        imageQuality: 85,
      );

      if (image != null) {
        setState(() {
          if (isFront) {
            _frontImage = File(image.path);
          } else {
            _behindImage = File(image.path);
          }
          _errorMessage = null;
        });

        await _runOcr(File(image.path), isFront);
      }
    } catch (e) {
      setState(() {
        _errorMessage = AppLocalizations.of(context)!.documentPagePickImageError(e.toString());
      });
    }
  }

  Future<void> _runOcr(File image, bool isFront) async {
    setState(() {
      _isOcrLoading = true;
    });

    try {
      final result = await LocalDocumentOcrService.recognize(
        image,
        isFront: isFront,
      );

      if (!mounted) return;

      if (result['success'] == true) {
        final data = Map<String, dynamic>.from(result['data'] ?? {});
        setState(() {
          if (isFront) {
            final idNum = data['id_number']?.toString().trim() ?? '';
            if (idNum.isNotEmpty) {
              _idNumberController.text = idNum;
            }

            final fullName = data['full_name']?.toString().trim() ?? '';
            if (fullName.isNotEmpty) {
              _fullNameController.text = fullName;
            }

            final dob = data['dob']?.toString().trim() ?? '';
            if (dob.isNotEmpty) {
              _dobController.text = _formatDocumentDate(dob);
            }

            final gender = data['gender']?.toString().trim() ?? '';
            if (gender.isNotEmpty) {
              _genderController.text = gender;
            }

            final address = data['address']?.toString().trim() ?? '';
            if (address.isNotEmpty) {
              _addressController.text = address;
            }
          }

          final issueDate = data['issue_date']?.toString().trim() ?? '';
          if (issueDate.isNotEmpty) {
            _issueDateController.text = _formatDocumentDate(issueDate);
          }

          final expiryDate = data['expiry_date']?.toString().trim() ?? '';
          if (expiryDate.isNotEmpty) {
            _expiryDateController.text = _formatDocumentDate(expiryDate);
          }

          final issuePlace = data['issue_place']?.toString().trim() ?? '';
          if (issuePlace.isNotEmpty) {
            _issuePlaceController.text = issuePlace;
          }
        });
        _showSuccessSnackBar(
          AppLocalizations.of(context)!.documentPageOcrSuccess,
        );
      } else {
        _showErrorSnackBar(result['message'] ?? AppLocalizations.of(context)!.documentPageOcrFailed);
      }
    } finally {
      if (mounted) {
        setState(() {
          _isOcrLoading = false;
        });
      }
    }
  }

  Future<void> _uploadDocument() async {
    if (_formKey.currentState == null || !_formKey.currentState!.validate()) {
      return;
    }

    if (_frontImage == null || _behindImage == null) {
      setState(() {
        _errorMessage = AppLocalizations.of(context)!.documentPageMissingImages;
      });
      return;
    }

    if (!_acceptTerms) {
      setState(() {
        _errorMessage =
            AppLocalizations.of(context)!.documentPageMustAcceptTerms;
      });
      return;
    }

    setState(() {
      _isUploading = true;
      _errorMessage = null;
    });

    try {
      final result = await DocumentService.uploadDocument(
        idNumber: _idNumberController.text.trim(),
        type: _selectedType,
        frontImage: _frontImage!,
        behindImage: _behindImage!,
        fullName: _fullNameController.text,
        dob: _normalizeDocumentDate(_dobController.text),
        gender: _genderController.text,
        address: _addressController.text,
        issueDate: _normalizeDocumentDate(_issueDateController.text),
        expiryDate: _normalizeDocumentDate(_expiryDateController.text),
        issuePlace: _issuePlaceController.text,
        termsAccepted: _acceptTerms,
      );

      if (result['success'] == true) {
        if (!mounted) return;
        _showSuccessSnackBar(result['message'] ?? AppLocalizations.of(context)!.documentPageUploadSuccess);
        Navigator.pop(context);
        widget.onUploaded();
      } else {
        final message = result['message']?.toString() ?? AppLocalizations.of(context)!.documentPageUploadFailed;
        if (message.contains('"success":true') ||
            message.contains('\\"success\\":true')) {
          if (!mounted) return;
          _showSuccessSnackBar(AppLocalizations.of(context)!.documentPageUploadSuccess);
          Navigator.pop(context);
          widget.onUploaded();
          return;
        }
        setState(() {
          _errorMessage = _cleanUploadErrorMessage(message);
        });
      }
    } catch (e) {
      final message = e.toString();
      if (message.contains('"success":true')) {
        if (!mounted) return;
        _showSuccessSnackBar(AppLocalizations.of(context)!.documentPageUploadSuccess);
        Navigator.pop(context);
        widget.onUploaded();
        return;
      }
      setState(() {
        _errorMessage = _cleanUploadErrorMessage(message);
      });
    } finally {
      if (mounted) {
        setState(() {
          _isUploading = false;
        });
      }
    }
  }

  String _cleanUploadErrorMessage(String message) {
    if (message.contains('"success":true') ||
        message.contains('\\"success\\":true')) {
      return AppLocalizations.of(context)!.documentPageUploadSuccessReload;
    }
    return message
        .replaceFirst(RegExp(r'^(Exception:|Error:|FormatException:)\s*'), '')
        .trim();
  }

  void _showSuccessSnackBar(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.green),
    );
  }

  void _showErrorSnackBar(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.red),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bool showOcrFields =
        (_frontImage != null && _behindImage != null && !_isOcrLoading) ||
        widget.existingDocument != null;

    return Container(
      height: MediaQuery.of(context).size.height * 0.85,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      child: Column(
        children: [
          Container(
            margin: const EdgeInsets.symmetric(vertical: 12),
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: Colors.grey[300],
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Column(
              children: [
                Text(
                  widget.existingDocument != null
                      ? AppLocalizations.of(context)!.documentPageReuploadButton
                      : AppLocalizations.of(context)!.documentPageSheetAddTitle,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w600,
                    color: Colors.black87,
                  ),
                ),
                if (widget.existingDocument != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    AppLocalizations.of(context)!.documentPageRejectedNote,
                    style: TextStyle(fontSize: 14, color: Colors.red.shade600),
                    textAlign: TextAlign.center,
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 20),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (widget.existingDocument != null) ...[
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.orange.shade50,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.orange.shade200),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.info_outline,
                              color: Colors.orange.shade700,
                              size: 24,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                AppLocalizations.of(context)!.documentPagePrefilledInfo,
                                style: TextStyle(
                                  fontSize: 13,
                                  color: Colors.orange.shade900,
                                  height: 1.4,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 24),
                    ],

                    Text(
                      AppLocalizations.of(context)!.documentPageFrontImageLabel,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w500,
                        color: Colors.black87,
                      ),
                    ),
                    const SizedBox(height: 8),
                    _buildImagePicker(
                      image: _frontImage,
                      onTap: () => _pickImage(true),
                      label: AppLocalizations.of(context)!.documentPagePickFrontImage,
                    ),
                    const SizedBox(height: 24),

                    Text(
                      AppLocalizations.of(context)!.documentPageBackImageLabel,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w500,
                        color: Colors.black87,
                      ),
                    ),
                    const SizedBox(height: 8),
                    _buildImagePicker(
                      image: _behindImage,
                      onTap: () => _pickImage(false),
                      label: AppLocalizations.of(context)!.documentPagePickBackImage,
                    ),
                    const SizedBox(height: 24),

                    if (!showOcrFields && !_isOcrLoading) ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(
                            0xFF4D785E,
                          ).withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          children: [
                            const Icon(
                              Icons.info_outline,
                              color: Color(0xFF4D785E),
                              size: 20,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                AppLocalizations.of(context)!.documentPagePickBothHint,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 24),
                    ],

                    if (_isOcrLoading) ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(
                            0xFF4D785E,
                          ).withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          children: [
                            const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                AppLocalizations.of(context)!.documentPageOcrLoading,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 24),
                    ],

                    if (showOcrFields) ...[
                      Text(
                        AppLocalizations.of(context)!.documentPageTypeLabel,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w500,
                          color: Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 8),
                      DropdownButtonFormField<String>(
                        initialValue: _selectedType,
                        decoration: InputDecoration(
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 16,
                          ),
                        ),
                        items:
                            _documentTypes.map((type) {
                              return DropdownMenuItem(
                                value: type['value'],
                                child: Text(_docTypeLabel(type['value']!)),
                              );
                            }).toList(),
                        onChanged: (value) {
                          setState(() {
                            _selectedType = value!;
                          });
                        },
                      ),
                      const SizedBox(height: 24),

                      Text(
                        AppLocalizations.of(context)!.documentPageIdNumberFieldLabel,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w500,
                          color: Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 8),
                      TextFormField(
                        controller: _idNumberController,
                        decoration: InputDecoration(
                          hintText: AppLocalizations.of(context)!.documentPageIdNumberHint,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 16,
                          ),
                        ),
                        keyboardType: TextInputType.number,
                        validator: (value) {
                          if (value == null || value.isEmpty) {
                            return AppLocalizations.of(context)!.documentPageIdNumberRequired;
                          }
                          if (value.length < 8) {
                            return AppLocalizations.of(context)!.documentPageIdNumberTooShort;
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16),

                      _buildTextField(
                        controller: _fullNameController,
                        label: AppLocalizations.of(context)!.documentPageFullNameLabel,
                        hintText: AppLocalizations.of(context)!.documentPageFullNameHint,
                        textCapitalization: TextCapitalization.words,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: _buildTextField(
                              controller: _dobController,
                              label: AppLocalizations.of(context)!.documentPageDobLabel,
                              hintText: AppLocalizations.of(context)!.documentPageDateHint,
                              keyboardType: TextInputType.number,
                              inputFormatters: _dateInputFormatters,
                              validator: _dateValidator(AppLocalizations.of(context)!.documentPageDobLabel),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _buildTextField(
                              controller: _genderController,
                              label: AppLocalizations.of(context)!.documentPageGenderLabel,
                              hintText: AppLocalizations.of(context)!.documentPageGenderHint,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      _buildTextField(
                        controller: _addressController,
                        label: AppLocalizations.of(context)!.documentPageAddressLabel,
                        hintText: AppLocalizations.of(context)!.documentPageAddressHint,
                        maxLines: 2,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: _buildTextField(
                              controller: _issueDateController,
                              label: AppLocalizations.of(context)!.documentPageIssueDateLabel,
                              hintText: AppLocalizations.of(context)!.documentPageDateHint,
                              keyboardType: TextInputType.number,
                              inputFormatters: _dateInputFormatters,
                              validator: _dateValidator(AppLocalizations.of(context)!.documentPageIssueDateLabel),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _buildTextField(
                              controller: _expiryDateController,
                              label: AppLocalizations.of(context)!.documentPageExpiryDateLabel,
                              hintText: AppLocalizations.of(context)!.documentPageDateHint,
                              keyboardType: TextInputType.number,
                              inputFormatters: _dateInputFormatters,
                              validator: _optionalDateValidator(AppLocalizations.of(context)!.documentPageExpiryDateLabel),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      _buildTextField(
                        controller: _issuePlaceController,
                        label: AppLocalizations.of(context)!.documentPageIssuePlaceLabel,
                        hintText: AppLocalizations.of(context)!.documentPageIssuePlaceHint,
                      ),
                      const SizedBox(height: 24),

                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.amber.shade50,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.amber.shade200),
                        ),
                        child: Text(
                          AppLocalizations.of(context)!.documentPageTermsDisclaimer,
                          style: TextStyle(
                            fontSize: 13,
                            color: Colors.amber.shade900,
                            height: 1.4,
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      CheckboxListTile(
                        contentPadding: EdgeInsets.zero,
                        value: _acceptTerms,
                        onChanged: (value) {
                          setState(() {
                            _acceptTerms = value ?? false;
                            if (_acceptTerms) _errorMessage = null;
                          });
                        },
                        controlAffinity: ListTileControlAffinity.leading,
                        title: Text(
                          AppLocalizations.of(context)!.documentPageTermsConsent,
                          style: const TextStyle(fontSize: 13, height: 1.4),
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],

                    if (_errorMessage != null) ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.red.shade50,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.red.shade200),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.error_outline,
                              color: Colors.red.shade700,
                              size: 20,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _errorMessage!,
                                style: TextStyle(
                                  fontSize: 14,
                                  color: Colors.red.shade700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],

                    if (showOcrFields)
                      SizedBox(
                        width: double.infinity,
                        height: 56,
                        child: ElevatedButton(
                          onPressed: _isUploading ? null : _uploadDocument,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4D785E),
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                            ),
                          ),
                          child:
                              _isUploading
                                  ? const SizedBox(
                                    width: 24,
                                    height: 24,
                                    child: CircularProgressIndicator(
                                      color: Colors.white,
                                      strokeWidth: 2,
                                    ),
                                  )
                                  : Text(
                                    widget.existingDocument != null
                                        ? AppLocalizations.of(context)!.documentPageReuploadButton
                                        : AppLocalizations.of(context)!.documentPageUploadButton,
                                    style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required String hintText,
    TextInputType? keyboardType,
    TextCapitalization textCapitalization = TextCapitalization.none,
    int maxLines = 1,
    List<TextInputFormatter>? inputFormatters,
    String? Function(String?)? validator,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w500,
            color: Colors.black87,
          ),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          textCapitalization: textCapitalization,
          maxLines: maxLines,
          inputFormatters: inputFormatters,
          decoration: InputDecoration(
            hintText: hintText,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 16,
            ),
          ),
          validator:
              validator ??
              (value) {
                if (value == null || value.trim().isEmpty) {
                  return AppLocalizations.of(context)!.documentPageFieldRequired(label);
                }
                return null;
              },
        ),
      ],
    );
  }

  static final List<TextInputFormatter> _dateInputFormatters = [
    FilteringTextInputFormatter.digitsOnly,
    _SlashDateInputFormatter(),
  ];

  String? Function(String?) _dateValidator(String label) {
    return (value) {
      if (value == null || value.trim().isEmpty) {
        return AppLocalizations.of(context)!.documentPageFieldRequired(label);
      }
      if (_parseDisplayDate(value) == null) {
        return AppLocalizations.of(context)!.documentPageDateFormatError;
      }
      return null;
    };
  }

  String? Function(String?) _optionalDateValidator(String label) {
    return (value) {
      if (value == null || value.trim().isEmpty) return null;
      if (_parseDisplayDate(value) == null) {
        return AppLocalizations.of(context)!.documentPageDateFormatError;
      }
      return null;
    };
  }

  String _formatDocumentDate(String value) {
    final parsed = _parseDocumentDate(value);
    if (parsed == null) return value;
    return DateFormat('dd/MM/yyyy').format(parsed);
  }

  String _normalizeDocumentDate(String value) {
    final parsed = _parseDocumentDate(value);
    if (parsed == null) return value.trim();
    return DateFormat('yyyy-MM-dd').format(parsed);
  }

  DateTime? _parseDisplayDate(String? value) {
    if (value == null) return null;
    return _parseDocumentDate(value);
  }

  DateTime? _parseDocumentDate(String value) {
    final trimmed = value.trim();
    if (trimmed.isEmpty) return null;

    final iso = DateTime.tryParse(trimmed);
    if (iso != null) return iso;

    try {
      return DateFormat('dd/MM/yyyy').parseStrict(trimmed);
    } catch (_) {
      return null;
    }
  }

  Widget _buildImagePicker({
    required File? image,
    required VoidCallback onTap,
    required String label,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 180,
        decoration: BoxDecoration(
          color: Colors.grey.shade100,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.grey.shade300),
        ),
        child:
            image == null
                ? Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      Icons.add_photo_alternate,
                      size: 48,
                      color: Colors.grey.shade400,
                    ),
                    const SizedBox(height: 8),
                    Text(label, style: TextStyle(color: Colors.grey.shade600)),
                  ],
                )
                : ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.file(
                    image,
                    fit: BoxFit.cover,
                    width: double.infinity,
                  ),
                ),
      ),
    );
  }
}
