import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import '../../models/user_profile.dart';

class EditableFields extends StatefulWidget {
  final UserProfile? userProfile;
  final TextEditingController nameController;
  final TextEditingController phoneController;
  final TextEditingController bioController;
  final String? selectedGender;
  final DateTime? selectedDate;
  final Function(String?) onGenderChanged;
  final VoidCallback onSelectDate;
  final VoidCallback onShowAddressDialog;
  final VoidCallback onEditDefaultAddress;

  const EditableFields({
    super.key,
    required this.userProfile,
    required this.nameController,
    required this.phoneController,
    required this.bioController,
    required this.selectedGender,
    required this.selectedDate,
    required this.onGenderChanged,
    required this.onSelectDate,
    required this.onShowAddressDialog,
    required this.onEditDefaultAddress,
  });

  @override
  State<EditableFields> createState() => _EditableFieldsState();
}

class _EditableFieldsState extends State<EditableFields> {
  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildEditableField(
          label: AppLocalizations.of(context)!.editableFieldsFullName,
          controller: widget.nameController,
          icon: Icons.person_outline,
          validator: (value) {
            if (value == null || value.trim().isEmpty) {
              return AppLocalizations.of(context)!.editableFieldsNameRequired;
            }
            return null;
          },
        ),
        const SizedBox(height: 20),
        _buildEditableField(
          label: AppLocalizations.of(context)!.editableFieldsPhone,
          controller: widget.phoneController,
          icon: Icons.phone_outlined,
          keyboardType: TextInputType.phone,
        ),
        const SizedBox(height: 20),
        _buildGenderField(),
        const SizedBox(height: 20),
        _buildDateField(),
        const SizedBox(height: 20),
        _buildAddressField(),
        const SizedBox(height: 20),
        _buildEditableField(
          label: AppLocalizations.of(context)!.editableFieldsBio,
          controller: widget.bioController,
          icon: Icons.info_outline,
          maxLines: 3,
        ),
      ],
    );
  }

  Widget _buildEditableField({
    required String label,
    required TextEditingController controller,
    required IconData icon,
    TextInputType? keyboardType,
    int? maxLines,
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

  Widget _buildGenderField() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.editableFieldsGender,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF4D785E),
          ),
        ),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          value: widget.selectedGender,
          decoration: InputDecoration(
            prefixIcon: const Icon(Icons.person_outline, color: Color(0xFF4D785E)),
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
          items: [
            DropdownMenuItem(value: 'male', child: Text(AppLocalizations.of(context)!.editableFieldsGenderMale)),
            DropdownMenuItem(value: 'female', child: Text(AppLocalizations.of(context)!.editableFieldsGenderFemale)),
            DropdownMenuItem(value: 'other', child: Text(AppLocalizations.of(context)!.editableFieldsGenderOther)),
          ],
          onChanged: widget.onGenderChanged,
        ),
      ],
    );
  }

  Widget _buildDateField() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          AppLocalizations.of(context)!.editableFieldsBirthday,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF4D785E),
          ),
        ),
        const SizedBox(height: 8),
        GestureDetector(
          onTap: widget.onSelectDate,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
            decoration: BoxDecoration(
              border: Border.all(color: Colors.grey.shade300),
              borderRadius: BorderRadius.circular(12),
              color: Colors.grey.shade50,
            ),
            child: Row(
              children: [
                const Icon(Icons.calendar_today_outlined, color: Color(0xFF4D785E)),
                const SizedBox(width: 12),
                Text(
                  widget.selectedDate != null
                      ? DateFormat('dd/MM/yyyy').format(widget.selectedDate!)
                      : AppLocalizations.of(context)!.editableFieldsSelectBirthday,
                  style: TextStyle(
                    fontSize: 16,
                    color: widget.selectedDate != null ? Colors.black87 : Colors.grey.shade600,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildAddressField() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              AppLocalizations.of(context)!.editableFieldsAddress,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Color(0xFF4D785E),
              ),
            ),
            TextButton.icon(
              onPressed: widget.onShowAddressDialog,
              icon: const Icon(Icons.edit, size: 16, color: Color(0xFF4D785E)),
              label: Text(
                AppLocalizations.of(context)!.editableFieldsManage,
                style: const TextStyle(color: Color(0xFF4D785E), fontSize: 12),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        GestureDetector(
          onTap: () {
            if (widget.userProfile?.defaultAddress != null) {
              widget.onEditDefaultAddress();
            } else {
              widget.onShowAddressDialog();
            }
          },
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
            decoration: BoxDecoration(
              border: Border.all(color: Colors.grey.shade300),
              borderRadius: BorderRadius.circular(12),
              color: Colors.grey.shade50,
            ),
            child: Row(
              children: [
                const Icon(Icons.location_on_outlined, color: Color(0xFF4D785E)),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    widget.userProfile?.defaultAddress ?? AppLocalizations.of(context)!.editableFieldsNoAddress,
                    style: const TextStyle(
                      fontSize: 16,
                      color: Colors.black87,
                    ),
                  ),
                ),
                if (widget.userProfile?.defaultAddress != null)
                  Icon(
                    Icons.edit,
                    color: const Color(0xFF4D785E),
                    size: 20,
                  )
                else
                  Icon(
                    Icons.add,
                    color: Colors.grey.shade400,
                    size: 20,
                  ),
              ],
            ),
          ),
        ),
        if (widget.userProfile?.addresses!.isNotEmpty == true && widget.userProfile!.addresses!.length > 1) ...[
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.editableFieldsMoreAddresses(widget.userProfile!.addresses!.length - 1),
            style: TextStyle(
              fontSize: 12,
              color: Colors.grey.shade600,
              fontStyle: FontStyle.italic,
            ),
          ),
        ],
      ],
    );
  }
}