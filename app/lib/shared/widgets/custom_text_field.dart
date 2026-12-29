import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class CustomTextField extends StatelessWidget {
  final BuildContext context;
  final String labelText;
  final IconData icon;
  final TextInputType? keyboardType;
  final bool obscureText;
  final bool showDivider;
  final String? hintText;
  final TextEditingController? controller;
  final Widget? prefixIcon;
  final Widget? suffixIcon;
  final String? Function(String?)? validator;
  final void Function(String)? onChanged;
  final void Function(String?)? onSaved;
  final int? maxLines;
  final int? maxLength;
  final bool enabled;
  final List<TextInputFormatter>? inputFormatters;
  final FocusNode? focusNode;
  final TextInputAction? textInputAction;
  final String? initialValue;
  final void Function(String)? onFieldSubmitted;

  final bool requiredField;

  const CustomTextField(
    this.context, {
    super.key,
    required this.labelText,
    required this.icon,
    this.hintText,
    this.controller,
    this.keyboardType,
    this.obscureText = false,
    this.showDivider = true,
    this.prefixIcon,
    this.suffixIcon,
    this.validator,
    this.onChanged,
    this.onSaved,
    this.maxLines = 1,
    this.maxLength,
    this.enabled = true,
    this.inputFormatters,
    this.focusNode,
    this.textInputAction,
    this.onFieldSubmitted,
    this.initialValue,
    this.requiredField = false,
  });

  @override
  Widget build(BuildContext context) {
    return _buildField(
      context,
      icon: icon,
      label: labelText,
      obscureText: obscureText,
      keyboardType: keyboardType,
      showDivider: showDivider,
    );
  }

  Widget _buildField(
    BuildContext context, {
    required IconData icon,
    required String label,
    TextInputType? keyboardType,
    bool obscureText = false,
    bool showDivider = true,
  }) {
    const double leftIndent = 12 + 40;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          child: TextFormField(
            controller: controller,
            keyboardType: keyboardType,
            obscureText: obscureText,
            style: const TextStyle(fontSize: 16, color: Colors.black87),
            decoration: InputDecoration(
              isDense: true,
              contentPadding: const EdgeInsets.symmetric(vertical: 8),
              prefixIcon: Icon(
                icon,
                color: Colors.grey.withOpacity(0.6),
                size: 22,
              ),
              labelText: label + (requiredField ? " *" : ""),
              labelStyle: TextStyle(
                color: Colors.grey.withOpacity(0.7),
                fontSize: 16,
              ),
              floatingLabelStyle: TextStyle(
                color: Colors.grey.withOpacity(0.8),
                fontSize: 14,
              ),
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              errorBorder: InputBorder.none,
              focusedErrorBorder: InputBorder.none,
              suffixIcon: suffixIcon,
            ),
            validator: (value) {
              if (requiredField && (value == null || value.trim().isEmpty)) {
                return AppLocalizations.of(context)!.customTextFieldFieldRequired(label);
              }
              if (validator != null) return validator!(value);
              return null;
            },
          ),
        ),
        if (showDivider)
          Divider(
            height: 1,
            thickness: 0.5,
            color: Colors.grey.withAlpha((0.2 * 255).toInt()),
            indent: leftIndent,
          ),
      ],
    );
  }
}
