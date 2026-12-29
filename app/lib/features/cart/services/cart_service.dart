import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:iwefarm/core/core.dart';
import 'package:flutter/foundation.dart';
import 'dart:convert';

class CartService {
  static final ValueNotifier<int> cartChanged = ValueNotifier<int>(0);

  static void notifyCartChanged() {
    cartChanged.value++;
  }

  static Future<Cart> fetchCart() async {
    final response = await ApiUtils.authenticatedRequest(
      'GET',
      Uri.parse(ApiEndpoints.cart),
    );

    if (response.statusCode == 200) {
      final jsonData = ApiResponseUtils.decodeMap(response);
      return Cart.fromJson(jsonData);
    } else {
      if (response.statusCode != 500) {
        return Cart(items: [], total: 0);
      }
      log('Failed to load cart data: ${response.statusCode}', 'error');
      throw Exception('Failed to load cart data');
    }
  }

  static Future<(bool, String)> addToCart(
    String itemType,
    int itemId,
    int quantity, {
    int? careFeeOptionId,
    int? insuranceFeeOptionId,
    bool isFromBuyNow = false,
  }) async {
    final body = {
      'item_type': itemType,
      'item_id': itemId,
      'quantity': quantity,
    };

    if (careFeeOptionId != null) {
      body['care_fee_option_id'] = careFeeOptionId;
    }
    if (insuranceFeeOptionId != null) {
      body['insurance_fee_option_id'] = insuranceFeeOptionId;
    }

    if (isFromBuyNow) {
      body['clear_item_before_add'] = true;
    }

    final response = await ApiUtils.authenticatedRequest(
      'POST',
      Uri.parse(ApiEndpoints.addToCart),
      body: jsonEncode(body),
    );
    log('Response reason: ${response.reasonPhrase.toString()}', 'info');
    log('Status code: ${response.statusCode}', 'info');

    final error = ApiResponseUtils.message(
      response,
      fallback: 'Không thể thêm sản phẩm vào giỏ hàng.',
    );
    log('Item ID: $itemId', 'info');

    if (response.statusCode == 201) {
      notifyCartChanged();
      return (true, 'Thêm vào giỏ hàng thành công');
    } else {
      if (response.statusCode != 500) {
        log('Lỗi trả về từ backend: $error', 'error');
        return (false, error);
      }
      return (false, error);
    }
  }

  static Future<String> updateCartItemQuantity(
    int cartItemId,
    int newQuantity, {
    int? careFeeOptionId,
    int? insuranceFeeOptionId,
  }) async {
    final body = {'quantity': newQuantity};

    if (careFeeOptionId != null) {
      body['care_fee_option_id'] = careFeeOptionId;
    }
    if (insuranceFeeOptionId != null) {
      body['insurance_fee_option_id'] = insuranceFeeOptionId;
    }

    final response = await ApiUtils.authenticatedRequest(
      'PUT',
      Uri.parse('${ApiEndpoints.updateCartItem}/$cartItemId'),
      body: jsonEncode(body),
    );

    if (response.statusCode == 200) {
      return 'success';
    } else {
      String error = 'Failed to update cart item quantity';
      error = ApiResponseUtils.message(
        response,
        fallback: 'Không thể cập nhật số lượng giỏ hàng.',
      );
      return error;
    }
  }

  static Future<String> updateCartItemFeeOptions(
    int cartItemId, {
    int? careFeeOptionId,
    int? insuranceFeeOptionId,
  }) async {
    final body = <String, dynamic>{};

    if (careFeeOptionId != null) {
      body['care_fee_option_id'] = careFeeOptionId;
    }
    if (insuranceFeeOptionId != null) {
      body['insurance_fee_option_id'] = insuranceFeeOptionId;
    }

    final response = await ApiUtils.authenticatedRequest(
      'PUT',
      Uri.parse('${ApiEndpoints.updateCartItem}/$cartItemId'),
      body: jsonEncode(body),
    );

    if (response.statusCode == 200) {
      return 'success';
    } else {
      String error = 'Failed to update cart item fee options';
      error = ApiResponseUtils.message(
        response,
        fallback: 'Không thể cập nhật phí dịch vụ.',
      );
      return error;
    }
  }

  static Future<void> removeCartItem(int cartItemId) async {
    final response = await ApiUtils.authenticatedRequest(
      'DELETE',
      Uri.parse('${ApiEndpoints.updateCartItem}/$cartItemId'),
    );
    if (response.statusCode != 200) {
      throw Exception(
        ApiResponseUtils.message(
          response,
          fallback: 'Không thể xóa sản phẩm khỏi giỏ hàng.',
        ),
      );
    }
    notifyCartChanged();
  }
}
