import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/models/order.dart';

const Duration _kTimeout = Duration(seconds: 20);

class OrderService {
  static Order _orderFromResponseData(Map<String, dynamic> data) {
    final rawData = data['data'];
    if (rawData is Map<String, dynamic>) {
      final rawOrder = rawData['order'];
      if (rawOrder is Map<String, dynamic>) return Order.fromJson(rawOrder);
      return Order.fromJson(rawData);
    }
    throw const FormatException('Invalid order response data');
  }

  static Future<Order> createOrderFromCartItems({
    required List<int> cartItemIds,
    String? shippingAddress,
    int? paymentMethodId,
    int? shippingFeeId,
    String? customerName,
    String? customerPhone,
    String? customerEmail,
    String? note,
    required bool termsAccepted,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final requestBody = {
      'cart_item_ids': cartItemIds,
      if (shippingAddress != null) 'shipping_address': shippingAddress,
      if (paymentMethodId != null) 'payment_method_id': paymentMethodId,
      if (shippingFeeId != null) 'shipping_fee_id': shippingFeeId,
      if (shippingFeeId != null) 'shipping_fee': shippingFeeId,
      if (customerName != null) 'customer_name': customerName,
      if (customerPhone != null) 'customer_phone': customerPhone,
      if (customerEmail != null) 'customer_email': customerEmail,
      if (note != null) 'note': note,
      'terms_accepted': termsAccepted,
    };

    final response = await http.post(
      Uri.parse(ApiEndpoints.createOrder),
      headers: headers,
      body: jsonEncode(requestBody),
    ).timeout(_kTimeout);

    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode == 201) {
      if (jsonData['success'] == true) {
        return _orderFromResponseData(jsonData);
      } else {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể tạo đơn hàng.',
          ),
        );
      }
    } else {
      throw Exception(
        ApiResponseUtils.message(response, fallback: 'Không thể tạo đơn hàng.'),
      );
    }
  }

  static Future<Order> getOrderDetails(String orderId) async {
    final headers = await ApiEndpoints.authHeaders();

    final response = await http.get(
      Uri.parse('${ApiEndpoints.orderDetails}$orderId'),
      headers: headers,
    ).timeout(_kTimeout);

    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode == 200) {
      if (jsonData['success'] == true) {
        return Order.fromJson(jsonData['data']);
      } else {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể tải chi tiết đơn hàng.',
          ),
        );
      }
    } else {
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không thể tải chi tiết đơn hàng.',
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
      Uri.parse('${ApiEndpoints.orderDetails}$orderId'),
      headers: headers,
      body: jsonEncode(requestBody),
    ).timeout(_kTimeout);

    return ApiResponseUtils.tryDecodeMap(response);
  }

  static Future<Map<String, dynamic>> payOrder(
    String orderId, {
    String? pin,
    String? method,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final payload = <String, dynamic>{};
    if (pin != null) payload['pin'] = pin;
    if (method != null) payload['method'] = method;
    final body = payload.isNotEmpty ? json.encode(payload) : null;

    final response = await http.post(
      Uri.parse(ApiEndpoints.payOrder(orderId)),
      headers: headers,
      body: body,
    ).timeout(_kTimeout);

    return ApiResponseUtils.tryDecodeMap(response);
  }

  static Future<Map<String, dynamic>> cancelOrder(String orderId) async {
    final headers = await ApiEndpoints.authHeaders();

    final response = await http.put(
      Uri.parse(ApiEndpoints.cancelOrder(orderId)),
      headers: headers,
    ).timeout(_kTimeout);

    return ApiResponseUtils.tryDecodeMap(response);
  }

  static Future<Order> createOrderFromProduct({
    required int productId,
    required int quantity,
    required int paymentMethodId,
    int? careFeeOptionId,
    int? insuranceFeeOptionId,
    String shippingAddress = 'Nhận trực tiếp tại vườn',
    required bool termsAccepted,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final profile = await ProfileService.fetchMyProfile();

    final requestBody = {
      'product_id': productId,
      'quantity': quantity,
      'payment_method_id': paymentMethodId,
      'customer_name': profile?.fullName,
      'customer_phone': profile?.phone,
      'customer_email': profile?.email,
      'shipping_address': shippingAddress,
      if (careFeeOptionId != null) 'care_fee_option_id': careFeeOptionId,
      if (insuranceFeeOptionId != null)
        'insurance_fee_option_id': insuranceFeeOptionId,
      'terms_accepted': termsAccepted,
    };
    log('Body order: $requestBody', 'debug');

    final response = await http.post(
      Uri.parse(ApiEndpoints.createProductOrder),
      headers: headers,
      body: jsonEncode(requestBody),
    ).timeout(_kTimeout);

    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode == 201 || response.statusCode == 200) {
      if (jsonData['success'] == true) {
        return Order.fromJson(jsonData['data']);
      } else {
        final message = ApiResponseUtils.message(
          response,
          fallback: 'Không thể tạo đơn hàng từ sản phẩm.',
        );
        log('Failed to create product order: $message', 'error');
        throw Exception(message);
      }
    } else {
      log('Failed to create product order: $jsonData', 'error');
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không thể tạo đơn hàng từ sản phẩm.',
        ),
      );
    }
  }

  static Future<Map<String, dynamic>> getMyOrders({
    int page = 1,
    int limit = 15,
    String? search,
    String? status,
    String? type,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final queryParams = <String, String>{
      'page': page.toString(),
      'limit': limit.toString(),
      if (search != null && search.isNotEmpty) 'search': search,
      if (status != null && status.isNotEmpty) 'status': status,
      if (type != null && type.isNotEmpty) 'type': type,
    };

    final uri = Uri.parse(
      ApiEndpoints.myOrders,
    ).replace(queryParameters: queryParams);
    final response = await http.get(uri, headers: headers).timeout(_kTimeout);

    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode == 200) {
      if (jsonData['success'] == true) {
        return jsonData['data'];
      } else {
        throw Exception(
          ApiResponseUtils.message(
            response,
            fallback: 'Không thể tải danh sách đơn hàng.',
          ),
        );
      }
    } else {
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không thể tải danh sách đơn hàng.',
        ),
      );
    }
  }
}
