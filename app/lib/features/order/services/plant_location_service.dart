import 'dart:async';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/models/garden.dart';

const Duration _kTimeout = Duration(seconds: 20);

class PlantLocationService {
  static Map<String, dynamic> _decodeSuccessfulResponse(
    http.Response response, {
    required String fallback,
  }) {
    final jsonData = ApiResponseUtils.tryDecodeMap(response);
    if (response.statusCode == 200 && jsonData['success'] == true) {
      return jsonData;
    }

    throw Exception(ApiResponseUtils.message(response, fallback: fallback));
  }

  static Future<List<Garden>> getGardensForAge(
    int age, {
    String? status,
    String? birthDate,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final response = await http.get(
      Uri.parse(
        ApiEndpoints.searchGardens(
          age: age,
          status: status,
          birthDate: birthDate,
        ),
      ),
      headers: headers,
    ).timeout(_kTimeout);

    final jsonData = _decodeSuccessfulResponse(
      response,
      fallback: 'Không thể tải danh sách vườn',
    );
    final gardensJson = jsonData['data'];
    if (gardensJson is! List) return [];
    return gardensJson.map((json) => Garden.fromJson(json)).toList();
  }

  static Future<List<Bed>> getBedsForAge({
    required int gardenId,
    required int age,
    String? status,
    String? birthDate,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final response = await http.get(
      Uri.parse(
        ApiEndpoints.searchBeds(
          gardenId: gardenId,
          age: age,
          status: status,
          birthDate: birthDate,
        ),
      ),
      headers: headers,
    ).timeout(_kTimeout);

    final jsonData = _decodeSuccessfulResponse(
      response,
      fallback: 'Không thể tải danh sách luống',
    );
    final bedsJson = jsonData['data'];
    if (bedsJson is! List) return [];
    return bedsJson.map((json) => Bed.fromJson(json)).toList();
  }

  static Future<Map<String, dynamic>> getAvailableCells({
    int? gardenId,
    int? bedId,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final response = await http.get(
      Uri.parse(ApiEndpoints.availableCells(gardenId: gardenId, bedId: bedId)),
      headers: headers,
    ).timeout(_kTimeout);

    final jsonData = _decodeSuccessfulResponse(
      response,
      fallback: 'Không thể tải danh sách ô trống',
    );
    final data = jsonData['data'];
    final cellsJson = data is Map<String, dynamic> ? data['cells'] : null;
    final cells =
        cellsJson is List
            ? cellsJson.map((json) => Cell.fromJson(json)).toList()
            : <Cell>[];

    return {
      'cells': cells,
      'total_cells': data is Map<String, dynamic> ? data['total_cells'] : 0,
      'used_cells': data is Map<String, dynamic> ? data['used_cells'] : 0,
      'available_count':
          data is Map<String, dynamic> ? data['available_count'] : 0,
    };
  }

  static Future<List<CellAssignmentResponse>> assignProductsToCells({
    required int productId,
    required int gardenId,
    required int bedId,
    required List<int> cellIds,
  }) async {
    if (cellIds.length != 1) {
      throw Exception(
        'Không thể gán nhiều ô bằng một product_id. Vui lòng dùng danh sách product_ids tương ứng.',
      );
    }

    final headers = await ApiEndpoints.authHeaders();

    final requestBody = {
      'product_ids': [productId],
      'cell_ids': cellIds,
    };

    final response = await http.post(
      Uri.parse(ApiEndpoints.assignCell),
      headers: headers,
      body: json.encode(requestBody),
    ).timeout(_kTimeout);

    final jsonData = _decodeSuccessfulResponse(
      response,
      fallback: 'Không thể gán cây vào ô',
    );
    final resultsJson = jsonData['data'];
    if (resultsJson is! List) return [];
    return resultsJson
        .map((json) => CellAssignmentResponse.fromJson(json))
        .toList();
  }

  static Future<List<CellAssignmentResponse>> assignProductsToCellsDirect({
    required List<int> productIds,
    required List<int> cellIds,
  }) async {
    final headers = await ApiEndpoints.authHeaders();

    final requestBody = {'product_ids': productIds, 'cell_ids': cellIds};

    final response = await http.post(
      Uri.parse(ApiEndpoints.assignCell),
      headers: headers,
      body: json.encode(requestBody),
    ).timeout(_kTimeout);

    final jsonData = _decodeSuccessfulResponse(
      response,
      fallback: 'Không thể gán cây vào ô',
    );
    final resultsJson = jsonData['data'];
    if (resultsJson is! List) return [];
    return resultsJson
        .map((json) => CellAssignmentResponse.fromJson(json))
        .toList();
  }
}
