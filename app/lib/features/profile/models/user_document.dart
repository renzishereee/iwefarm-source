import 'package:iwefarm/core/theme/language_cubit.dart';

class UserDocument {
  final int id;
  final String idNumber;
  final String fullName;
  final String dob;
  final String gender;
  final String address;
  final String issueDate;
  final String expiryDate;
  final String issuePlace;
  final String frontImage;
  final String behindImage;
  final String type;
  final int userId;
  final String isApproved;

  UserDocument({
    required this.id,
    required this.idNumber,
    required this.fullName,
    required this.dob,
    required this.gender,
    required this.address,
    required this.issueDate,
    required this.expiryDate,
    required this.issuePlace,
    required this.frontImage,
    required this.behindImage,
    required this.type,
    required this.userId,
    required this.isApproved,
  });

  factory UserDocument.fromJson(Map<String, dynamic> json) {
    return UserDocument(
      id: json['id'] ?? 0,
      idNumber: json['id_number'] ?? '',
      fullName: json['full_name'] ?? '',
      dob: json['dob'] ?? '',
      gender: json['gender'] ?? '',
      address: json['address'] ?? '',
      issueDate: json['issue_date'] ?? '',
      expiryDate: json['expiry_date'] ?? '',
      issuePlace: json['issue_place'] ?? '',
      frontImage: json['front_image'] ?? '',
      behindImage: json['behind_image'] ?? '',
      type: json['type'] ?? '',
      userId: json['user_id'] ?? json['UserId'] ?? 0,
      isApproved: json['is_approved'] ?? 'pending',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'id_number': idNumber,
      'full_name': fullName,
      'dob': dob,
      'gender': gender,
      'address': address,
      'issue_date': issueDate,
      'expiry_date': expiryDate,
      'issue_place': issuePlace,
      'front_image': frontImage,
      'behind_image': behindImage,
      'type': type,
      'user_id': userId,
      'UserId': userId,
      'is_approved': isApproved,
    };
  }

  String get typeName {
    final en = LanguageCubit.currentLanguageCode == 'en';
    switch (type.toLowerCase()) {
      case 'cccd':
        return en ? 'Citizen ID card' : 'Căn cước công dân';
      case 'driver-license':
        return en ? "Driver's license" : 'Bằng lái xe';
      case 'passport':
        return en ? 'Passport' : 'Hộ chiếu';
      default:
        return type;
    }
  }

  String get displayIdNumber {
    if (idNumber.length <= 4) return idNumber;
    return '*' * (idNumber.length - 4) +
        idNumber.substring(idNumber.length - 4);
  }

  String get approvalStatusText {
    final en = LanguageCubit.currentLanguageCode == 'en';
    switch (isApproved.toLowerCase()) {
      case 'approved':
        return en ? 'Approved' : 'Đã duyệt';
      case 'rejected':
        return en ? 'Rejected' : 'Từ chối';
      case 'pending':
      default:
        return en ? 'Pending' : 'Chờ duyệt';
    }
  }

  bool get isApprovedStatus => isApproved.toLowerCase() == 'approved';
  bool get isPendingStatus => isApproved.toLowerCase() == 'pending';
  bool get isRejectedStatus => isApproved.toLowerCase() == 'rejected';
}
