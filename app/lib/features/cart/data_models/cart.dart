import 'product_in_cart.dart';
import 'package:iwefarm/models/fee_option.dart';
import 'package:iwefarm/core/services/app_content.dart';

class CartItem {
  final int id;
  final int cartId;
  final int productId;
  final int quantity;
  final DateTime createdAt;
  final ProductInCart product;
  final String itemType;
  final int? careFeeOptionId;
  final int? insuranceFeeOptionId;
  final FeeOption? careFeeOption;
  final FeeOption? insuranceFeeOption;
  final List<FeeOption> careFeeOptions;
  final List<FeeOption> insuranceFeeOptions;
  final int campaignDiscountAmount;
  final int campaignEligibleDiscountAmount;
  final int? lineTotal;
  final int? unitPriceWithFees;
  final double plantVat;
  final double careVat;
  final double insuranceVat;

  CartItem({
    required this.id,
    required this.cartId,
    required this.productId,
    required this.quantity,
    required this.createdAt,
    required this.product,
    required this.itemType,
    this.careFeeOptionId,
    this.insuranceFeeOptionId,
    this.careFeeOption,
    this.insuranceFeeOption,
    this.careFeeOptions = const [],
    this.insuranceFeeOptions = const [],
    this.campaignDiscountAmount = 0,
    this.campaignEligibleDiscountAmount = 0,
    this.lineTotal,
    this.unitPriceWithFees,
    this.plantVat = 0,
    this.careVat = 0,
    this.insuranceVat = 0,
  });

  static int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value?.toString() ?? '') ?? fallback;
  }

  static double _asDouble(dynamic value) {
    if (value is double) return value;
    if (value is int) return value.toDouble();
    if (value is num) return value.toDouble();
    return double.tryParse(value?.toString() ?? '') ?? 0.0;
  }

  static int? _asNullableInt(dynamic value) {
    if (value == null) return null;
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value.toString());
  }

  static Map<String, dynamic> _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    return const {};
  }

  static List<FeeOption> _feeOptionList(dynamic value) {
    if (value is! List) return [];
    return value
        .whereType<Map>()
        .map((item) => FeeOption.fromJson(Map<String, dynamic>.from(item)))
        .toList();
  }

  factory CartItem.fromJson(Map<String, dynamic> json) {
    final createdAt = DateTime.tryParse(json['created_at']?.toString() ?? '');
    final careFeeOptionMap = _asMap(json['care_fee_option']);
    final insuranceFeeOptionMap = _asMap(json['insurance_fee_option']);
    return CartItem(
      id: _asInt(json['id']),
      cartId: _asInt(json['cart_id']),
      productId: _asInt(json['item_id']),
      quantity: _asInt(json['quantity'], fallback: 1),
      createdAt: createdAt ?? DateTime.fromMillisecondsSinceEpoch(0),
      product: ProductInCart.fromJson(_asMap(json['product'])),
      itemType: json['item_type']?.toString() ?? 'product',
      careFeeOptionId: _asNullableInt(json['care_fee_option_id']),
      insuranceFeeOptionId: _asNullableInt(json['insurance_fee_option_id']),
      careFeeOption:
          careFeeOptionMap.isEmpty
              ? null
              : FeeOption.fromJson(careFeeOptionMap),
      insuranceFeeOption:
          insuranceFeeOptionMap.isEmpty
              ? null
              : FeeOption.fromJson(insuranceFeeOptionMap),
      careFeeOptions: _feeOptionList(json['care_fee_options']),
      insuranceFeeOptions: _feeOptionList(json['insurance_fee_options']),
      campaignDiscountAmount: _asInt(json['campaign_discount_amount']),
      campaignEligibleDiscountAmount: _asInt(
        json['campaign_eligible_discount_amount'],
        fallback: _asInt(json['campaign_discount_amount']),
      ),
      lineTotal: _asNullableInt(json['line_total']),
      unitPriceWithFees: _asNullableInt(json['unit_price_with_fees']),
      plantVat: _asDouble(json['plant_vat']),
      careVat: _asDouble(json['care_vat']),
      insuranceVat: _asDouble(json['insurance_vat']),
    );
  }

  int get normalItemTotal {
    if (unitPriceWithFees != null) return unitPriceWithFees! * quantity;
    if (lineTotal != null) return lineTotal! + campaignDiscountAmount;

    int baseTotal = (product.price * quantity).toInt();
    int careFeeTotal =
        careFeeOption != null ? (careFeeOption!.price * quantity) : 0;
    int insuranceFeeTotal =
        insuranceFeeOption != null ? (insuranceFeeOption!.price * quantity) : 0;
    return baseTotal + careFeeTotal + insuranceFeeTotal;
  }

  int totalWithCampaignDiscount(int discountAmount) {
    final discountedTotal = normalItemTotal - discountAmount;
    return discountedTotal < 0 ? 0 : discountedTotal;
  }

  int get itemTotal {
    return totalWithCampaignDiscount(campaignDiscountAmount);
  }

  double plantVatWithCampaignDiscount(int discountAmount) {
    final isProcessedGinseng = itemType == 'processed_ginseng_product';
    final rate = (isProcessedGinseng
            ? (double.tryParse(AppContent.get('vat_service_percent', '8')) ?? 8)
            : (double.tryParse(AppContent.get('vat_plant_percent', '5')) ?? 5)) /
        100;

    if (plantVat > 0) {
      if (discountAmount <= 0) return plantVat * quantity;
      final productSubtotal = product.price * quantity;
      final taxableProductSubtotal = productSubtotal - discountAmount;
      if (taxableProductSubtotal <= 0) return 0;
      return taxableProductSubtotal * rate;
    }

    final productSubtotal = product.price * quantity;
    final taxableProductSubtotal = productSubtotal - discountAmount;
    if (taxableProductSubtotal <= 0) return 0;
    return taxableProductSubtotal * rate;
  }

  double get _careProtectionVatRate =>
      (double.tryParse(AppContent.get('vat_care_protection_percent', '10')) ?? 10) / 100;

  double get careVatTotal {
    if (careVat > 0) return careVat * quantity;
    final careFee = careFeeOption?.price ?? 0;
    return (careFee * quantity * _careProtectionVatRate).roundToDouble();
  }

  double get insuranceVatTotal {
    if (insuranceVat > 0) return insuranceVat * quantity;
    final insuranceFee = insuranceFeeOption?.price ?? 0;
    return (insuranceFee * quantity * _careProtectionVatRate).roundToDouble();
  }

  FeeOptions? get feeOptions {
    if (careFeeOptions.isEmpty && insuranceFeeOptions.isEmpty) {
      return null;
    }
    return FeeOptions(
      careFees: careFeeOptions,
      insuranceFees: insuranceFeeOptions,
    );
  }

  bool get hasFeeOptions {
    return careFeeOptions.isNotEmpty || insuranceFeeOptions.isNotEmpty;
  }
}

class Cart {
  final List<CartItem> items;
  final num total;

  Cart({required this.items, required this.total});

  factory Cart.fromJson(Map<String, dynamic> json) {
    final items = json['items'];
    return Cart(
      items:
          (items is List ? items : const [])
              .whereType<Map>()
              .map((item) => CartItem.fromJson(Map<String, dynamic>.from(item)))
              .toList(),
      total: CartItem._asInt(json['total']),
    );
  }

  int get totalItems => items.fold(0, (sum, item) => sum + item.quantity);

  static Map<int, int> campaignDiscountsForItems(List<CartItem> items) {
    final discounts = <int, int>{};
    for (final item in items) {
      final discount = item.campaignEligibleDiscountAmount;
      if (discount > 0) {
        discounts[item.id] = discount;
        break;
      }
    }
    return discounts;
  }

  static double selectedTotal(List<CartItem> items) {
    final discounts = campaignDiscountsForItems(items);
    return items.fold<double>(
      0,
      (sum, item) =>
          sum + item.totalWithCampaignDiscount(discounts[item.id] ?? 0),
    );
  }

  double get shippingCost => 16000.0;

  double get grandTotal => total + shippingCost;
}
