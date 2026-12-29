import 'package:flutter/material.dart';
import 'package:iwefarm/features/profile/models/vietnam_location.dart';
import 'package:iwefarm/features/profile/services/vietnam_location_service.dart';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart' as core;
import 'dart:convert';
import 'package:iwefarm/core/utils/phone_utils.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class AddAddressPage extends StatefulWidget {
  final Function()? onAddressAdded;
  final List<Map<String, dynamic>>?
  existingAddresses;
  final Map<String, dynamic>? addressToEdit;
  final bool isEditing;

  const AddAddressPage({
    super.key,
    this.onAddressAdded,
    this.existingAddresses,
    this.addressToEdit,
    this.isEditing = false,
  });

  @override
  State<AddAddressPage> createState() => _AddAddressPageState();
}

class _AddAddressPageState extends State<AddAddressPage> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _detailAddressController = TextEditingController();

  bool _isLoading = false;
  bool _isSaving = false;
  bool _isDefault = false;

  List<Province> _provinces = [];
  List<Ward> _wards = [];

  Province? _selectedProvince;
  Ward? _selectedWard;

  @override
  void initState() {
    super.initState();
    print('AddAddressPage initState - isEditing: ${widget.isEditing}');
    if (widget.isEditing && widget.addressToEdit != null) {
      print('Address to edit: ${widget.addressToEdit}');
      _populateEditingFields();
    }
    _loadProvinces();
  }

  void _populateEditingFields() {
    final address = widget.addressToEdit!;
    print('=== Populating editing fields ===');
    print('Address data: $address');
    print('Keys: ${address.keys.toList()}');

    _nameController.text = address['name']?.toString() ?? '';
    _phoneController.text = address['phone']?.toString() ?? '';
    _detailAddressController.text = address['detail_address']?.toString() ?? '';
    _isDefault =
        address['is_default'] == true || address['is_default'] == 'true';

    print('Name: ${_nameController.text}');
    print('Phone: ${_phoneController.text}');
    print('Detail address: ${_detailAddressController.text}');
    print('Is default: $_isDefault');

  }

  void _setInitialProvinceAndWard(Map<String, dynamic> address) {
    final provinceCode = address['province_code']?.toString();
    final wardCode = address['ward_code']?.toString();

    print('=== Setting initial province and ward ===');
    print('Province code: $provinceCode');
    print('Ward code: $wardCode');
    print('Provinces loaded: ${_provinces.length}');

    if (provinceCode == null || _provinces.isEmpty) {
      print(
        'Cannot set initial location: provinceCode=$provinceCode, provinces count=${_provinces.length}',
      );
      return;
    }

    try {
      print('Searching for province with code: "$provinceCode"');
      final matchingProvinces =
          _provinces.where((p) => p.code == provinceCode).toList();
      print('Matching provinces: ${matchingProvinces.length}');

      final province = _provinces.firstWhere((p) => p.code == provinceCode);

      print('✓ Found province: ${province.name} (${province.code})');

      final wards = VietnamLocationService.getWardsByProvince(province.code);
      print('✓ Wards loaded for province: ${wards.length}');

      Ward? selectedWard;
      if (wardCode != null && wards.isNotEmpty) {
        print('Searching for ward with code: "$wardCode"');
        final matchingWards = wards.where((w) => w.code == wardCode).toList();
        print('Matching wards: ${matchingWards.length}');

        try {
          selectedWard = wards.firstWhere((w) => w.code == wardCode);
          print(
            '✓ Found ward by direct search: ${selectedWard.name} (${selectedWard.code})',
          );
        } catch (e) {
          print('⚠ Ward not found by direct search, trying service method...');
          selectedWard = VietnamLocationService.getWardByCode(
            wardCode,
            provinceCode,
          );
          if (selectedWard != null) {
            print(
              '✓ Found ward by service: ${selectedWard.name} (${selectedWard.code})',
            );
          } else {
            print('✗ Ward not found with code: $wardCode');
            print(
              'Available ward codes: ${wards.take(10).map((w) => '"${w.code}"').toList()}... (showing first 10)',
            );
            print('Ward code type: ${wardCode.runtimeType}');
            print(
              'First ward code type: ${wards.isNotEmpty ? wards.first.code.runtimeType : 'none'}',
            );
          }
        }
      }

      setState(() {
        _selectedProvince = province;
        _wards = wards;
        _selectedWard = selectedWard;
      });

      print('=== State updated successfully ===');
      print('Selected province: ${_selectedProvince?.name}');
      print('Selected ward: ${_selectedWard?.name}');
    } catch (e) {
      print('✗ Province not found with code: $provinceCode');
      print(
        'Available province codes: ${_provinces.take(10).map((p) => '"${p.code}"').toList()}... (showing first 10)',
      );
      print('Province code type: ${provinceCode.runtimeType}');
      print(
        'First province code type: ${_provinces.isNotEmpty ? _provinces.first.code.runtimeType : 'none'}',
      );
      print('Error: $e');
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _detailAddressController.dispose();
    super.dispose();
  }

  Future<void> _loadProvinces() async {
    setState(() {
      _isLoading = true;
    });

    try {
      print('Loading provinces...');
      final provinces = await VietnamLocationService.getProvinces();
      print('✓ Provinces loaded: ${provinces.length}');

      setState(() {
        _provinces = provinces;
        _isLoading = false;
      });

      if (widget.isEditing && widget.addressToEdit != null) {
        print('Attempting to set initial province and ward...');
        await Future.delayed(
          const Duration(milliseconds: 100),
        );
        _setInitialProvinceAndWard(widget.addressToEdit!);
      }
    } catch (e) {
      print('✗ Error loading provinces: $e');
      setState(() {
        _isLoading = false;
      });
      _showErrorSnackBar(AppLocalizations.of(context)!.addAddressPageLoadProvincesError(e.toString()));
    }
  }

  void _onProvinceChanged(Province? province) {
    setState(() {
      _selectedProvince = province;
      _selectedWard = null;
      _wards = [];

      if (province != null) {
        _wards = VietnamLocationService.getWardsByProvince(province.code);
      }
    });
  }

  void _onWardChanged(Ward? ward) {
    setState(() {
      _selectedWard = ward;
    });
  }

  String _buildFullAddress() {
    List<String> addressParts = [];

    if (_detailAddressController.text.trim().isNotEmpty) {
      addressParts.add(_detailAddressController.text.trim());
    }

    if (_selectedWard != null) {
      addressParts.add(_selectedWard!.fullName);
    }

    if (_selectedProvince != null) {
      addressParts.add(_selectedProvince!.fullName);
    }

    return addressParts.join(', ');
  }

  bool _isValidVietnamPhoneNumber(String? value) {
    if (value == null) return false;
    var phone = value.trim();

    phone = phone.replaceAll(RegExp(r'[\s\-\(\)]'), '');

    if (phone.startsWith('+84')) {
      phone = '0' + phone.substring(3);
    } else if (phone.startsWith('84') && !phone.startsWith('840')) {
      phone = '0' + phone.substring(2);
    }

    return PhoneUtils.isValidVietnamPhoneNumber(phone);
  }

  Future<void> _saveAddress() async {
    if (!_formKey.currentState!.validate()) return;

    if (_selectedProvince == null || _selectedWard == null) {
      _showErrorSnackBar(AppLocalizations.of(context)!.addAddressPageSelectLocationError);
      return;
    }

    setState(() {
      _isSaving = true;
    });

    try {
      final fullAddress = _buildFullAddress();

      final addressObject = {
        'name': _nameController.text.trim(),
        'phone': _phoneController.text.trim(),
        'address': fullAddress,
        'province_code': _selectedProvince!.code,
        'province_name': _selectedProvince!.name,
        'ward_code': _selectedWard!.code,
        'ward_name': _selectedWard!.name,
        'detail_address': _detailAddressController.text.trim(),
        'is_default': _isDefault,
      };

      if (widget.isEditing &&
          widget.addressToEdit != null &&
          widget.addressToEdit!['id'] != null) {
        addressObject['id'] = widget.addressToEdit!['id'];
        print('Setting address ID for edit: ${addressObject['id']}');
      }

      List<Map<String, dynamic>> updatedAddresses = [];

      if (widget.existingAddresses != null) {
        updatedAddresses = List<Map<String, dynamic>>.from(
          widget.existingAddresses!,
        );
      }

      if (widget.isEditing) {
        final addressId = widget.addressToEdit!['id'];
        print('Editing address with ID: $addressId');
        print(
          'Existing addresses: ${updatedAddresses.map((a) => a['id']).toList()}',
        );

        final index = updatedAddresses.indexWhere(
          (addr) => addr['id'] == addressId,
        );
        if (index >= 0) {
          print('Found address at index: $index');
          updatedAddresses[index] = addressObject;
        } else {
          print('Address not found in list, adding as new');
          updatedAddresses.add(addressObject);
        }
      } else {
        print('Adding new address to list');
        updatedAddresses.add(addressObject);
      }

      print('Final addresses to send: ${updatedAddresses.length} addresses');

      if (_isDefault) {
        for (int i = 0; i < updatedAddresses.length; i++) {
          var addr = updatedAddresses[i];

          bool isSameAddress = false;
          if (addressObject.containsKey('id') &&
              addressObject['id'] != null &&
              addr.containsKey('id') &&
              addr['id'] != null) {
            isSameAddress = addr['id'] == addressObject['id'];
          } else if (widget.isEditing) {
            final targetIndex = updatedAddresses.indexWhere(
              (a) => a == addressObject,
            );
            isSameAddress = i == targetIndex;
          }

          if (!isSameAddress) {
            updatedAddresses[i] = Map<String, dynamic>.from(addr);
            updatedAddresses[i]['is_default'] = false;
          }
        }
      }

      final response = await http.put(
        Uri.parse('${core.ApiEndpoints.baseUrl}/user/profile'),
        headers: await core.ApiEndpoints.authHeaders(),
        body: json.encode({'addresses': updatedAddresses}),
      );

      print('Response status: ${response.statusCode}');
      print('Response body: ${response.body}');

      if (!mounted) return;

      if (response.statusCode == 200 || response.statusCode == 201) {
        final successMessage =
            widget.isEditing
                ? AppLocalizations.of(context)!.addAddressPageUpdateSuccess
                : AppLocalizations.of(context)!.addAddressPageAddSuccess;
        _showSuccessSnackBar(successMessage);

        if (widget.onAddressAdded != null) {
          widget.onAddressAdded!();
        }
        Navigator.pop(context, true);
      } else {
        final errorMessage = core.ApiResponseUtils.message(
          response,
          fallback: AppLocalizations.of(context)!.addAddressPageAddErrorWithCode(response.statusCode.toString()),
        );

        throw Exception(errorMessage);
      }
    } catch (e) {
      print('Error adding address: $e');
      if (e.toString().contains('FormatException')) {
        _showErrorSnackBar(
          AppLocalizations.of(context)!.addAddressPageServerFormatError,
        );
      } else {
        _showErrorSnackBar(AppLocalizations.of(context)!.addAddressPageAddError(e.toString()));
      }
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
              color: Colors.white.withOpacity(0.2),
              borderRadius: BorderRadius.circular(12),
            ),
            child: IconButton(
              onPressed: () => Navigator.pop(context),
              icon: const Icon(Icons.arrow_back_ios, color: Colors.white),
            ),
          ),
          Expanded(
            child: Text(
              widget.isEditing ? AppLocalizations.of(context)!.addAddressPageEditTitle : AppLocalizations.of(context)!.addAddressPageAddTitle,
              textAlign: TextAlign.center,
              style: const TextStyle(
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

    return Container(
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 16),
              _buildTextField(
                label: AppLocalizations.of(context)!.addAddressPageNameLabel,
                controller: _nameController,
                icon: Icons.person_outline,
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return AppLocalizations.of(context)!.addAddressPageNameRequired;
                  }
                  return null;
                },
              ),
              const SizedBox(height: 20),
              _buildTextField(
                label: AppLocalizations.of(context)!.addAddressPagePhoneLabel,
                controller: _phoneController,
                icon: Icons.phone_outlined,
                keyboardType: TextInputType.phone,
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return AppLocalizations.of(context)!.addAddressPagePhoneRequired;
                  }
                  if (!_isValidVietnamPhoneNumber(value)) {
                    return AppLocalizations.of(context)!.addAddressPagePhoneInvalid;
                  }
                  return null;
                },
              ),
              const SizedBox(height: 20),
              _buildLocationDropdowns(),
              const SizedBox(height: 20),
              _buildTextField(
                label: AppLocalizations.of(context)!.addAddressPageDetailAddressLabel,
                controller: _detailAddressController,
                icon: Icons.location_on_outlined,
                maxLines: 2,
                hintText: AppLocalizations.of(context)!.addAddressPageDetailAddressHint,
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return AppLocalizations.of(context)!.addAddressPageDetailAddressRequired;
                  }
                  return null;
                },
              ),
              const SizedBox(height: 20),
              _buildDefaultAddressSwitch(),
              const SizedBox(height: 32),
              _buildPreviewAddress(),
              const SizedBox(height: 32),
              _buildSaveButton(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTextField({
    required String label,
    required TextEditingController controller,
    required IconData icon,
    TextInputType? keyboardType,
    int? maxLines,
    String? hintText,
    String? Function(String?)? validator,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF4D785E),
          ),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: controller,
          keyboardType: keyboardType,
          maxLines: maxLines ?? 1,
          validator: validator,
          decoration: InputDecoration(
            hintText: hintText,
            prefixIcon: Icon(icon, color: const Color(0xFF4D785E)),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.grey.shade300),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: Color(0xFF4D785E), width: 2),
            ),
            filled: true,
            fillColor: Colors.grey.shade50,
          ),
        ),
      ],
    );
  }

  Widget _buildLocationDropdowns() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.addAddressPageAreaLabel,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF4D785E),
          ),
        ),
        const SizedBox(height: 8),
        _buildSearchPicker<Province>(
          hint: AppLocalizations.of(context)!.addAddressPageSelectProvinceHint,
          value: _selectedProvince,
          items: _provinces,
          onChanged: _onProvinceChanged,
          displayText: (province) => province.name,
        ),
        const SizedBox(height: 12),
        _buildSearchPicker<Ward>(
          hint: AppLocalizations.of(context)!.addAddressPageSelectWardHint,
          value: _selectedWard,
          items: _wards,
          onChanged: _selectedProvince != null ? _onWardChanged : null,
          displayText:
              (ward) =>
                  ward.fullName,
          enabled: _selectedProvince != null,
        ),
      ],
    );
  }

  Widget _buildSearchPicker<T>({
    required String hint,
    required T? value,
    required List<T> items,
    required void Function(T?)? onChanged,
    required String Function(T) displayText,
    bool enabled = true,
  }) {
    final selectedText = value == null ? null : displayText(value);

    return InkWell(
      onTap:
          enabled
              ? () async {
                final selected = await _showSearchPicker<T>(
                  title: hint,
                  items: items,
                  displayText: displayText,
                );
                if (selected != null) {
                  onChanged?.call(selected);
                }
              }
              : null,
      borderRadius: BorderRadius.circular(12),
      child: InputDecorator(
        decoration: InputDecoration(
          hintText: hint,
          prefixIcon: const Icon(Icons.location_on, color: Color(0xFF4D785E)),
          suffixIcon: Icon(
            enabled ? Icons.search : Icons.lock_outline,
            color: const Color(0xFF4D785E),
          ),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: BorderSide(color: Colors.grey.shade300),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFF4D785E), width: 2),
          ),
          filled: true,
          fillColor: enabled ? Colors.grey.shade50 : Colors.grey.shade100,
        ),
        child: Text(
          selectedText ?? hint,
          style: TextStyle(
            fontSize: 14,
            color: selectedText == null ? Colors.grey.shade600 : Colors.black87,
          ),
        ),
      ),
    );
  }

  Future<T?> _showSearchPicker<T>({
    required String title,
    required List<T> items,
    required String Function(T) displayText,
  }) async {
    final searchController = TextEditingController();
    var filteredItems = List<T>.from(items);

    final selected = await showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return SafeArea(
              child: Padding(
                padding: EdgeInsets.only(
                  left: 16,
                  right: 16,
                  top: 16,
                  bottom: MediaQuery.of(context).viewInsets.bottom + 16,
                ),
                child: SizedBox(
                  height: MediaQuery.of(context).size.height * 0.7,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF4D785E),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: searchController,
                        autofocus: true,
                        decoration: InputDecoration(
                          hintText: AppLocalizations.of(context)!.addAddressPageSearchHint,
                          prefixIcon: const Icon(
                            Icons.search,
                            color: Color(0xFF4D785E),
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        onChanged: (query) {
                          final normalizedQuery = query.trim().toLowerCase();
                          setModalState(() {
                            filteredItems =
                                normalizedQuery.isEmpty
                                    ? List<T>.from(items)
                                    : items.where((item) {
                                      return displayText(
                                        item,
                                      ).toLowerCase().contains(normalizedQuery);
                                    }).toList();
                          });
                        },
                      ),
                      const SizedBox(height: 12),
                      Expanded(
                        child:
                            filteredItems.isEmpty
                                ? Center(
                                  child: Text(AppLocalizations.of(context)!.addAddressPageNoResults),
                                )
                                : ListView.separated(
                                  itemCount: filteredItems.length,
                                  separatorBuilder:
                                      (_, __) => const Divider(height: 1),
                                  itemBuilder: (context, index) {
                                    final item = filteredItems[index];
                                    return ListTile(
                                      title: Text(displayText(item)),
                                      onTap:
                                          () => Navigator.of(context).pop(item),
                                    );
                                  },
                                ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );

    searchController.dispose();
    return selected;
  }

  Widget _buildDefaultAddressSwitch() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey.shade300),
      ),
      child: Row(
        children: [
          const Icon(Icons.home, color: Color(0xFF4D785E)),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              AppLocalizations.of(context)!.addAddressPageSetAsDefault,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w500,
                color: Colors.black87,
              ),
            ),
          ),
          Switch(
            value: _isDefault,
            onChanged: (value) {
              setState(() {
                _isDefault = value;
              });
            },
            activeColor: const Color(0xFF4D785E),
          ),
        ],
      ),
    );
  }

  Widget _buildPreviewAddress() {
    final fullAddress = _buildFullAddress();

    if (fullAddress.isEmpty) {
      return const SizedBox.shrink();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.addAddressPagePreviewTitle,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF4D785E),
          ),
        ),
        const SizedBox(height: 8),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.blue.shade50,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.blue.shade200),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.person, size: 16, color: Colors.blue),
                  const SizedBox(width: 8),
                  Text(
                    _nameController.text.isNotEmpty
                        ? _nameController.text
                        : AppLocalizations.of(context)!.addAddressPageReceiverNamePlaceholder,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  if (_phoneController.text.isNotEmpty) ...[
                    const Text(' | '),
                    Text(
                      _phoneController.text,
                      style: const TextStyle(fontSize: 14),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 8),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.location_on, size: 16, color: Colors.blue),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      fullAddress,
                      style: const TextStyle(fontSize: 14),
                    ),
                  ),
                ],
              ),
              if (_isDefault) ...[
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFF4D785E),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    AppLocalizations.of(context)!.addAddressPageDefaultBadge,
                    style: TextStyle(
                      fontSize: 12,
                      color: Colors.white,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSaveButton() {
    return SizedBox(
      width: double.infinity,
      height: 56,
      child: ElevatedButton(
        onPressed: _isSaving ? null : _saveAddress,
        style: ElevatedButton.styleFrom(
          backgroundColor: const Color(0xFF4D785E),
          foregroundColor: Colors.white,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          elevation: 8,
          shadowColor: const Color(0xFF4D785E).withOpacity(0.3),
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
                  widget.isEditing ? AppLocalizations.of(context)!.addAddressPageUpdateButton : AppLocalizations.of(context)!.addAddressPageSaveButton,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                  ),
                ),
      ),
    );
  }
}
