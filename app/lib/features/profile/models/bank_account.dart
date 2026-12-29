class BankAccount {
  final int id;
  final String accountName;
  final String accountNumber;
  final String bankName;
  final int userId;

  BankAccount({
    required this.id,
    required this.accountName,
    required this.accountNumber,
    required this.bankName,
    required this.userId,
  });

  factory BankAccount.fromJson(Map<String, dynamic> json) {
    return BankAccount(
      id: json['id'] ?? 0,
      accountName: json['account_name'] ?? '',
      accountNumber: json['account_number'] ?? '',
      bankName: json['bank_name'] ?? '',
      userId: json['user_id'] ?? json['UserId'] ?? 0,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'account_name': accountName,
      'account_number': accountNumber,
      'bank_name': bankName,
      'user_id': userId,
      'UserId': userId,
    };
  }

  Map<String, dynamic> toCreateJson() {
    return {
      'account_name': accountName,
      'account_number': accountNumber,
      'bank_name': bankName,
    };
  }

  String get maskedAccountNumber {
    if (accountNumber.length <= 4) return accountNumber;
    return '*' * (accountNumber.length - 4) + accountNumber.substring(accountNumber.length - 4);
  }

  String get displayName {
    return '$bankName - ${maskedAccountNumber}';
  }
}