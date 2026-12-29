import 'package:iwefarm/features/plants/models/plant.dart';

int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? 0;
}

Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) return value;
  if (value is Map) return Map<String, dynamic>.from(value);
  return const {};
}

List<String> _asStringList(dynamic value) {
  if (value is! List) return [];
  return value
      .map((item) => item?.toString() ?? '')
      .where((item) => item.isNotEmpty)
      .toList();
}

class PlantTransferHistory {
  final int id;
  final int productId;
  final int fromUserId;
  final int toUserId;
  final DateTime transferredAt;
  final TransferProduct product;
  final TransferUser fromUser;
  final TransferUser toUser;

  PlantTransferHistory({
    required this.id,
    required this.productId,
    required this.fromUserId,
    required this.toUserId,
    required this.transferredAt,
    required this.product,
    required this.fromUser,
    required this.toUser,
  });

  factory PlantTransferHistory.fromJson(Map<String, dynamic> json) {
    return PlantTransferHistory(
      id: _asInt(json['id']),
      productId: _asInt(json['product_id']),
      fromUserId: _asInt(json['from_user_id']),
      toUserId: _asInt(json['to_user_id']),
      transferredAt:
          DateTime.tryParse(json['transferred_at']?.toString() ?? '') ??
          DateTime.fromMillisecondsSinceEpoch(0),
      product: TransferProduct.fromJson(_asMap(json['Product'])),
      fromUser: TransferUser.fromJson(_asMap(json['fromUser'])),
      toUser: TransferUser.fromJson(_asMap(json['toUser'])),
    );
  }
}

class TransferProduct {
  final int id;
  final String name;
  final String slug;
  final String type;
  final List<String> images;

  TransferProduct({
    required this.id,
    required this.name,
    required this.slug,
    required this.type,
    required this.images,
  });

  factory TransferProduct.fromJson(Map<String, dynamic> json) {
    return TransferProduct(
      id: _asInt(json['id']),
      name: json['name']?.toString() ?? '',
      slug: json['slug']?.toString() ?? '',
      type: json['type']?.toString() ?? '',
      images: _asStringList(json['images']),
    );
  }
}

class TransferUser {
  final int id;
  final String fullName;
  final String email;

  TransferUser({required this.id, required this.fullName, required this.email});

  factory TransferUser.fromJson(Map<String, dynamic> json) {
    return TransferUser(
      id: _asInt(json['id']),
      fullName: json['full_name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
    );
  }
}

class PlantTransferHistoryResponse {
  final List<PlantTransferHistory> history;
  final PaginationInfo pagination;

  PlantTransferHistoryResponse({
    required this.history,
    required this.pagination,
  });

  factory PlantTransferHistoryResponse.fromJson(Map<String, dynamic> json) {
    final data = _asMap(json['data']);
    final history = data['history'];
    return PlantTransferHistoryResponse(
      history:
          (history is List ? history : const [])
              .whereType<Map>()
              .map(
                (item) => PlantTransferHistory.fromJson(
                  Map<String, dynamic>.from(item),
                ),
              )
              .toList(),
      pagination: PaginationInfo.fromJson(_asMap(data['pagination'])),
    );
  }
}
