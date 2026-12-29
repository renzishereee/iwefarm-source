import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  static const Color lightPrimary = Color(0xFF497F65);
  static const Color lightPrimaryVariant = Color(0xFF2D5A42);
  static const Color lightSecondary = Color(0xFF8BC34A);
  static const Color lightSecondaryVariant = Color(0xFF689F38);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightError = Color(0xFFD32F2F);
  static const Color lightOnPrimary = Color(0xFFFFFFFF);
  static const Color lightOnSecondary = Color(0xFF000000);
  static const Color lightOnBackground = Color(0xFF1B1B1B);
  static const Color lightOnSurface = Color(0xFF1B1B1B);
  static const Color lightOnError = Color(0xFFFFFFFF);
  static const Color lightBackground = Color(0xFFEEF7F0);

  static const Color darkPrimary = Color(0xFF6FA887);
  static const Color darkPrimaryVariant = Color(0xFF497F65);
  static const Color darkSecondary = Color(0xFFA5D6A7);
  static const Color darkSecondaryVariant = Color(0xFF8BC34A);
  static const Color darkBackground = Color(0xFF121212);
  static const Color darkSurface = Color(0xFF1E1E1E);
  static const Color darkError = Color(0xFFEF5350);
  static const Color darkOnPrimary = Color(0xFF000000);
  static const Color darkOnSecondary = Color(0xFF000000);
  static const Color darkOnBackground = Color(0xFFE0E0E0);
  static const Color darkOnSurface = Color(0xFFE0E0E0);
  static const Color darkOnError = Color(0xFF000000);

  static final Color metadataBackground = Color(0xFF497F65).withAlpha((0.1*255).toInt());
  
  static const Color income = Color(0xFF4CAF50);
  static const Color expense = Color(0xFFF44336);
  static const Color neutral = Color(0xFF9E9E9E);
  static const Color appTitle = Colors.blue;
  static const Color boxColor = Colors.white;
  static const Color iconColor = Color(0xFF497F65);
  static const Color bgIconColor = Color(0xFF16A249);

  static const Color buttonColor = Color(0xFF497F65);
  static const Color authorColor = Color(0xFF497F65);
  static const Color categoryColor = Color(0xFF497F65);

  static const Color greyText = Color(0xFF808080);
  static const Color darkText = Color(0xFF242424);

  static const LinearGradient primaryGradient = LinearGradient(
    colors: [Color(0xFF497F65), Color(0xFF2D5A42)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
  
  static const LinearGradient darkPrimaryGradient = LinearGradient(
    colors: [Color(0xFF6FA887), Color(0xFF497F65)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
  
  static const Color lightShadow = Color(0x1A000000);
  static const Color darkShadow = Color(0x3AFFFFFF);
  static const Color boxShadow = Color.fromRGBO(158, 158, 158, 0.2);
}
