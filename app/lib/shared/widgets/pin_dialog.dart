import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PinDialog extends StatefulWidget {
  final String title;
  final String? message;
  final int pinLength;
  final Function(String) onPinEntered;
  final VoidCallback? onCancel;
  final String confirmButtonText;
  final String cancelButtonText;

  const PinDialog({
    super.key,
    required this.title,
    this.message,
    this.pinLength = 4,
    required this.onPinEntered,
    this.onCancel,
    this.confirmButtonText = 'Xác nhận',
    this.cancelButtonText = 'Hủy',
  });

  @override
  State<PinDialog> createState() => _PinDialogState();
}

class _PinDialogState extends State<PinDialog> {
  final TextEditingController _pinController = TextEditingController();
  final FocusNode _focusNode = FocusNode();
  bool _isPinVisible = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _focusNode.requestFocus();
    });

    _pinController.addListener(() {
      setState(() {});
      if (_pinController.text.length == widget.pinLength) {
        Future.delayed(const Duration(milliseconds: 300), () {
          if (mounted) {
            _onConfirmPressed();
          }
        });
      }
    });
  }

  @override
  void dispose() {
    _pinController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _onConfirmPressed() {
    if (_pinController.text.length == widget.pinLength) {
      Navigator.of(context).pop(_pinController.text);
    }
  }

  void _onCancelPressed() {
    Navigator.of(context).pop(null);
  }

  Widget _buildPinDots() {
    final currentLength = _pinController.text.length;
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List.generate(widget.pinLength, (index) {
        final isFilled = index < currentLength;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          margin: const EdgeInsets.symmetric(horizontal: 10),
          width: 20,
          height: 20,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: isFilled ? const Color(0xFF4CAF50) : Colors.transparent,
            border: Border.all(
              color: isFilled ? const Color(0xFF4CAF50) : Colors.grey.shade400,
              width: 2,
            ),
          ),
          child:
              isFilled && _isPinVisible && _pinController.text.length > index
                  ? Center(
                    child: Text(
                      _pinController.text[index],
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  )
                  : null,
        );
      }),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.symmetric(horizontal: 40),
      child: Container(
        constraints: const BoxConstraints(maxWidth: 400),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(24),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.15),
              blurRadius: 30,
              offset: const Offset(0, 10),
            ),
          ],
        ),
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.9,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    vertical: 32,
                    horizontal: 24,
                  ),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [Color(0xFF4CAF50), Color(0xFF45A049)],
                    ),
                    borderRadius: const BorderRadius.only(
                      topLeft: Radius.circular(24),
                      topRight: Radius.circular(24),
                    ),
                  ),
                  child: Column(
                    children: [
                      Icon(Icons.lock_outline, color: Colors.white, size: 48),
                      const SizedBox(height: 16),
                      Text(
                        widget.title,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                        ),
                        textAlign: TextAlign.center,
                      ),
                      if (widget.message != null) ...[
                        const SizedBox(height: 8),
                        Text(
                          widget.message!,
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.95),
                            fontSize: 15,
                            height: 1.4,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ],
                  ),
                ),

                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 40, 24, 32),
                  child: Column(
                    children: [
                      _buildPinDots(),
                      const SizedBox(height: 24),

                      SizedBox(
                        width: 0,
                        height: 0,
                        child: TextField(
                          controller: _pinController,
                          focusNode: _focusNode,
                          keyboardType: TextInputType.number,
                          maxLength: widget.pinLength,
                          obscureText: !_isPinVisible,
                          autofocus: true,
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                          ],
                          decoration: const InputDecoration(
                            border: InputBorder.none,
                            counterText: '',
                          ),
                        ),
                      ),

                      TextButton.icon(
                        onPressed:
                            () =>
                                setState(() => _isPinVisible = !_isPinVisible),
                        icon: Icon(
                          _isPinVisible
                              ? Icons.visibility_off
                              : Icons.visibility,
                          size: 20,
                          color: Colors.grey.shade600,
                        ),
                        label: Text(
                          _isPinVisible
                              ? AppLocalizations.of(context)!.pinDialogHidePin
                              : AppLocalizations.of(context)!.pinDialogShowPin,
                          style: TextStyle(
                            color: Colors.grey.shade600,
                            fontSize: 14,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  child: LinearProgressIndicator(
                    value: _pinController.text.length / widget.pinLength,
                    backgroundColor: Colors.grey.shade200,
                    valueColor: const AlwaysStoppedAnimation<Color>(
                      Color(0xFF4CAF50),
                    ),
                    minHeight: 4,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),

                Padding(
                  padding: const EdgeInsets.all(24),
                  child: Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: _onCancelPressed,
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            side: BorderSide(
                              color: Colors.grey.shade300,
                              width: 1.5,
                            ),
                          ),
                          child: Text(
                            widget.cancelButtonText,
                            style: TextStyle(
                              color: Colors.grey.shade700,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ElevatedButton(
                          onPressed:
                              _pinController.text.length == widget.pinLength
                                  ? _onConfirmPressed
                                  : null,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF4CAF50),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                            elevation: 0,
                            disabledBackgroundColor: Colors.grey.shade300,
                          ),
                          child: Text(
                            widget.confirmButtonText,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

Future<String?> showPinDialog({
  required BuildContext context,
  required String title,
  String? message,
  int pinLength = 4,
  String confirmButtonText = 'Xác nhận',
  String cancelButtonText = 'Hủy',
}) async {
  return showDialog<String>(
    context: context,
    barrierDismissible: false,
    builder:
        (context) => PinDialog(
          title: title,
          message: message,
          pinLength: pinLength,
          onPinEntered: (pin) {
          },
          onCancel: () {
          },
          confirmButtonText: confirmButtonText,
          cancelButtonText: cancelButtonText,
        ),
  );
}
