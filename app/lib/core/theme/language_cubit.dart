import 'dart:ui';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/app_strings.dart';
import '../network/api_client.dart';

class LanguageCubit extends Cubit<Locale> {
  LanguageCubit() : super(const Locale('vi')) {
    _loadLanguage();
  }

  static const List<Locale> supportedLocales = [
    Locale('en'),
    Locale('vi'),
  ];

  static String currentLanguageCode = 'vi';

  void _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    final languageCode = prefs.getString(AppStrings.keyLanguage) ?? 'vi';
    currentLanguageCode = languageCode;
    emit(Locale(languageCode));
  }

  void changeLanguage(Locale locale) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(AppStrings.keyLanguage, locale.languageCode);
    currentLanguageCode = locale.languageCode;
    emit(locale);
    _syncLanguageToServer(locale.languageCode);
  }

  Future<void> _syncLanguageToServer(String lang) async {
    try {
      await ApiClient.post(
        '/user/language',
        authenticated: true,
        body: {'language': lang},
      );
    } catch (_) {
    }
  }

  void toggleLanguage() {
    final newLanguage = state.languageCode == 'en' 
        ? const Locale('vi') 
        : const Locale('en');
    changeLanguage(newLanguage);
  }
}
