import 'package:iwefarm/core/theme/language_cubit.dart';

class ShippingFee {
  final int id;
  final String name;
  final String? nameEn;
  final String duration;
  final String? durationEn;
  final double price;

  ShippingFee({
    required this.id,
    required this.name,
    this.nameEn,
    required this.duration,
    this.durationEn,
    required this.price
  });

  factory ShippingFee.fromJson(Map<String, dynamic> json) {
    return ShippingFee(
      id: json['id'] ?? 0,
      name: json['name'] ?? '',
      nameEn: json['name_en']?.toString(),
      duration: json['duration'] ?? '',
      durationEn: json['duration_en']?.toString(),
      price: double.tryParse(json['price'].toString()) ?? 0.0
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'duration': duration,
      'price': price.toString()
    };
  }

  String get displayName =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              nameEn != null &&
              nameEn!.trim().isNotEmpty)
          ? nameEn!
          : name;

  String get displayDuration =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              durationEn != null &&
              durationEn!.trim().isNotEmpty)
          ? durationEn!
          : duration;
}