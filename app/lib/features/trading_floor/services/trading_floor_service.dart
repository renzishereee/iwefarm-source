import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/trading_floor/models/sell_order.dart';

bool requiresPinForImmediateBuyMatch({
  required String paymentMethod,
  required String matchMode,
}) => paymentMethod == 'point' && matchMode == 'auto';

const Duration _kTimeout = Duration(seconds: 20);

class TradingFloorService {
  static Map<String, dynamic>? _decodeMap(
    http.Response response, {
    String fallback = 'Không thể xử lý phản hồi từ server',
  }) {
    final data = ApiResponseUtils.tryDecodeMap(response);
    if (data.isNotEmpty) return data;
    if (response.statusCode >= 400) {
      return {
        'success': false,
        'message': ApiResponseUtils.message(response, fallback: fallback),
      };
    }
    return null;
  }

  static Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  static List<dynamic> _asList(dynamic value) {
    return value is List ? value : const [];
  }

  static Future<SellOrdersResponse?> fetchSellOrders({
    int page = 1,
    int limit = 15,
    int? age,
    String? paymentMethod,
    int? priceMin,
    int? priceMax,
    String? sort,
    bool groupByPrice = false,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final params = <String, String>{
        'limit': '$limit',
        'page': '$page',
        if (age != null && age > 0) 'age': '$age',
        if (paymentMethod != null && paymentMethod.isNotEmpty)
          'payment_method': paymentMethod,
        if (priceMin != null && priceMin > 0) 'price_min': '$priceMin',
        if (priceMax != null && priceMax > 0) 'price_max': '$priceMax',
        if (sort != null && sort.isNotEmpty) 'sort': sort,
        if (groupByPrice) 'group_by_price': '1',
      };
      final url = Uri.parse(
        ApiEndpoints.getSellOrdersForBuyer,
      ).replace(queryParameters: params);

      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonData = _decodeMap(response);
        if (jsonData == null) return null;
        return SellOrdersResponse.fromJson(jsonData);
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<SellOrdersResponse?> refreshSellOrders({
    int limit = 15,
    int? age,
    String? paymentMethod,
    int? priceMin,
    int? priceMax,
    String? sort,
    bool groupByPrice = false,
  }) async {
    return fetchSellOrders(
      page: 1,
      limit: limit,
      age: age,
      paymentMethod: paymentMethod,
      priceMin: priceMin,
      priceMax: priceMax,
      sort: sort,
      groupByPrice: groupByPrice,
    );
  }

  static Future<SellOrdersResponse?> loadMoreSellOrders({
    required int currentPage,
    int limit = 15,
    int? age,
    String? paymentMethod,
    int? priceMin,
    int? priceMax,
    String? sort,
    bool groupByPrice = false,
  }) async {
    return fetchSellOrders(
      page: currentPage + 1,
      limit: limit,
      age: age,
      paymentMethod: paymentMethod,
      priceMin: priceMin,
      priceMax: priceMax,
      sort: sort,
      groupByPrice: groupByPrice,
    );
  }

  static Future<SellOrder?> fetchSellOrderDetails(int orderId) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse('${ApiEndpoints.sellOrderDetailsForBuyer}$orderId');

      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonData = _decodeMap(response);
        if (jsonData == null) return null;
        if (jsonData['success'] == true && jsonData['data'] != null) {
          return SellOrder.fromJson(jsonData['data']);
        }
        return null;
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> buyOrder({
    required int sellOrderId,
    required String paymentMethod,
    String? pin,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(ApiEndpoints.buyOrder);
      final body = json.encode({
        'sell_order_id': sellOrderId,
        'payment_method': paymentMethod,
        if (pin != null && pin.isNotEmpty) 'pin': pin,
      });

      final response = await http
          .post(url, headers: headers, body: body)
          .timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return _decodeMap(response, fallback: 'Không thể tạo tin mua');
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return _decodeMap(response, fallback: 'Không thể tạo tin mua');
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> createBuyRequest({
    int? age,
    String? plantStatus,
    required int price,
    required int quantity,
    required int tradingTime,
    required String paymentMethod,
    String? note,
    String? plantType,
    String?
    matchMode,
    int? durationDays,
    num? pctAdjust,
    String? pin,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final response = await http
          .post(
            Uri.parse(ApiEndpoints.buyRequests),
            headers: headers,
            body: json.encode({
              if (plantType != null && plantType.trim().isNotEmpty)
                'plant_type': plantType.trim(),
              if (age != null) 'age': age,
              if (plantStatus != null && plantStatus.trim().isNotEmpty)
                'plant_status': plantStatus.trim(),
              'price': price,
              if (pctAdjust != null) 'pct_adjust': pctAdjust,
              'quantity': quantity,
              'trading_time': tradingTime,
              if (durationDays != null) 'duration_days': durationDays,
              if (matchMode != null && matchMode.isNotEmpty)
                'match_mode': matchMode,
              'payment_method': paymentMethod,
              if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
              if (pin != null && pin.isNotEmpty) 'pin': pin,
            }),
          )
          .timeout(_kTimeout);

      return _decodeMap(response, fallback: 'Không thể tạo yêu cầu mua');
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchMyBuyRequests({
    int page = 1,
    int limit = 20,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .get(
            Uri.parse('${ApiEndpoints.myBuyRequests}page=$page&limit=$limit'),
            headers: headers,
          )
          .timeout(_kTimeout);

      return _decodeMap(response, fallback: 'Không thể tải yêu cầu mua');
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchSellerMatchedBuyRequests({
    int page = 1,
    int limit = 50,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .get(
            Uri.parse(
              '${ApiEndpoints.sellerMatchedBuyRequests}page=$page&limit=$limit',
            ),
            headers: headers,
          )
          .timeout(_kTimeout);

      return _decodeMap(
        response,
        fallback: 'Không thể tải yêu cầu mua phù hợp',
      );
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> acceptBuyRequest({
    required int buyOrderId,
    required int productId,
    int? bankingId,
    bool taxTermsAccepted =
        false,
    String? pin,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .post(
            Uri.parse('${ApiEndpoints.buyRequests}/$buyOrderId/accept'),
            headers: headers,
            body: json.encode({
              'product_id': productId,
              if (bankingId != null) 'banking_id': bankingId,
              if (taxTermsAccepted) 'tax_terms_accepted': true,
              if (pin != null && pin.isNotEmpty) 'pin': pin,
            }),
          )
          .timeout(_kTimeout);

      return _decodeMap(response, fallback: 'Không thể chấp nhận yêu cầu mua');
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> cancelBuyRequest({
    required int buyOrderId,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .post(
            Uri.parse('${ApiEndpoints.buyRequests}/$buyOrderId/cancel'),
            headers: headers,
          )
          .timeout(_kTimeout);

      return _decodeMap(response, fallback: 'Không thể hủy yêu cầu mua');
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<bool> uploadPaymentProof({
    required String filePath,
    required int tradingId,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final uri = Uri.parse(ApiEndpoints.uploadPaymentProof);
      final request = http.MultipartRequest('POST', uri);
      request.headers.addAll(headers);

      request.fields['trading_id'] = tradingId.toString();
      request.files.add(
        await http.MultipartFile.fromPath('payment_proof', filePath),
      );

      final streamed = await request.send().timeout(_kTimeout);
      final response = await http.Response.fromStream(streamed);
      if (response.statusCode == 200 || response.statusCode == 201) {
        return true;
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return false;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return false;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchPlantTypes() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final res = await http
          .get(
            Uri.parse('${ApiEndpoints.buyRequests}/plant-types'),
            headers: headers,
          )
          .timeout(_kTimeout);
      if (res.statusCode == 200) {
        final body = json.decode(res.body);
        final data = (body is Map ? body['data'] : null);
        if (data is List) {
          return data
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
        }
      }
    } catch (_) {}
    return [];
  }

  static Future<Map<String, dynamic>?> fetchPriceByMonthAge(
    int monthAge,
  ) async {
    try {
      final res = await http
          .get(
            Uri.parse('${ApiEndpoints.baseUrl}/price-schedule/month/$monthAge'),
          )
          .timeout(_kTimeout);
      if (res.statusCode == 200) {
        final body = json.decode(res.body);
        if (body is Map && body['data'] is Map) {
          return Map<String, dynamic>.from(body['data']);
        }
      }
    } catch (_) {}
    return null;
  }

  static Future<Map<String, dynamic>?> fetchAgeClassPrice(int age) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final res = await http
          .get(
            Uri.parse('${ApiEndpoints.baseUrl}/buy-orders/age-price?age=$age'),
            headers: headers,
          )
          .timeout(_kTimeout);
      if (res.statusCode == 200) {
        final body = json.decode(res.body);
        if (body is Map && body['data'] is Map) {
          return Map<String, dynamic>.from(body['data']);
        }
      }
    } catch (_) {}
    return null;
  }

  static Future<Map<String, dynamic>?> createSellOrder({
    required int productId,
    required int price,
    required int tradingTime,
    required List<String> paymentMethods,
    int? bankingId,
    int? durationDays,
    bool taxTermsAccepted = false,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(ApiEndpoints.createSellOrder);
      final body = json.encode({
        'product_id': productId,
        'price': price,
        'trading_time': tradingTime,
        if (durationDays != null) 'duration_days': durationDays,
        if (taxTermsAccepted) 'tax_terms_accepted': true,
        'payment_methods': paymentMethods,
        if (bankingId != null) 'banking_id': bankingId,
      });

      final response = await http
          .post(url, headers: headers, body: body)
          .timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return _decodeMap(response, fallback: 'Không thể đăng bán');
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        if (response.statusCode == 400) {
          final data = _decodeMap(response, fallback: 'Không thể đăng bán');
          log('Trading floor service event', 'debug');
          return data;
        }
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<List<dynamic>?> fetchMyPlants({int limit = 100000}) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(
        '${ApiEndpoints.plants.replaceFirst('limit=15', 'limit=$limit')}page=1',
      );
      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonData = _decodeMap(response);
        if (jsonData == null) return null;

        if (jsonData['success'] == true && jsonData['data'] != null) {
          final data = jsonData['data'];
          final dataMap = _asMap(data);
          if (dataMap['products'] != null) {
            return _asList(dataMap['products']);
          }
          if (data is List) {
            return data;
          }
        }

        log('Trading floor service event', 'debug');
        return null;
      } else {
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<List<dynamic>?> fetchMyBanks() async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(ApiEndpoints.myBanks);
      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonData = _decodeMap(response);
        if (jsonData == null) return null;
        if (jsonData['success'] == true && jsonData['data'] != null) {
          return _asList(jsonData['data']);
        }
        return null;
      } else {
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<SellOrdersResponse?> fetchMySellOrders({
    int page = 1,
    int limit = 15,
    String? status,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      var urlString = '${ApiEndpoints.mySellOrders}?limit=$limit&page=$page';
      if (status != null && status.isNotEmpty) {
        urlString += '&status=$status';
      }
      final url = Uri.parse(urlString);
      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonData = _decodeMap(response);
        if (jsonData == null) return null;
        return SellOrdersResponse.fromJson(jsonData);
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchSellerSellOrderDetail(
    int orderId,
  ) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(
        '${ApiEndpoints.sellOrderDetailsForSeller}$orderId',
      );
      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        final jsonData = _decodeMap(response);
        if (jsonData == null) return null;
        final detail = _asMap(jsonData['data']);
        return detail.isEmpty ? null : detail;
      } else {
        log(
          'Failed to fetch seller sell order detail: ${response.statusCode}',
          'debug',
        );
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> rejectPaymentProof({
    required int tradingId,
    required String reason,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .post(
            Uri.parse('${ApiEndpoints.baseUrl}/tradings/reject-payment-proof'),
            headers: headers,
            body: jsonEncode({'trading_id': tradingId, 'reason': reason}),
          )
          .timeout(_kTimeout);
      return _decodeMap(response, fallback: 'Không gửi được yêu cầu');
    } catch (e) {
      log('rejectPaymentProof error: $e', 'error');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> cancelTradingBySeller({
    required int tradingId,
    required String reason,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .post(
            Uri.parse('${ApiEndpoints.baseUrl}/tradings/cancel-by-seller'),
            headers: headers,
            body: jsonEncode({'trading_id': tradingId, 'reason': reason}),
          )
          .timeout(_kTimeout);
      return _decodeMap(response, fallback: 'Không hủy được giao dịch');
    } catch (e) {
      log('cancelTradingBySeller error: $e', 'error');
      return null;
    }
  }

  static Future<bool> confirmSellerPayment({
    required int sellOrderId,
    required int tradingId,
    String? pin,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(ApiEndpoints.sellerConfirmPayment);
      final response = await http
          .post(
            url,
            headers: headers,
            body: json.encode({
              'sell_order_id': sellOrderId,
              'trading_id': tradingId,
              if (pin != null && pin.isNotEmpty) 'pin': pin,
            }),
          )
          .timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        log('Trading floor service event', 'debug');
        return true;
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return false;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return false;
    }
  }

  static Future<bool> cancelSellOrder({required int sellOrderId}) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse('${ApiEndpoints.cancelSellOrder}$sellOrderId');
      final response = await http
          .post(url, headers: headers)
          .timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        log('Trading floor service event', 'debug');
        return true;
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return false;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return false;
    }
  }

  static Future<Map<String, dynamic>?> fetchMyBuyOrders({
    int page = 1,
    int limit = 15,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(
        '${ApiEndpoints.myBuyOrders}page=$page&limit=$limit',
      );
      final response = await http.get(url, headers: headers).timeout(_kTimeout);

      if (response.statusCode == 200) {
        return _decodeMap(response, fallback: 'Không thể tải tin mua');
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return null;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchTradingTimeline(
    int tradingId,
  ) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .get(
            Uri.parse(ApiEndpoints.tradingTimeline(tradingId)),
            headers: headers,
          )
          .timeout(_kTimeout);
      final data = _decodeMap(
        response,
        fallback: 'Không tải được diễn biến giao dịch',
      );
      if (data == null || data['success'] != true) return null;
      return _asMap(data['data']);
    } catch (e) {
      log('Trading timeline error', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchReputation({int? userId}) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final uri = Uri.parse(
        userId != null
            ? '${ApiEndpoints.tradingReputation}?user_id=$userId'
            : ApiEndpoints.tradingReputation,
      );
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      final data = _decodeMap(response, fallback: 'Không tải được điểm uy tín');
      if (data == null || data['success'] != true) return null;
      return _asMap(data['data']);
    } catch (e) {
      log('Reputation error', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> fetchUserReviews(int userId) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final uri = Uri.parse(
        '${ApiEndpoints.baseUrl}/tradings/reviews?user_id=$userId',
      );
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      final data = _decodeMap(
        response,
        fallback: 'Không tải được danh sách đánh giá',
      );
      if (data == null || data['success'] != true) return null;
      return _asMap(data['data']);
    } catch (e) {
      log('fetchUserReviews error', 'debug');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> createReview({
    required int tradingId,
    required int rating,
    String? comment,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .post(
            Uri.parse(ApiEndpoints.tradingReviews),
            headers: headers,
            body: json.encode({
              'trading_id': tradingId,
              'rating': rating,
              if (comment != null && comment.trim().isNotEmpty)
                'comment': comment.trim(),
            }),
          )
          .timeout(_kTimeout);
      return _decodeMap(response, fallback: 'Không gửi được đánh giá');
    } catch (e) {
      log('Create review error', 'debug');
      return null;
    }
  }

  static Future<List<dynamic>> fetchPendingReviews() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http
          .get(Uri.parse(ApiEndpoints.tradingPendingReviews), headers: headers)
          .timeout(_kTimeout);
      final data = _decodeMap(response);
      if (data == null || data['success'] != true) return const [];
      return _asList(data['data']);
    } catch (e) {
      return const [];
    }
  }

  static Future<Map<String, dynamic>?> fetchMyTradingHistory({
    int page = 1,
    int limit = 15,
    String? status,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final query = {
        'page': '$page',
        'limit': '$limit',
        if (status != null && status.isNotEmpty) 'status': status,
      };
      final uri = Uri.parse(
        ApiEndpoints.tradingMyHistory,
      ).replace(queryParameters: query);
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      return _decodeMap(response, fallback: 'Không tải được lịch sử giao dịch');
    } catch (e) {
      log('My trading history error', 'debug');
      return null;
    }
  }

  static Future<List<dynamic>> fetchMyComplaints({
    int page = 1,
    int limit = 30,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final uri = Uri.parse(
        ApiEndpoints.myComplaints,
      ).replace(queryParameters: {'page': '$page', 'limit': '$limit'});
      final response = await http.get(uri, headers: headers).timeout(_kTimeout);
      final data = _decodeMap(response);
      if (data == null || data['success'] != true) return const [];
      return _asList(data['data']);
    } catch (e) {
      log('My complaints error', 'debug');
      return const [];
    }
  }

  static Future<bool> createComplaint({
    required int tradingId,
    required String reason,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();

      final url = Uri.parse(ApiEndpoints.createComplaint);
      final response = await http
          .post(
            url,
            headers: headers,
            body: json.encode({'trading_id': tradingId, 'reason': reason}),
          )
          .timeout(_kTimeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        log('Trading floor service event', 'debug');
        return true;
      } else {
        log('Trading floor service event', 'debug');
        log('Trading floor service event', 'debug');
        return false;
      }
    } catch (e) {
      log('Trading floor service event', 'debug');
      return false;
    }
  }
}
