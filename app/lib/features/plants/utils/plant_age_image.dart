import 'package:iwefarm/core/core.dart';

String plantAgeImageAsset(int age) {
  final clamped = age < 1 ? 1 : (age > 5 ? 5 : age);
  final en = LanguageCubit.currentLanguageCode == 'en' ? '_en' : '';
  return 'assets/images/sam${clamped}tuoi$en.png';
}
