int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  if (value is String) return int.tryParse(value) ?? 0;
  return 0;
}

double _asDouble(dynamic value) {
  if (value is num) return value.toDouble();
  if (value is String) return double.tryParse(value) ?? 0;
  return 0;
}

DateTime? _asDateTime(dynamic value) {
  if (value is! String || value.isEmpty) return null;
  return DateTime.tryParse(value);
}

List<OrderItem>? _asOrderItems(dynamic value) {
  if (value is! List) return null;
  return value
      .whereType<Map<String, dynamic>>()
      .map(OrderItem.fromJson)
      .toList();
}

class OrderItem {
  final int? id;
  final int? orderId;
  final int? productId;
  final int? sourceProductId;
  final int? processedGinsengProductId;
  final int quantity;
  final double unitPrice;
  final double totalPrice;
  final double vatAmount;
  final double plantVat;
  final double careVat;
  final double insuranceVat;
  final double careFee;
  final double insuranceFee;
  final dynamic product;
  final dynamic processedGinsengProduct;

  OrderItem({
    this.id,
    this.orderId,
    this.productId,
    this.sourceProductId,
    this.processedGinsengProductId,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
    this.vatAmount = 0,
    this.plantVat = 0,
    this.careVat = 0,
    this.insuranceVat = 0,
    this.careFee = 0,
    this.insuranceFee = 0,
    this.product,
    this.processedGinsengProduct,
  });

  double get basePrice {
    final b = unitPrice - careFee - insuranceFee;
    return b > 0 ? b : unitPrice;
  }

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'] == null ? null : _asInt(json['id']),
      orderId: json['order_id'] == null ? null : _asInt(json['order_id']),
      productId: json['product_id'] == null ? null : _asInt(json['product_id']),
      sourceProductId: json['source_product_id'] == null ? null : _asInt(json['source_product_id']),
      processedGinsengProductId:
          json['processed_ginseng_product_id'] == null
              ? null
              : _asInt(json['processed_ginseng_product_id']),
      quantity: _asInt(json['quantity']),
      unitPrice: _asDouble(json['unit_price']),
      totalPrice: _asDouble(json['total_price']),
      vatAmount: _asDouble(json['vat_amount']),
      plantVat: _asDouble(json['plant_vat']),
      careVat: _asDouble(json['care_vat']),
      insuranceVat: _asDouble(json['insurance_vat']),
      careFee: _asDouble(json['care_fee']),
      insuranceFee: _asDouble(json['insurance_fee']),
      product: json['Product'],
      processedGinsengProduct: json['ProcessedGinsengProduct'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'order_id': orderId,
      'product_id': productId,
      'source_product_id': sourceProductId,
      'processed_ginseng_product_id': processedGinsengProductId,
      'quantity': quantity,
      'unit_price': unitPrice,
      'total_price': totalPrice,
      'vat_amount': vatAmount,
      'plant_vat': plantVat,
      'care_vat': careVat,
      'insurance_vat': insuranceVat,
      'care_fee': careFee,
      'insurance_fee': insuranceFee,
      'Product': product,
      'ProcessedGinsengProduct': processedGinsengProduct,
    };
  }

  static List<OrderItem> groupBySource(List<OrderItem> items) {
    final Map<String, OrderItem> groups = {};
    final List<String> order = [];
    for (final it in items) {
      final isProcessed = it.processedGinsengProductId != null;
      final keyId = it.sourceProductId ?? it.productId ?? it.processedGinsengProductId ?? it.id ?? -1;
      final key = '${isProcessed ? 'g' : 'p'}:$keyId';
      final existing = groups[key];
      if (existing == null) {
        groups[key] = it;
        order.add(key);
      } else {
        groups[key] = OrderItem(
          id: existing.id,
          orderId: existing.orderId,
          productId: existing.productId,
          sourceProductId: existing.sourceProductId,
          processedGinsengProductId: existing.processedGinsengProductId,
          quantity: existing.quantity + it.quantity,
          unitPrice: existing.unitPrice,
          totalPrice: existing.totalPrice + it.totalPrice,
          vatAmount: existing.vatAmount + it.vatAmount,
          plantVat: existing.plantVat + it.plantVat,
          careVat: existing.careVat + it.careVat,
          insuranceVat: existing.insuranceVat + it.insuranceVat,
          careFee: existing.careFee,
          insuranceFee: existing.insuranceFee,
          product: existing.product,
          processedGinsengProduct: existing.processedGinsengProduct,
        );
      }
    }
    return [for (final k in order) groups[k]!];
  }
}

class Order {
  final int id;
  final String? orderNo;
  final int userId;
  final String? type;
  final String status;
  final String? deliveryStatus;
  final double totalAmount;
  final double subtotal;
  final double vatAmount;
  final String? shippingAddress;
  final int? paymentMethodId;
  final String? paymentMethodCode;
  final double shippingFee;
  final String? customerName;
  final String? customerPhone;
  final String? customerEmail;
  final String? note;
  final DateTime? createdAt;
  final DateTime? updatedAt;
  final List<OrderItem>? items;
  final List<OrderItem>? orderItems;

  Order({
    required this.id,
    this.orderNo,
    required this.userId,
    this.type,
    required this.status,
    this.deliveryStatus,
    required this.totalAmount,
    this.subtotal = 0,
    this.vatAmount = 0,
    this.shippingAddress,
    this.paymentMethodId,
    this.paymentMethodCode,
    required this.shippingFee,
    this.customerName,
    this.customerPhone,
    this.customerEmail,
    this.note,
    this.createdAt,
    this.updatedAt,
    this.items,
    this.orderItems,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: _asInt(json['id']),
      orderNo: json['order_no'],
      userId: _asInt(json['user_id']),
      type: json['type'],
      status: json['status'] ?? 'pending',
      deliveryStatus: json['delivery_status'],
      totalAmount: _asDouble(json['total_amount']),
      subtotal: _asDouble(json['subtotal']),
      vatAmount: _asDouble(json['vat_amount']),
      shippingAddress: json['shipping_address'],
      paymentMethodId:
          json['payment_method_id'] == null
              ? null
              : _asInt(json['payment_method_id']),
      paymentMethodCode:
          json['payment_method'] != null
              ? json['payment_method']['code']
              : null,
      shippingFee: _asDouble(json['shipping_fee']),
      customerName: json['customer_name'],
      customerPhone: json['customer_phone'],
      customerEmail: json['customer_email'],
      note: json['note'],
      createdAt: _asDateTime(json['created_at']),
      updatedAt: _asDateTime(json['updated_at']),
      items: _asOrderItems(json['items']),
      orderItems: _asOrderItems(json['OrderItems']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'order_no': orderNo,
      'user_id': userId,
      'type': type,
      'status': status,
      'delivery_status': deliveryStatus,
      'total_amount': totalAmount,
      'subtotal': subtotal,
      'vat_amount': vatAmount,
      'shipping_address': shippingAddress,
      'payment_method_id': paymentMethodId,
      'shipping_fee': shippingFee,
      'customer_name': customerName,
      'customer_phone': customerPhone,
      'customer_email': customerEmail,
      'note': note,
      'created_at': createdAt?.toIso8601String(),
      'updated_at': updatedAt?.toIso8601String(),
      'items': items?.map((item) => item.toJson()).toList(),
    };
  }
}

class OrdersResponse {
  final List<Order> orders;
  final Pagination pagination;

  OrdersResponse({required this.orders, required this.pagination});

  factory OrdersResponse.fromJson(Map<String, dynamic> json) {
    final orders = json['orders'];
    return OrdersResponse(
      orders:
          (orders is List ? orders : const [])
              .whereType<Map>()
              .map((item) => Order.fromJson(Map<String, dynamic>.from(item)))
              .toList(),
      pagination: Pagination.fromJson(json['pagination']),
    );
  }
}

class Pagination {
  final int currentPage;
  final int totalPages;
  final int totalItems;
  final int itemsPerPage;

  Pagination({
    required this.currentPage,
    required this.totalPages,
    required this.totalItems,
    required this.itemsPerPage,
  });

  factory Pagination.fromJson(Map<String, dynamic> json) {
    return Pagination(
      currentPage:
          _asInt(json['currentPage']) == 0 ? 1 : _asInt(json['currentPage']),
      totalPages:
          _asInt(json['totalPages']) == 0 ? 1 : _asInt(json['totalPages']),
      totalItems: _asInt(json['totalItems']),
      itemsPerPage:
          _asInt(json['itemsPerPage']) == 0 ? 10 : _asInt(json['itemsPerPage']),
    );
  }
}
