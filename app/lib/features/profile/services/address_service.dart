import 'dart:async';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:iwefarm/core/core.dart' as core;

const Duration _kTimeout = Duration(seconds: 20);

class AddressService {
  static Future<bool> deleteAddress({
    required String addressId,
    required List<Map<String, dynamic>> existingAddresses,
  }) async {
    try {
      List<Map<String, dynamic>> updatedAddresses = existingAddresses
          .where((addr) => addr['id'] != addressId)
          .toList();

      final response = await http.put(
        Uri.parse(core.ApiEndpoints.profile),
        headers: await core.ApiEndpoints.authHeaders(),
        body: json.encode({
          'addresses': updatedAddresses
        }),
      ).timeout(_kTimeout);

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      print('Error deleting address: $e');
      return false;
    }
  }

  static Future<bool> setDefaultAddress({
    required String addressId,
    required List<Map<String, dynamic>> existingAddresses,
  }) async {
    try {
      List<Map<String, dynamic>> updatedAddresses = existingAddresses.map((addr) {
        Map<String, dynamic> updatedAddr = Map<String, dynamic>.from(addr);
        updatedAddr['is_default'] = addr['id'] == addressId;
        return updatedAddr;
      }).toList();

      final response = await http.put(
        Uri.parse(core.ApiEndpoints.profile),
        headers: await core.ApiEndpoints.authHeaders(),
        body: json.encode({
          'addresses': updatedAddresses
        }),
      ).timeout(_kTimeout);

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      print('Error setting default address: $e');
      return false;
    }
  }

  static Map<String, dynamic> addressToMap(dynamic address) {
    if (address is Map<String, dynamic>) {
      return Map<String, dynamic>.from(address);
    }
    return {
      if (address.id != null) 'id': address.id,
      if (address.name != null) 'name': address.name,
      if (address.phone != null) 'phone': address.phone,
      'address': address.address ?? '',
      if (address.provinceCode != null) 'province_code': address.provinceCode,
      if (address.provinceName != null) 'province_name': address.provinceName,
      if (address.wardCode != null) 'ward_code': address.wardCode,
      if (address.wardName != null) 'ward_name': address.wardName,
      if (address.detailAddress != null) 'detail_address': address.detailAddress,
      'is_default': address.isDefault ?? false,
    };
  }
}