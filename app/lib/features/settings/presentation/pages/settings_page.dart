import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../../../../core/theme/theme_cubit.dart' as app_theme;
import '../../../../core/theme/language_cubit.dart';
import '../../../../core/constants/app_dimensions.dart';
import '../../../../shared/widgets/widgets.dart';

class SettingsPage extends StatelessWidget {
  const SettingsPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Settings'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(AppDimensions.paddingM),
        children: [
          const Text(
            'Appearance',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: AppDimensions.spaceM),
          _buildThemeSection(context),
          const SizedBox(height: AppDimensions.spaceL),
          const Text(
            'Language',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: AppDimensions.spaceM),
          _buildLanguageSection(context),
          const SizedBox(height: AppDimensions.spaceL),
          const Text(
            'About',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: AppDimensions.spaceM),
          _buildAboutSection(context),
        ],
      ),
    );
  }

  Widget _buildThemeSection(BuildContext context) {
    return CustomCard(
      child: Column(
        children: [
          BlocBuilder<app_theme.ThemeCubit, app_theme.ThemeMode>(
            builder: (context, themeMode) {
              return ListTile(
                leading: const Icon(Icons.brightness_6_outlined),
                title: const Text('Theme Mode'),
                subtitle: Text(_getThemeModeText(themeMode)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => _showThemeDialog(context),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildLanguageSection(BuildContext context) {
    return CustomCard(
      child: Column(
        children: [
          BlocBuilder<LanguageCubit, Locale>(
            builder: (context, locale) {
              return ListTile(
                leading: const Icon(Icons.language_outlined),
                title: const Text('Language'),
                subtitle: Text(_getLanguageText(locale)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => _showLanguageDialog(context),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildAboutSection(BuildContext context) {
    return CustomCard(
      child: Column(
        children: [
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: const Text('App Version'),
            subtitle: const Text('1.0.0'),
            onTap: () {},
          ),
          const Divider(height: 1),
          ListTile(
            leading: const Icon(Icons.help_outline),
            title: const Text('Help & Support'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
          const Divider(height: 1),
          ListTile(
            leading: const Icon(Icons.privacy_tip_outlined),
            title: const Text('Privacy Policy'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {},
          ),
        ],
      ),
    );
  }

  String _getThemeModeText(app_theme.ThemeMode themeMode) {
    switch (themeMode) {
      case app_theme.ThemeMode.light:
        return 'Light';
      case app_theme.ThemeMode.dark:
        return 'Dark';
      case app_theme.ThemeMode.system:
        return 'System';
    }
  }

  String _getLanguageText(Locale locale) {
    switch (locale.languageCode) {
      case 'en':
        return 'English';
      case 'vi':
        return 'Tiếng Việt';
      default:
        return 'English';
    }
  }

  void _showThemeDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Choose Theme'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: app_theme.ThemeMode.values.map((mode) {
            return BlocBuilder<app_theme.ThemeCubit, app_theme.ThemeMode>(
              builder: (context, currentMode) {
                return RadioListTile<app_theme.ThemeMode>(
                  title: Text(_getThemeModeText(mode)),
                  value: mode,
                  groupValue: currentMode,
                  onChanged: (value) {
                    if (value != null) {
                      context.read<app_theme.ThemeCubit>().changeTheme(value);
                      Navigator.of(context).pop();
                    }
                  },
                );
              },
            );
          }).toList(),
        ),
      ),
    );
  }

  void _showLanguageDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Choose Language'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: LanguageCubit.supportedLocales.map((locale) {
            return BlocBuilder<LanguageCubit, Locale>(
              builder: (context, currentLocale) {
                return RadioListTile<Locale>(
                  title: Text(_getLanguageText(locale)),
                  value: locale,
                  groupValue: currentLocale,
                  onChanged: (value) {
                    if (value != null) {
                      context.read<LanguageCubit>().changeLanguage(value);
                      Navigator.of(context).pop();
                    }
                  },
                );
              },
            );
          }).toList(),
        ),
      ),
    );
  }
}
