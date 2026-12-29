import 'package:flutter/material.dart';
import '../../core/constants/app_dimensions.dart';

class CustomCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry? padding;
  final EdgeInsetsGeometry? margin;
  final Color? color;
  final double? elevation;
  final BorderRadius? borderRadius;
  final VoidCallback? onTap;
  final Border? border;

  const CustomCard({
    super.key,
    required this.child,
    this.padding,
    this.margin,
    this.color,
    this.elevation,
    this.borderRadius,
    this.onTap,
    this.border,
  });

  @override
  Widget build(BuildContext context) {
    Widget cardWidget = Card(
      color: color,
      elevation: elevation ?? AppDimensions.elevationS,
      margin: margin ?? const EdgeInsets.all(AppDimensions.marginS),
      shape: RoundedRectangleBorder(
        borderRadius: borderRadius ?? BorderRadius.circular(AppDimensions.radiusM),
        side: border != null ? BorderSide(
          color: border!.top.color,
          width: border!.top.width,
        ) : BorderSide.none,
      ),
      child: Padding(
        padding: padding ?? const EdgeInsets.all(AppDimensions.paddingM),
        child: child,
      ),
    );

    if (onTap != null) {
      return InkWell(
        onTap: onTap,
        borderRadius: borderRadius ?? BorderRadius.circular(AppDimensions.radiusM),
        child: cardWidget,
      );
    }

    return cardWidget;
  }
}
