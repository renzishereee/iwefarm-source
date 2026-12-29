import 'package:iwefarm/features/profile/models/user_document.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:iwefarm/core/core.dart';
import 'dart:io';

class DocumentService {
  static Future<UserDocument?> fetchMyDocument() async {
    try {
      final headers = await ApiEndpoints.authHeaders();
      final response = await http.get(
        Uri.parse(ApiEndpoints.myDocuments),
        headers: headers,
      );

      logApiDebug('GET', ApiEndpoints.myDocuments, headers, null);

      if (response.statusCode == 200) {
        final data = ApiResponseUtils.tryDecodeMap(response);
        if (data['success'] == true && data['data'] != null) {
          return UserDocument.fromJson(data['data']);
        } else {
          log('Invalid document data format', 'error');
          return null;
        }
      } else if (response.statusCode == 404) {
        return null;
      } else {
        log('Failed to load document: ${response.statusCode}', 'error');
        log('Response body: ${response.body}', 'debug');
        return null;
      }
    } catch (e) {
      log('Error fetching document: $e', 'error');
      return null;
    }
  }

  static Future<Map<String, dynamic>> uploadDocument({
    required String idNumber,
    required String type,
    required File frontImage,
    required File behindImage,
    String? fullName,
    String? dob,
    String? gender,
    String? address,
    String? issueDate,
    String? expiryDate,
    String? issuePlace,
    bool termsAccepted = false,
  }) async {
    try {
      final request = http.MultipartRequest(
        'POST',
        Uri.parse(ApiEndpoints.uploadDocument),
      );

      final headers = await ApiEndpoints.authHeaders();
      request.headers.addAll(headers);
      request.headers.remove('Content-Type');

      request.fields['id_number'] = idNumber;
      request.fields['type'] = type;
      request.fields['terms_accepted'] = termsAccepted ? 'true' : 'false';
      if (fullName?.trim().isNotEmpty == true) {
        request.fields['full_name'] = fullName!.trim();
      }
      if (dob?.trim().isNotEmpty == true) request.fields['dob'] = dob!.trim();
      if (gender?.trim().isNotEmpty == true) {
        request.fields['gender'] = gender!.trim();
      }
      if (address?.trim().isNotEmpty == true) {
        request.fields['address'] = address!.trim();
      }
      if (issueDate?.trim().isNotEmpty == true) {
        request.fields['issue_date'] = issueDate!.trim();
      }
      if (expiryDate?.trim().isNotEmpty == true) {
        request.fields['expiry_date'] = expiryDate!.trim();
      }
      if (issuePlace?.trim().isNotEmpty == true) {
        request.fields['issue_place'] = issuePlace!.trim();
      }

      request.files.add(
        await http.MultipartFile.fromPath('front_image', frontImage.path),
      );
      request.files.add(
        await http.MultipartFile.fromPath('behind_image', behindImage.path),
      );

      logApiDebug('POST', ApiEndpoints.uploadDocument, headers, null);

      final response = await request.send();
      final responseBytes = await response.stream.toBytes();
      final responseBody = _decodeResponseBytes(responseBytes);
      final parsedResponse = http.Response(
        responseBody,
        response.statusCode,
        headers: {'content-type': 'application/json; charset=utf-8'},
      );

      final data = ApiResponseUtils.tryDecodeMap(parsedResponse);

      String? rawMsg;
      try {
        rawMsg = _extractJsonField(responseBody, 'message');
      } catch (err) {
        log('Error extracting raw message: $err', 'warning');
      }

      final String fallbackMessage =
          response.statusCode == 200 || response.statusCode == 201
              ? 'Tải lên thành công'
              : 'Tải lên thất bại: ${response.statusCode}';

      final String message = ApiResponseUtils.message(
        parsedResponse,
        fallback: rawMsg ?? fallbackMessage,
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final bool isSuccess =
            data['success'] == true || (data.isEmpty && rawMsg != null);
        return {'success': isSuccess, 'data': data['data'], 'message': message};
      } else {
        return {'success': false, 'message': message};
      }
    } catch (e, stack) {
      log('uploadDocument exception: $e\n$stack', 'error');
      return {'success': false, 'message': 'Lỗi kết nối hoặc xử lý: $e'};
    }
  }

  static String _decodeResponseBytes(List<int> bytes) {
    String body;
    try {
      body = utf8.decode(bytes);
    } catch (_) {
      body = latin1.decode(bytes);
    }
    body = body.replaceFirst('\uFEFF', '');
    body = body.trim();
    return body;
  }

  static String? _extractJsonField(String raw, String field) {
    final key = '"$field"';
    final start = raw.indexOf(key);
    if (start == -1) return null;
    final colon = raw.indexOf(':', start + key.length);
    if (colon == -1) return null;
    final openQuote = raw.indexOf('"', colon + 1);
    if (openQuote == -1) return null;
    final closeQuote = raw.indexOf('"', openQuote + 1);
    if (closeQuote == -1) return null;
    return raw.substring(openQuote + 1, closeQuote);
  }

  static Future<Map<String, dynamic>> ocrDocument({
    required String type,
    required File image,
  }) async {
    try {
      final request = http.MultipartRequest(
        'POST',
        Uri.parse(ApiEndpoints.ocrDocument),
      );

      final headers = await ApiEndpoints.authHeaders();
      request.headers.addAll(headers);
      request.headers.remove('Content-Type');
      request.fields['type'] = type;
      request.files.add(await http.MultipartFile.fromPath('image', image.path));

      logApiDebug('POST', ApiEndpoints.ocrDocument, headers, null);

      final response = await request.send();
      final responseBody = await response.stream.bytesToString();
      final parsedResponse = http.Response(
        responseBody,
        response.statusCode,
        headers: {'content-type': 'application/json; charset=utf-8'},
      );
      final data = ApiResponseUtils.tryDecodeMap(parsedResponse);

      if (response.statusCode == 200 && data['success'] == true) {
        return {
          'success': true,
          'data': Map<String, dynamic>.from(data['data'] ?? {}),
          'message': data['message'] ?? 'OCR thành công',
        };
      }

      return {
        'success': false,
        'message': ApiResponseUtils.message(
          parsedResponse,
          fallback: 'OCR thất bại',
        ),
      };
    } catch (e) {
      log('Error OCR document: $e', 'error');
      return {'success': false, 'message': 'Lỗi khi OCR giấy tờ: $e'};
    }
  }
}
