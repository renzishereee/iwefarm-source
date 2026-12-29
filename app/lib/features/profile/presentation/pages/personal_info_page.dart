import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/features/profile/models/user_profile.dart';
import 'package:intl/intl.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart' as core;
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'add_address_page.dart';
import '../../services/address_service.dart';
import '../components/profile_header.dart';
import '../components/editable_fields.dart';
import '../components/read_only_fields.dart';

class PersonalInfoPage extends StatefulWidget {
  const PersonalInfoPage({super.key});

  @override
  State<PersonalInfoPage> createState() => _PersonalInfoPageState();
}

class _PersonalInfoPageState extends State<PersonalInfoPage>
    with TickerProviderStateMixin {
  UserProfile? _userProfile;
  bool _isLoading = true;
  bool _isEditing = false;
  bool _isSaving = false;
  String? _error;

  late AnimationController _fadeController;
  late AnimationController _slideController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;

  final _formKey = GlobalKey<FormState>();
  late TextEditingController _nameController;
  late TextEditingController _phoneController;
  late TextEditingController _bioController;

  String? _selectedGender;
  DateTime? _selectedDate;
  File? _selectedImage;
  final ImagePicker _picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    _initializeControllers();
    _initializeAnimations();
    _loadUserProfile();
  }

  void _initializeControllers() {
    _nameController = TextEditingController();
    _phoneController = TextEditingController();
    _bioController = TextEditingController();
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
    _nameController.dispose();
    _phoneController.dispose();
    _bioController.dispose();
    super.dispose();
  }

  Future<void> _loadUserProfile() async {
    try {
      final profile = await ProfileService.fetchMyProfile();
      if (mounted) {
        setState(() {
          _userProfile = profile;
          _isLoading = false;
          _populateFields();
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

  void _populateFields() {
    if (_userProfile != null) {
      _nameController.text = _userProfile!.fullName;
      _phoneController.text = _userProfile!.phone ?? '';
      _bioController.text = _userProfile!.bio ?? '';
      _selectedGender = _userProfile!.gender;
      if (_userProfile!.dateOfBirth != null) {
        _selectedDate = _parseProfileDate(_userProfile!.dateOfBirth!);
      }
    }
  }

  Future<void> _pickImage() async {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder:
          (context) => Container(
            padding: const EdgeInsets.all(20),
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey[300],
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(height: 20),
                Text(
                  AppLocalizations.of(context)!.personalInfoPageChooseAvatar,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 20),
                Row(
                  children: [
                    Expanded(
                      child: _buildImageOption(
                        icon: Icons.camera_alt,
                        label: AppLocalizations.of(context)!.personalInfoPageCamera,
                        onTap: () => _getImage(ImageSource.camera),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: _buildImageOption(
                        icon: Icons.photo_library,
                        label: AppLocalizations.of(context)!.personalInfoPageGallery,
                        onTap: () => _getImage(ImageSource.gallery),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
              ],
            ),
          ),
    );
  }

  Widget _buildImageOption({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 20),
        decoration: BoxDecoration(
          color: const Color(0xFF4D785E).withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: const Color(0xFF4D785E).withValues(alpha: 0.3),
          ),
        ),
        child: Column(
          children: [
            Icon(icon, size: 32, color: const Color(0xFF4D785E)),
            const SizedBox(height: 8),
            Text(
              label,
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w500,
                color: Color(0xFF4D785E),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _getImage(ImageSource source) async {
    Navigator.pop(context);
    try {
      final XFile? image = await _picker.pickImage(
        source: source,
        maxWidth: 800,
        maxHeight: 800,
        imageQuality: 80,
      );

      if (image != null) {
        setState(() {
          _selectedImage = File(image.path);
        });
      }
    } catch (e) {
      _showErrorSnackBar(AppLocalizations.of(context)!.personalInfoPageImagePickError(e.toString()));
    }
  }

  Future<void> _selectDate() async {
    final DateTime? picked = await showDialog<DateTime>(
      context: context,
      builder: (_) => _BirthDateInputDialog(initialDate: _selectedDate),
    );

    if (picked != null && mounted) {
      setState(() {
        _selectedDate = picked;
      });
    }
  }

  DateTime? _parseProfileDate(String value) {
    final trimmed = value.trim();
    if (trimmed.isEmpty) return null;

    final isoDate = DateTime.tryParse(trimmed);
    if (isoDate != null) return isoDate;

    try {
      return DateFormat('dd/MM/yyyy').parseStrict(trimmed);
    } catch (_) {
      return null;
    }
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isSaving = true;
    });

    try {
      final request = http.MultipartRequest(
        'PUT',
        Uri.parse('${core.ApiEndpoints.baseUrl}/user/profile'),
      );

      final headers = await core.ApiEndpoints.authHeaders();
      request.headers.addAll(headers);

      request.fields['full_name'] = _nameController.text.trim();
      request.fields['phone'] = _phoneController.text.trim();
      request.fields['bio'] = _bioController.text.trim();

      if (_selectedGender != null) {
        request.fields['gender'] = _selectedGender!;
      }

      if (_selectedDate != null) {
        request.fields['dob'] = DateFormat('yyyy-MM-dd').format(_selectedDate!);
      }

      if (_selectedImage != null) {
        request.files.add(
          await http.MultipartFile.fromPath('avatar', _selectedImage!.path),
        );
      }

      final response = await request.send();
      await response.stream.bytesToString();

      if (response.statusCode == 200 || response.statusCode == 201) {
        _showSuccessSnackBar(AppLocalizations.of(context)!.personalInfoPageUpdateSuccess);
        setState(() {
          _isEditing = false;
          _selectedImage = null;
        });
        await _loadUserProfile();
      } else {
        throw Exception(
          AppLocalizations.of(context)!
              .personalInfoPageUpdateFailedStatus(response.statusCode),
        );
      }
    } catch (e) {
      _showErrorSnackBar(AppLocalizations.of(context)!.personalInfoPageUpdateError(e.toString()));
    } finally {
      setState(() {
        _isSaving = false;
      });
    }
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

  void _showLoadingDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder:
          (context) => const Center(
            child: CircularProgressIndicator(color: Color(0xFF4D785E)),
          ),
    );
  }

  void _showAddressDialog() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder:
          (context) => Container(
            height: MediaQuery.of(context).size.height * 0.7,
            padding: const EdgeInsets.all(20),
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: Colors.grey[300],
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      AppLocalizations.of(context)!.personalInfoPageManageAddresses,
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF4D785E),
                      ),
                    ),
                    IconButton(
                      onPressed: () {
                        _addNewAddress();
                      },
                      icon: const Icon(Icons.add, color: Color(0xFF4D785E)),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                Expanded(
                  child:
                      (_userProfile?.addresses?.isEmpty ?? true)
                          ? Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Icon(
                                  Icons.location_off,
                                  size: 64,
                                  color: Colors.grey,
                                ),
                                const SizedBox(height: 16),
                                Text(
                                  AppLocalizations.of(context)!.personalInfoPageNoAddresses,
                                  style: const TextStyle(
                                    fontSize: 16,
                                    color: Colors.grey,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          )
                          : ListView.builder(
                            itemCount: _userProfile!.addresses?.length ?? 0,
                            itemBuilder: (context, index) {
                              final address = _userProfile!.addresses![index];
                              return _buildAddressItem(address, index);
                            },
                          ),
                ),
              ],
            ),
          ),
    );
  }

  Widget _buildAddressItem(address, int index) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color:
            address.isDefault
                ? const Color(0xFF4D785E).withValues(alpha: 0.1)
                : Colors.grey.shade50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color:
              address.isDefault
                  ? const Color(0xFF4D785E)
                  : Colors.grey.shade300,
          width: address.isDefault ? 2 : 1,
        ),
      ),
      child: Row(
        children: [
          Icon(
            address.isDefault ? Icons.home : Icons.location_on_outlined,
            color: address.isDefault ? const Color(0xFF4D785E) : Colors.grey,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  address.displayAddress,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight:
                        address.isDefault ? FontWeight.w600 : FontWeight.normal,
                    color: Colors.black87,
                  ),
                ),
                if (address.isDefault)
                  Text(
                    AppLocalizations.of(context)!.personalInfoPageDefaultAddress,
                    style: const TextStyle(
                      fontSize: 12,
                      color: Color(0xFF4D785E),
                      fontWeight: FontWeight.w500,
                    ),
                  ),
              ],
            ),
          ),
          PopupMenuButton<String>(
            onSelected: (value) {
              switch (value) {
                case 'set_default':
                  if (address.id != null) {
                    _setDefaultAddress(address.id!);
                  }
                  break;
                case 'edit':
                  _editAddress(address);
                  break;
                case 'delete':
                  if (address.id != null) {
                    _deleteAddress(address.id!);
                  }
                  break;
              }
            },
            itemBuilder:
                (context) => [
                  if (!address.isDefault && address.id != null)
                    PopupMenuItem(
                      value: 'set_default',
                      child: Row(
                        children: [
                          const Icon(Icons.star, size: 20),
                          const SizedBox(width: 8),
                          Text(AppLocalizations.of(context)!.personalInfoPageSetAsDefault),
                        ],
                      ),
                    ),
                  PopupMenuItem(
                    value: 'edit',
                    child: Row(
                      children: [
                        const Icon(Icons.edit, size: 20),
                        const SizedBox(width: 8),
                        Text(AppLocalizations.of(context)!.personalInfoPageEdit),
                      ],
                    ),
                  ),
                  if ((_userProfile!.addresses?.length ?? 0) > 1 &&
                      address.id != null)
                    PopupMenuItem(
                      value: 'delete',
                      child: Row(
                        children: [
                          const Icon(Icons.delete, size: 20, color: Colors.red),
                          const SizedBox(width: 8),
                          Text(AppLocalizations.of(context)!.personalInfoPageDelete, style: const TextStyle(color: Colors.red)),
                        ],
                      ),
                    ),
                ],
          ),
        ],
      ),
    );
  }

  void _addNewAddress() {
    Navigator.pop(context);

    List<Map<String, dynamic>> existingAddresses = [];
    if (_userProfile?.addresses != null) {
      existingAddresses =
          _userProfile!.addresses!
              .map((addr) => AddressService.addressToMap(addr))
              .toList();
    }

    Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (context) => AddAddressPage(
              existingAddresses: existingAddresses,
              onAddressAdded: () {
                _loadUserProfile();
              },
            ),
      ),
    );
  }

  void _setDefaultAddress(String addressId) async {
    Navigator.pop(context);

    try {
      _showLoadingDialog();

      List<Map<String, dynamic>> existingAddresses = [];
      if (_userProfile?.addresses != null) {
        existingAddresses =
            _userProfile!.addresses!
                .map((addr) => AddressService.addressToMap(addr))
                .toList();
      }

      bool success = await AddressService.setDefaultAddress(
        addressId: addressId,
        existingAddresses: existingAddresses,
      );
      if (!mounted) return;

      Navigator.pop(context);

      if (success) {
        _showSuccessSnackBar(AppLocalizations.of(context)!.personalInfoPageSetDefaultSuccess);
        await _loadUserProfile();
      } else {
        _showErrorSnackBar(AppLocalizations.of(context)!.personalInfoPageSetDefaultFailed);
      }
    } catch (e) {
      if (!mounted) return;
      Navigator.pop(context);
      _showErrorSnackBar(AppLocalizations.of(context)!.personalInfoPageSetDefaultError(e.toString()));
    }
  }

  void _editAddress(address) {
    Navigator.pop(context);

    List<Map<String, dynamic>> existingAddresses = [];
    if (_userProfile?.addresses != null) {
      existingAddresses =
          _userProfile!.addresses!
              .map((addr) => AddressService.addressToMap(addr))
              .toList();
    }

    Map<String, dynamic> addressToEdit = AddressService.addressToMap(address);

    Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (context) => AddAddressPage(
              existingAddresses: existingAddresses,
              addressToEdit: addressToEdit,
              isEditing: true,
              onAddressAdded: () {
                _loadUserProfile();
              },
            ),
      ),
    );
  }

  void _editAddressFromCard(address) {
    List<Map<String, dynamic>> existingAddresses = [];
    if (_userProfile?.addresses != null) {
      existingAddresses =
          _userProfile!.addresses!
              .map((addr) => AddressService.addressToMap(addr))
              .toList();
    }

    Map<String, dynamic> addressToEdit = AddressService.addressToMap(address);

    Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (context) => AddAddressPage(
              existingAddresses: existingAddresses,
              addressToEdit: addressToEdit,
              isEditing: true,
              onAddressAdded: () {
                _loadUserProfile();
              },
            ),
      ),
    );
  }

  void _editDefaultAddress() {
    if (_userProfile?.addresses != null) {
      for (var address in _userProfile!.addresses!) {
        if (address.isDefault) {
          _editAddressFromCard(address);
          break;
        }
      }
    }
  }

  void _deleteAddress(String addressId) async {
    Navigator.pop(context);

    bool? confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => AlertDialog(
            insetPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 24,
            ),
            title: Text(
              AppLocalizations.of(context)!.personalInfoPageDeleteConfirmTitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            content: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Text(AppLocalizations.of(context)!.personalInfoPageDeleteConfirmMessage),
            ),
            actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
            actions: [
              OverflowBar(
                spacing: 8,
                overflowSpacing: 8,
                children: [
                  TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: Text(AppLocalizations.of(context)!.personalInfoPageCancel),
                  ),
                  TextButton(
                    onPressed: () => Navigator.pop(context, true),
                    style: TextButton.styleFrom(foregroundColor: Colors.red),
                    child: Text(
                      AppLocalizations.of(context)!.personalInfoPageDelete,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ],
          ),
    );

    if (confirmed == true) {
      try {
        _showLoadingDialog();

        List<Map<String, dynamic>> existingAddresses = [];
        if (_userProfile?.addresses != null) {
          existingAddresses =
              _userProfile!.addresses!
                  .map((addr) => AddressService.addressToMap(addr))
                  .toList();
        }

        bool success = await AddressService.deleteAddress(
          addressId: addressId,
          existingAddresses: existingAddresses,
        );
        if (!mounted) return;

        Navigator.pop(context);

        if (success) {
          _showSuccessSnackBar(AppLocalizations.of(context)!.personalInfoPageDeleteSuccess);
          await _loadUserProfile();
        } else {
          _showErrorSnackBar(AppLocalizations.of(context)!.personalInfoPageDeleteFailed);
        }
      } catch (e) {
        if (!mounted) return;
        Navigator.pop(context);
        _showErrorSnackBar(AppLocalizations.of(context)!.personalInfoPageDeleteError(e.toString()));
      }
    }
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
              AppLocalizations.of(context)!.personalInfoPageTitle,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w600,
                color: Colors.white,
              ),
            ),
          ),
          Container(
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(12),
            ),
            child: IconButton(
              onPressed:
                  _isLoading
                      ? null
                      : () {
                        setState(() {
                          _isEditing = !_isEditing;
                          if (!_isEditing) {
                            _populateFields();
                            _selectedImage = null;
                          }
                        });
                      },
              icon: Icon(
                _isEditing ? Icons.close : Icons.edit,
                color: Colors.white,
              ),
            ),
          ),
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
              AppLocalizations.of(context)!.personalInfoPageLoadError,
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
                _loadUserProfile();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF4D785E),
              ),
              child: Text(AppLocalizations.of(context)!.personalInfoPageRetry),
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
          child: Form(
            key: _formKey,
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Column(
                children: [
                  ProfileHeader(
                    userProfile: _userProfile,
                    isEditing: _isEditing,
                    selectedImage: _selectedImage,
                    onPickImage: _pickImage,
                  ),
                  const SizedBox(height: 32),
                  if (_isEditing) ...[
                    EditableFields(
                      userProfile: _userProfile,
                      nameController: _nameController,
                      phoneController: _phoneController,
                      bioController: _bioController,
                      selectedGender: _selectedGender,
                      selectedDate: _selectedDate,
                      onGenderChanged:
                          (value) => setState(() => _selectedGender = value),
                      onSelectDate: _selectDate,
                      onShowAddressDialog: _showAddressDialog,
                      onEditDefaultAddress: _editDefaultAddress,
                    ),
                    const SizedBox(height: 32),
                    _buildSaveButton(),
                  ] else
                    ReadOnlyFields(
                      userProfile: _userProfile,
                      onShowAddressDialog: _showAddressDialog,
                      onEditAddressFromCard: _editAddressFromCard,
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSaveButton() {
    return SizedBox(
      width: double.infinity,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 56),
        child: ElevatedButton(
          onPressed: _isSaving ? null : _saveProfile,
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF4D785E),
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            elevation: 8,
            shadowColor: const Color(0xFF4D785E).withValues(alpha: 0.3),
          ),
          child:
              _isSaving
                  ? const SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(
                      color: Colors.white,
                      strokeWidth: 2,
                    ),
                  )
                  : Text(
                    AppLocalizations.of(context)!.personalInfoPageSaveChanges,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                  ),
        ),
      ),
    );
  }
}

class _BirthDateInputFormatter extends TextInputFormatter {
  const _BirthDateInputFormatter();

  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    final digits = newValue.text.replaceAll(RegExp(r'\D'), '');
    final limitedDigits = digits.length > 8 ? digits.substring(0, 8) : digits;
    final buffer = StringBuffer();

    for (var i = 0; i < limitedDigits.length; i++) {
      if (i == 2 || i == 4) {
        buffer.write('/');
      }
      buffer.write(limitedDigits[i]);
    }

    final formatted = buffer.toString();
    return TextEditingValue(
      text: formatted,
      selection: TextSelection.collapsed(offset: formatted.length),
    );
  }
}

class _BirthDateInputDialog extends StatefulWidget {
  final DateTime? initialDate;

  const _BirthDateInputDialog({this.initialDate});

  @override
  State<_BirthDateInputDialog> createState() => _BirthDateInputDialogState();
}

class _BirthDateInputDialogState extends State<_BirthDateInputDialog> {
  late final TextEditingController _controller;
  String? _errorText;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(
      text:
          widget.initialDate != null
              ? DateFormat('dd/MM/yyyy').format(widget.initialDate!)
              : '',
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  DateTime? _parseInput() {
    final value = _controller.text.trim();
    if (value.isEmpty) {
      setState(() => _errorText =
          AppLocalizations.of(context)!.personalInfoPageBirthDateRequired);
      return null;
    }

    final parsed = _parseDate(value);
    if (parsed == null) {
      setState(() => _errorText =
          AppLocalizations.of(context)!.personalInfoPageBirthDateFormat);
      return null;
    }

    final now = DateTime.now();
    if (parsed.isBefore(DateTime(1900)) || parsed.isAfter(now)) {
      setState(() => _errorText =
          AppLocalizations.of(context)!.personalInfoPageBirthDateInvalid);
      return null;
    }

    setState(() => _errorText = null);
    return parsed;
  }

  DateTime? _parseDate(String value) {
    final trimmed = value.trim();
    final isoDate = DateTime.tryParse(trimmed);
    if (isoDate != null) return isoDate;

    try {
      return DateFormat('dd/MM/yyyy').parseStrict(trimmed);
    } catch (_) {
      return null;
    }
  }

  void _submit() {
    final parsed = _parseInput();
    if (parsed != null && mounted) {
      Navigator.of(context).pop(parsed);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(AppLocalizations.of(context)!.personalInfoPageSelectDate),
      content: TextField(
        controller: _controller,
        autofocus: true,
        keyboardType: TextInputType.number,
        inputFormatters: [
          FilteringTextInputFormatter.digitsOnly,
          _BirthDateInputFormatter(),
        ],
        decoration: InputDecoration(
          labelText: AppLocalizations.of(context)!.personalInfoPageBirthDate,
          hintText: 'dd/mm/yyyy',
          errorText: _errorText,
          prefixIcon: const Icon(
            Icons.calendar_today_outlined,
            color: Color(0xFF4D785E),
          ),
          border: const OutlineInputBorder(),
        ),
        onChanged: (_) {
          if (_errorText != null) {
            setState(() => _errorText = null);
          }
        },
        onSubmitted: (_) => _submit(),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(AppLocalizations.of(context)!.personalInfoPageCancel),
        ),
        TextButton(onPressed: _submit, child: Text(AppLocalizations.of(context)!.personalInfoPageOk)),
      ],
    );
  }
}
