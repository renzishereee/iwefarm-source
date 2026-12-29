import 'package:flutter/material.dart';
import 'package:iwefarm/features/cart/data_models/cart.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:intl/intl.dart';

class ProcessedProductCartItemWidget extends StatelessWidget {
  final CartItem cartItem;
  final bool isSelected;
  final ValueChanged<bool?>? onSelectionChanged;
  final VoidCallback? onIncrement;
  final VoidCallback? onDecrement;
  final VoidCallback? onRemove;

  const ProcessedProductCartItemWidget({
    super.key,
    required this.cartItem,
    this.isSelected = false,
    this.onSelectionChanged,
    this.onIncrement,
    this.onDecrement,
    this.onRemove,
  });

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
          color: const Color(0xFFFF6B35).withValues(
            alpha: 0.2,
          ),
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
                  color: const Color(0xFF8BC34A),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.shopping_bag, size: 14, color: Colors.white),
                    const SizedBox(width: 4),
                    Text(
                      AppLocalizations.of(context)!.ordersScreenTypeProcessed,
                      style: TextStyle(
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
                activeColor: const Color(0xFF8BC34A),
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
          color: const Color(0xFF8BC34A).withValues(alpha: 0.2),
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
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Colors.black87,
          ),
        ),
        const SizedBox(height: 4),
        if (cartItem.product.stock != null) ...[
          Row(
            children: [
              Icon(
                cartItem.product.stock! > 0 ? Icons.check_circle : Icons.error,
                size: 16,
                color:
                    cartItem.product.stock! > 0
                        ? const Color(0xFF8BC34A)
                        : Colors.red,
              ),
              const SizedBox(width: 4),
              Flexible(
                child: Text(
                  cartItem.product.stock! > 0
                      ? AppLocalizations.of(context)!
                          .processedProductCartItemWidgetInStock(
                            cartItem.product.stock!,
                          )
                      : AppLocalizations.of(context)!
                          .processedProductDetailPageOutOfStock,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 13,
                    color:
                        cartItem.product.stock! > 0
                            ? const Color(0xFF8BC34A)
                            : Colors.red,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
        ],
        Text(
          '${numberFormat.format(cartItem.product.price)} VND',
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: Color(0xFF8BC34A),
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
        border: Border.all(
          color: const Color(0xFF8BC34A).withValues(alpha: 0.3),
        ),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          GestureDetector(
            onTap: cartItem.quantity > 1 ? onDecrement : null,
            child: Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color:
                    cartItem.quantity > 1
                        ? const Color(0xFF8BC34A).withValues(alpha: 0.1)
                        : Colors.grey.withValues(alpha: 0.1),
                borderRadius: const BorderRadius.only(
                  topLeft: Radius.circular(8),
                  bottomLeft: Radius.circular(8),
                ),
              ),
              child: Icon(
                Icons.remove,
                size: 16,
                color:
                    cartItem.quantity > 1
                        ? const Color(0xFF8BC34A)
                        : Colors.grey[400],
              ),
            ),
          ),
          Container(
            width: 40,
            height: 32,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: const Color(0xFF8BC34A).withValues(alpha: 0.05),
            ),
            child: Text(
              '${cartItem.quantity}',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Color(0xFF8BC34A),
              ),
            ),
          ),
          GestureDetector(
            onTap: onIncrement,
            child: Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: const Color(0xFF8BC34A).withValues(alpha: 0.1),
                borderRadius: const BorderRadius.only(
                  topRight: Radius.circular(8),
                  bottomRight: Radius.circular(8),
                ),
              ),
              child: const Icon(Icons.add, size: 16, color: Color(0xFF8BC34A)),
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

  Widget _buildProductImage() {
    if (cartItem.product.images.isNotEmpty) {
      return Stack(
        fit: StackFit.expand,
        children: [
          Image.network(
            cartItem.product.images.first,
            fit: BoxFit.cover,
            errorBuilder: (context, error, stackTrace) => _buildPlaceholder(),
          ),
          Positioned(
            top: 4,
            right: 4,
            child: Container(
              padding: const EdgeInsets.all(2),
              decoration: BoxDecoration(
                color: const Color(0xFF8BC34A),
                borderRadius: BorderRadius.circular(4),
              ),
              child: Icon(Icons.shopping_bag, size: 12, color: Colors.white),
            ),
          ),
        ],
      );
    }
    return _buildPlaceholder();
  }

  Widget _buildPlaceholder() {
    return Container(
      color: Colors.grey[200],
      child: Icon(Icons.shopping_bag, color: const Color(0xFF8BC34A), size: 40),
    );
  }
}
