import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';
import 'dart:convert';

const Duration _kTimeout = Duration(seconds: 20);

class PaymentMethod {
  final int id;
  final String name;
  final String? nameEn;
  final String code;
  final String? imageUrl;
  final bool active;

  PaymentMethod({
    required this.id,
    required this.name,
    this.nameEn,
    required this.code,
    this.imageUrl,
    required this.active,
  });

  factory PaymentMethod.fromJson(Map<String, dynamic> json) {
    return PaymentMethod(
      id: json['id'],
      name: json['name'],
      nameEn: json['name_en']?.toString(),
      code: json['code'],
      imageUrl: json['image_url'],
      active: json['active'] ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'code': code,
      'image_url': imageUrl,
      'active': active,
    };
  }

  String get displayName =>
      (LanguageCubit.currentLanguageCode == 'en' &&
              nameEn != null &&
              nameEn!.trim().isNotEmpty)
          ? nameEn!
          : name;
}

bool canPayWithPoints(Iterable<String> itemTypes) =>
    itemTypes.isNotEmpty &&
    itemTypes.every((type) => type == 'processed_ginseng_product');

List<PaymentMethod> checkoutPaymentMethods(
  Iterable<PaymentMethod> methods, {
  bool allowPoints = false,
}) =>
    methods
        .where((method) => method.active && (allowPoints || method.code != 'point'))
        .toList();

class PaymentMethodService {
  static Future<List<PaymentMethod>> getPaymentMethods({
    bool allowPoints = false,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final response = await http.get(
      Uri.parse(ApiEndpoints.paymentMethods),
      headers: headers,
    ).timeout(_kTimeout);

    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode == 200) {
      if (jsonData['success'] == true) {
        final List<dynamic> data = jsonData['data'];
        return checkoutPaymentMethods(
          data.map((item) => PaymentMethod.fromJson(item)),
          allowPoints: allowPoints,
        );
      } else {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể tải phương thức thanh toán.',
          ),
        );
      }
    } else {
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không thể tải phương thức thanh toán.',
        ),
      );
    }
  }

  static Future<Map<String, dynamic>> updateOrderPaymentMethod({
    required String orderId,
    required int paymentMethodId,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final requestBody = {'payment_method_id': paymentMethodId};

    final response = await http.put(
      Uri.parse('${ApiEndpoints.orderDetails}$orderId/payment-method'),
      headers: headers,
      body: jsonEncode(requestBody),
    ).timeout(_kTimeout);

    return ApiResponseUtils.tryDecodeMap(response);
  }
}
