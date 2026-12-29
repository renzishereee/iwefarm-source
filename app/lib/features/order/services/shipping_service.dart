import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/shipping_fee.dart';

const Duration _kTimeout = Duration(seconds: 20);

class ShippingService {
  static Future<List<ShippingFee>> fetchShippingFees() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.get(
        Uri.parse(ApiEndpoints.shippingFees),
        headers: headers,
      ).timeout(_kTimeout);

      final jsonData = ApiResponseUtils.tryDecodeMap(response);
      if (response.statusCode == 200) {
        final data = jsonData['data'];
        if (jsonData['success'] == true && data is List) {
          return data
              .whereType<Map>()
              .map(
                (item) => ShippingFee.fromJson(Map<String, dynamic>.from(item)),
              )
              .toList();
        } else {
          throw Exception(
            ApiResponseUtils.message(
              response,
              fallback: 'Không thể tải phí vận chuyển.',
            ),
          );
        }
      } else {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể tải phí vận chuyển.',
          ),
        );
      }
    } catch (e) {
      log('Error fetching shipping fees: $e', 'error');
      throw Exception('Failed to load shipping fees');
    }
  }
}
