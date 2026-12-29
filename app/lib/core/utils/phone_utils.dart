class PhoneUtils {
  static String formatInternationalPhoneNumber(String value) {
    final compact = value.trim().replaceAll(RegExp(r'[\s\-\(\)\.]'), '');
    if (compact.startsWith('+')) {
      return '+${compact.substring(1).replaceAll(RegExp(r'\D'), '')}';
    }

    final digits = compact.replaceAll(RegExp(r'\D'), '');
    if (digits.startsWith('0')) {
      return '+84${digits.substring(1)}';
    }
    if (digits.startsWith('84')) {
      return '+$digits';
    }
    return '+$digits';
  }

  static bool isValidInternationalPhoneNumber(String? value) {
    if (value == null || value.trim().isEmpty) return false;
    final formatted = formatInternationalPhoneNumber(value);
    return RegExp(r'^\+[1-9]\d{7,14}$').hasMatch(formatted);
  }

  static bool isValidVietnamPhoneNumber(String? value) {
    if (value == null) return false;
    var phone = value.trim();

    phone = phone.replaceAll(RegExp(r'[\s\-\(\)]'), '');

    if (phone.startsWith('+84')) {
      phone = '0${phone.substring(3)}';
    } else if (phone.startsWith('84') && !phone.startsWith('840')) {
      phone = '0${phone.substring(2)}';
    }

    final regex = RegExp(r'^(?:0)(?:3|5|7|8|9)\d{8}$');
    return regex.hasMatch(phone);
  }
}
