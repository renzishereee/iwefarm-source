import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'app_colors.dart';


class AppTextStyle {
  AppTextStyle._();

  static const String fontFamily = 'Kumbh Sans';

  static TextStyle kumbhSans({
    double fontSize = 14,
    FontWeight fontWeight = FontWeight.w400,
    Color color = Colors.black,
    double height = 1.5,
    double letterSpacing = 0,
  }) {
    return GoogleFonts.kumbhSans(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      height: height,
      letterSpacing: letterSpacing,
    );
  }

  static final TextStyle content = GoogleFonts.kumbhSans(
    fontSize: 15,
    height: 1.6,
    fontWeight: FontWeight.w300,
    color: AppColors.greyText,
    letterSpacing: 0,
  );

  static final TextStyle heading = GoogleFonts.kumbhSans(
    fontSize: 20,
    fontWeight: FontWeight.w600,
    color: AppColors.darkText,
    height: 1.3,
    letterSpacing: 0
  );

  static final TextStyle category = GoogleFonts.kumbhSans(
    fontSize: 12,
    fontWeight: FontWeight.w500,
    color: AppColors.categoryColor,
    height: 1.8333,
    letterSpacing: 0
  );

  static final TextStyle author = GoogleFonts.kumbhSans(
    fontSize: 12,
    fontWeight: FontWeight.w500,
    color: AppColors.categoryColor,
    height: 1.8333,
    letterSpacing: 0
  );

}