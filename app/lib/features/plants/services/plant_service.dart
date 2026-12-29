import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/plants/models/plant.dart';
import 'package:iwefarm/features/plants/models/plant_detail.dart';
import 'package:iwefarm/features/plants/models/plant_transfer_history.dart';
import 'package:iwefarm/features/plants/models/plant_age_group.dart';

const Duration _kTimeout = Duration(seconds: 20);

class PlantService {
  static Map<String, dynamic> _decodeResponse(
    http.Response response, {
    required String fallback,
    bool requireSuccess = true,
  }) {
    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    final isSuccessStatus =
        response.statusCode >= 200 && response.statusCode < 300;
    final isSuccessBody = requireSuccess ? jsonData['success'] == true : true;

    if (isSuccessStatus && isSuccessBody) return jsonData;

    throw Exception(ApiResponseUtils.message(response, fallback: fallback));
  }

  static Future<PlantAgeGroupResponse> fetchPlantAges() async {
    try {
      log('Fetching plant age groups', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      final url = ApiEndpoints.myAgeList;

      log('Fetching ages from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Age groups response status: ${response.statusCode}', 'debug');
      log('Age groups response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải nhóm tuổi cây',
      );
      return PlantAgeGroupResponse.fromJson(jsonData);
    } catch (e) {
      log('Error fetching age groups: $e', 'error');
      rethrow;
    }
  }

  static Future<PlantsResponse> fetchPlants({int page = 1, int? age}) async {
    try {
      log('Fetching plants for page: $page, age: $age', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      var url = '${ApiEndpoints.plants}page=$page';
      if (age != null) {
        url += '&age=$age';
      }

      log('Fetching plants from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Plants response status: ${response.statusCode}', 'debug');
      log('Plants response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải danh sách cây',
      );
      return PlantsResponse.fromJson(jsonData);
    } catch (e) {
      log('Error fetching plants: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> transferMultiplePlants({
    required List<int> productIds,
    required int toUserId,
    String? pin,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final body = jsonEncode({
        'product_ids': productIds,
        'to_user_id': toUserId,
        if (pin != null) 'pin': pin,
      });

      log('Transfer plants request: $body', 'debug');

      final response = await http.post(
        Uri.parse(ApiEndpoints.transferPlant),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      log('Transfer plants response status: ${response.statusCode}', 'debug');
      log('Transfer plants response body: ${response.body}', 'debug');

      return _decodeResponse(response, fallback: 'Chuyển cây thất bại');
    } catch (e) {
      log('Error transferring plants: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> findUserByEmail(String email) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final url =
          '${ApiEndpoints.findTransferedUser}${Uri.encodeQueryComponent(email)}';

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Find user response status: ${response.statusCode}', 'debug');

      final data = _decodeResponse(
        response,
        fallback: 'Không tìm thấy người dùng với email này',
      );
      if (data['data'] != null) return data['data'];
      throw Exception('Không tìm thấy người dùng với email này');
    } catch (e) {
      log('Error finding user: $e', 'error');
      rethrow;
    }
  }

  static Future<PlantTransferHistoryResponse> fetchTransferHistory({
    int page = 1,
  }) async {
    try {
      log('Fetching transfer history for page: $page', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      final url = '${ApiEndpoints.transferPlantHistory}page=$page';

      log('Fetching transfer history from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Transfer history response status: ${response.statusCode}', 'debug');
      log('Transfer history response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải lịch sử chuyển cây',
      );
      return PlantTransferHistoryResponse.fromJson(jsonData);
    } catch (e) {
      log('Error fetching transfer history: $e', 'error');
      rethrow;
    }
  }

  static Future<PlantDetail> fetchPlantDetail(String slug) async {
    try {
      log('Fetching plant detail for slug: $slug', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      final url = ApiEndpoints.myPlantDetails(slug);

      log('Fetching plant detail from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Plant detail response status: ${response.statusCode}', 'debug');
      log('Plant detail response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải chi tiết cây',
      );
      return PlantDetail.fromJson(jsonData['data']);
    } catch (e) {
      log('Error fetching plant detail: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> fetchProductServices(
    int productId,
  ) async {
    try {
      log('Fetching product services for product: $productId', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      final url = '${ApiEndpoints.productService}$productId';

      log('Fetching product services from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Product services response status: ${response.statusCode}', 'debug');
      log('Product services response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải dịch vụ của cây',
      );
      final data = jsonData['data'];
      return {
        'services': List<Map<String, dynamic>>.from(
          data is Map<String, dynamic> ? data['services'] ?? [] : [],
        ),
        'fee_options': List<Map<String, dynamic>>.from(
          data is Map<String, dynamic> ? data['fee_options'] ?? [] : [],
        ),
      };
    } catch (e) {
      log('Error fetching product services: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> harvestPlant({
    required int plantId,
    required String customerName,
    required String customerPhone,
    required String shippingAddress,
    String? customerEmail,
    int shippingFee = 0,
    String? note,
  }) async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final url = '${ApiEndpoints.plantHarvest}$plantId/harvest';
      final body = jsonEncode({
        'customer_name': customerName,
        'customer_phone': customerPhone,
        'shipping_address': shippingAddress,
        if (customerEmail != null && customerEmail.isNotEmpty)
          'customer_email': customerEmail,
        'shipping_fee': shippingFee,
        if (note != null && note.isNotEmpty) 'note': note,
      });

      final response = await http.post(
        Uri.parse(url),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);
      return _decodeResponse(
        response,
        fallback: 'Không thể tạo yêu cầu thu hoạch',
      );
    } catch (e) {
      log('Error harvesting plant: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> fetchCellsWithProducts({
    required int gardenId,
    required int bedId,
  }) async {
    try {
      log(
        'Fetching cells with products for garden: $gardenId, bed: $bedId',
        'debug',
      );
      final headers = await ApiEndpoints.authHeaders();
      final url =
          '${ApiEndpoints.cellsWithProducts}?garden_id=$gardenId&bed_id=$bedId';

      log('Fetching cells from: $url', 'debug');

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Cells response status: ${response.statusCode}', 'debug');
      log('Cells response body: ${response.body}', 'debug');

      return _decodeResponse(
        response,
        fallback: 'Không thể tải danh sách ô',
        requireSuccess: false,
      );
    } catch (e) {
      log('Error fetching cells: $e', 'error');
      rethrow;
    }
  }

  static Future<Map<String, dynamic>> extendService({
    required int serviceId,
    required int feeOptionId,
    required int paymentMethodId,
  }) async {
    try {
      log(
        'Extending service: $serviceId with fee option: $feeOptionId, payment method: $paymentMethodId',
        'debug',
      );
      final headers = await ApiEndpoints.authHeaders();
      final url = '${ApiEndpoints.productServiceExtend}$serviceId/extend';

      final body = jsonEncode({
        'fee_option_id': feeOptionId,
        'payment_method_id': paymentMethodId,
      });

      log('Extend service request: $body', 'debug');

      final response = await http.post(
        Uri.parse(url),
        headers: headers,
        body: body,
      ).timeout(_kTimeout);

      log('Extend service response status: ${response.statusCode}', 'debug');
      log('Extend service response body: ${response.body}', 'debug');

      return _decodeResponse(response, fallback: 'Gia hạn dịch vụ thất bại');
    } catch (e) {
      log('Error extending service: $e', 'error');
      rethrow;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchPaymentMethods() async {
    try {
      log('Fetching payment methods', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      final url = ApiEndpoints.paymentMethods;

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Payment methods response status: ${response.statusCode}', 'debug');
      log('Payment methods response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải phương thức thanh toán',
      );
      return List<Map<String, dynamic>>.from(jsonData['data'] ?? []);
    } catch (e) {
      log('Error fetching payment methods: $e', 'error');
      rethrow;
    }
  }

  static Future<List<Map<String, dynamic>>> fetchFeeOptions(
    String serviceType,
  ) async {
    try {
      log('Fetching fee options for service type: $serviceType', 'debug');
      final headers = await ApiEndpoints.authHeaders();
      final url = '${ApiEndpoints.feeOptions}$serviceType';

      final response = await http.get(Uri.parse(url), headers: headers).timeout(_kTimeout);

      log('Fee options response status: ${response.statusCode}', 'debug');
      log('Fee options response body: ${response.body}', 'debug');

      final jsonData = _decodeResponse(
        response,
        fallback: 'Không thể tải gói phí',
      );
      return List<Map<String, dynamic>>.from(jsonData['data'] ?? []);
    } catch (e) {
      log('Error fetching fee options: $e', 'error');
      rethrow;
    }
  }
}
