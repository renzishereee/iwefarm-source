import 'package:flutter/material.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';

class ReferralHelper {
  static Future<void> open(BuildContext context) async {
    final profile = await ProfileService.fetchMyProfile();
    if (!context.mounted) return;
    if (profile == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Không tải được thông tin tài khoản'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }
    if (!profile.canSetReferral) {
      await showDialog(
        context: context,
        builder: (_) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text('Người giới thiệu'),
          content: Text(
            'Tài khoản đã có người giới thiệu:\n\n'
            '${profile.referrerName ?? '—'}'
            '${profile.referrerCode != null ? '\nMã: ${profile.referrerCode}' : ''}'
            '\n\nLiên hệ quản trị viên nếu cần thay đổi.',
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('Đóng')),
          ],
        ),
      );
      return;
    }
    await showDialog(context: context, builder: (_) => const _ReferralInputDialog());
  }
}

class _ReferralInputDialog extends StatefulWidget {
  const _ReferralInputDialog();

  @override
  State<_ReferralInputDialog> createState() => _ReferralInputDialogState();
}

class _ReferralInputDialogState extends State<_ReferralInputDialog> {
  final _controller = TextEditingController();
  bool _loading = false;
  String? _error;
  static const _green = Color(0xFF4D785E);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _controller.text.trim();
    if (code.isEmpty) {
      setState(() => _error = 'Vui lòng nhập mã giới thiệu');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    final result = await ProfileService.setReferralCode(code);
    if (!mounted) return;
    if (result['success'] == 'true') {
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(result['message'] ?? 'Đã cập nhật người giới thiệu'),
          backgroundColor: Colors.green,
        ),
      );
    } else {
      setState(() {
        _error = result['message'] ?? 'Cập nhật thất bại';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      title: const Text('Người giới thiệu'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Nếu bạn quên nhập mã giới thiệu khi đăng ký, hãy bổ sung tại đây. Chỉ nhập được 1 lần, sau đó liên hệ quản trị viên nếu cần thay đổi.',
            style: TextStyle(color: Colors.grey[700], fontSize: 13),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _controller,
            textCapitalization: TextCapitalization.characters,
            decoration: InputDecoration(
              labelText: 'Mã giới thiệu của người mời bạn',
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            ),
          ),
          if (_error != null) ...[
            const SizedBox(height: 8),
            Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 13)),
          ],
        ],
      ),
      actions: [
        TextButton(
          onPressed: _loading ? null : () => Navigator.pop(context),
          child: Text('Huỷ', style: TextStyle(color: Colors.grey[700])),
        ),
        ElevatedButton(
          onPressed: _loading ? null : _submit,
          style: ElevatedButton.styleFrom(backgroundColor: _green, foregroundColor: Colors.white),
          child: _loading
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : const Text('Lưu'),
        ),
      ],
    );
  }
}
