import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../constants/app_strings.dart';

enum ThemeMode { light, dark, system }

class ThemeCubit extends Cubit<ThemeMode> {
  ThemeCubit() : super(ThemeMode.system) {
    _loadTheme();
  }

  void _loadTheme() async {
    final prefs = await SharedPreferences.getInstance();
    final themeIndex = prefs.getInt(AppStrings.keyThemeMode) ?? 0;
    emit(ThemeMode.values[themeIndex]);
  }

  void changeTheme(ThemeMode themeMode) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(AppStrings.keyThemeMode, themeMode.index);
    emit(themeMode);
  }

  void toggleTheme() {
    switch (state) {
      case ThemeMode.light:
        changeTheme(ThemeMode.dark);
        break;
      case ThemeMode.dark:
        changeTheme(ThemeMode.light);
        break;
      case ThemeMode.system:
        changeTheme(ThemeMode.light);
        break;
    }
  }
}
