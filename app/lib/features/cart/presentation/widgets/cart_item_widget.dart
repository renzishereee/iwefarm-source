import 'package:flutter/material.dart';
import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:intl/intl.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class CartItemWidget extends StatelessWidget {
  final CartItem cartItem;
  final bool isSelected;
  final ValueChanged<bool?>? onSelectionChanged;
  final VoidCallback? onIncrement;
  final VoidCallback? onDecrement;
  final VoidCallback? onRemove;
  final VoidCallback? onFeeEdit;

  const CartItemWidget({
    super.key,
    required this.cartItem,
    this.isSelected = false,
    this.onSelectionChanged,
    this.onIncrement,
    this.onDecrement,
    this.onRemove,
    this.onFeeEdit,
  });

  Color _getBorderColor() {
    return cartItem.itemType == 'processed_ginseng_product'
        ? const Color(0xFFFF6B35)
        : const Color(0xFF4CAF50);
  }

  Color _getBadgeColor() {
    return cartItem.itemType == 'processed_ginseng_product'
        ? const Color(0xFFFF6B35)
        : const Color(0xFF4CAF50);
  }

  IconData _getBadgeIcon() {
    return cartItem.itemType == 'processed_ginseng_product'
        ? Icons
            .shopping_bag_outlined
        : Icons.local_florist;
  }

  String _getBadgeText(BuildContext context) {
    return cartItem.itemType == 'processed_ginseng_product'
        ? AppLocalizations.of(context)!.cartItemWidgetBadgeProduct
        : AppLocalizations.of(context)!.cartItemWidgetBadgePlant;
  }

  @override
  Widget build(BuildContext context) {
    final numberFormat = NumberFormat('#,###', 'vi_VN');

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: _getBorderColor().withValues(alpha: 0.2),
          width: 1.5,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withValues(alpha: 0.1),
            spreadRadius: 1,
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: _getBadgeColor(),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(_getBadgeIcon(), size: 14, color: Colors.white),
                    const SizedBox(width: 4),
                    Text(
                      _getBadgeText(context),
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: Colors.white,
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              Checkbox(
                value: isSelected,
                onChanged: onSelectionChanged,
                activeColor: _getBorderColor(),
              ),
            ],
          ),
          const SizedBox(height: 12),

          _buildMainContent(numberFormat),
        ],
      ),
    );
  }

  Widget _buildMainContent(NumberFormat numberFormat) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final isCompact = constraints.maxWidth < 340;
        final details = _buildProductDetails(context, numberFormat);

        if (isCompact) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _buildProductImageBox(),
                  const SizedBox(width: 12),
                  Expanded(child: details),
                ],
              ),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: _buildQuantityControls(horizontal: true),
              ),
            ],
          );
        }

        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildProductImageBox(),
            const SizedBox(width: 16),
            Expanded(child: details),
            const SizedBox(width: 12),
            _buildQuantityControls(),
          ],
        );
      },
    );
  }

  Widget _buildProductImageBox() {
    return Container(
      width: 80,
      height: 80,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        color: Colors.grey[200],
        border: Border.all(
          color: _getBorderColor().withValues(alpha: 0.2),
          width: 1,
        ),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: _buildProductImage(),
      ),
    );
  }

  Widget _buildProductDetails(BuildContext context, NumberFormat numberFormat) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          cartItem.product.displayName,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Colors.black87,
          ),
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
        ),
        const SizedBox(height: 4),
        if (cartItem.product.age != null) ...[
          Row(
            children: [
              Icon(Icons.schedule, size: 16, color: Colors.grey[600]),
              const SizedBox(width: 4),
              Flexible(
                child: Text(
                  AppLocalizations.of(
                    context,
                  )!.cartItemWidgetAge(cartItem.product.age!),
                  style: TextStyle(fontSize: 13, color: Colors.grey[600]),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
        ],
        _buildFeeSection(context, numberFormat),
        Text(
          '${numberFormat.format(cartItem.product.price)} VND',
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: _getBorderColor(),
          ),
        ),
      ],
    );
  }

  Widget _buildQuantityControls({bool horizontal = false}) {
    final removeButton =
        onRemove == null
            ? const SizedBox.shrink()
            : GestureDetector(
              onTap: onRemove,
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: Colors.red.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: const Icon(Icons.close, size: 16, color: Colors.red),
              ),
            );

    final quantityStepper = Container(
      decoration: BoxDecoration(
        border: Border.all(color: _getBorderColor().withValues(alpha: 0.3)),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          GestureDetector(
            onTap: cartItem.quantity > 1 ? onDecrement : null,
            child: Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color:
                    cartItem.quantity > 1
                        ? _getBorderColor().withValues(alpha: 0.1)
                        : Colors.grey.withValues(alpha: 0.1),
                borderRadius: const BorderRadius.only(
                  topLeft: Radius.circular(6),
                  bottomLeft: Radius.circular(6),
                ),
              ),
              child: Icon(
                Icons.remove,
                size: 14,
                color:
                    cartItem.quantity > 1
                        ? _getBorderColor()
                        : Colors.grey[400],
              ),
            ),
          ),
          Container(
            width: 36,
            height: 28,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: _getBorderColor().withValues(alpha: 0.05),
            ),
            child: Text(
              '${cartItem.quantity}',
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w600,
                color: _getBorderColor(),
              ),
            ),
          ),
          GestureDetector(
            onTap: onIncrement,
            child: Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: _getBorderColor().withValues(alpha: 0.1),
                borderRadius: const BorderRadius.only(
                  topRight: Radius.circular(6),
                  bottomRight: Radius.circular(6),
                ),
              ),
              child: Icon(Icons.add, size: 14, color: _getBorderColor()),
            ),
          ),
        ],
      ),
    );

    if (horizontal) {
      return Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          removeButton,
          if (onRemove != null) const SizedBox(width: 12),
          quantityStepper,
        ],
      );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        removeButton,
        if (onRemove != null) const SizedBox(height: 12),
        quantityStepper,
      ],
    );
  }

  Widget _buildFeeSection(BuildContext context, NumberFormat numberFormat) {
    List<Widget> feeWidgets = [];

    if (cartItem.itemType == 'product' && cartItem.hasFeeOptions) {
      if (cartItem.careFeeOption != null) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.spa_outlined,
            color: Colors.orange[600]!,
            text: AppLocalizations.of(context)!.cartItemWidgetCareFee(
              cartItem.careFeeOption!.years,
              numberFormat.format(cartItem.careFeeOption!.price),
            ),
          ),
        );
      } else if (cartItem.careFeeOptions.isNotEmpty) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.spa_outlined,
            color: Colors.grey[600]!,
            text:
                AppLocalizations.of(context)!.cartItemWidgetCareFeeNotSelected,
          ),
        );
      }

      if (cartItem.insuranceFeeOption != null) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.shield_outlined,
            color: Colors.blue[600]!,
            text: AppLocalizations.of(context)!.cartItemWidgetInsuranceFee(
              cartItem.insuranceFeeOption!.years,
              numberFormat.format(cartItem.insuranceFeeOption!.price),
            ),
          ),
        );
      } else if (cartItem.insuranceFeeOptions.isNotEmpty) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.shield_outlined,
            color: Colors.grey[600]!,
            text:
                AppLocalizations.of(
                  context,
                )!.cartItemWidgetInsuranceFeeNotSelected,
          ),
        );
      }

      if (onFeeEdit != null) {
        feeWidgets.add(const SizedBox(height: 4));
        feeWidgets.add(
          GestureDetector(
            onTap: onFeeEdit,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: _getBorderColor().withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(6),
                border: Border.all(
                  color: _getBorderColor().withValues(alpha: 0.3),
                  width: 1,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.edit_outlined, size: 14, color: _getBorderColor()),
                  const SizedBox(width: 4),
                  Text(
                    AppLocalizations.of(context)!.cartItemWidgetEditFee,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      color: _getBorderColor(),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      }
    } else if (cartItem.itemType == 'processed_ginseng_product') {
      feeWidgets.add(
        _buildFeeRow(
          icon: Icons.check_circle_outline,
          color: Colors.green[600]!,
          text: AppLocalizations.of(context)!.cartItemWidgetNoFees,
        ),
      );
    } else {
      if (cartItem.careFeeOption != null) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.spa_outlined,
            color: Colors.orange[600]!,
            text: AppLocalizations.of(context)!.cartItemWidgetCareFee(
              cartItem.careFeeOption!.years,
              numberFormat.format(cartItem.careFeeOption!.price),
            ),
          ),
        );
      }
      if (cartItem.insuranceFeeOption != null) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.shield_outlined,
            color: Colors.blue[600]!,
            text: AppLocalizations.of(context)!.cartItemWidgetInsuranceFee(
              cartItem.insuranceFeeOption!.years,
              numberFormat.format(cartItem.insuranceFeeOption!.price),
            ),
          ),
        );
      }
      if (cartItem.careFeeOption == null &&
          cartItem.insuranceFeeOption == null &&
          cartItem.product.careFeePerYear != null &&
          cartItem.product.careFeePerYear! > 0) {
        feeWidgets.add(
          _buildFeeRow(
            icon: Icons.health_and_safety,
            color: Colors.orange[600]!,
            text:
                '${AppContent.get('fee_care_label', 'Phí chăm sóc')}: ${numberFormat.format(cartItem.product.careFeePerYear!)}đ/năm',
          ),
        );
      }
    }

    if (cartItem.campaignDiscountAmount > 0) {
      feeWidgets.add(
        _buildFeeRow(
          icon: Icons.card_giftcard_outlined,
          color: Colors.green[700]!,
          text: AppLocalizations.of(context)!.cartItemWidgetCampaignDiscount(
            numberFormat.format(cartItem.campaignDiscountAmount),
          ),
        ),
      );
    }

    if (feeWidgets.isNotEmpty) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [...feeWidgets, const SizedBox(height: 4)],
      );
    }
    return const SizedBox.shrink();
  }

  Widget _buildFeeRow({
    required IconData icon,
    required Color color,
    required String text,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 2),
      child: Row(
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              text,
              style: TextStyle(
                fontSize: 12,
                color: color,
                fontWeight: FontWeight.w500,
              ),
              overflow: TextOverflow.ellipsis,
              maxLines: 1,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildProductImage() {
    if (cartItem.product.images.isNotEmpty) {
      return Image.network(
        cartItem.product.images.first,
        fit: BoxFit.cover,
        errorBuilder: (context, error, stackTrace) => _buildPlaceholder(),
      );
    }
    return _buildPlaceholder();
  }

  Widget _buildPlaceholder() {
    return Container(
      color: Colors.grey[200],
      child: Icon(Icons.image, color: Colors.grey[400], size: 40),
    );
  }
}
