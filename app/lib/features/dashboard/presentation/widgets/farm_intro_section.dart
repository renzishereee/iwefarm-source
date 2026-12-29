import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/features/settings/models/setting.dart';

class FarmIntroSection extends StatefulWidget {
  const FarmIntroSection({Key? key}) : super(key: key);

  @override
  State<FarmIntroSection> createState() => _FarmIntroSectionState();
}

class _FarmIntroSectionState extends State<FarmIntroSection> {
  SettingsResponse? _settings;
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    try {
      setState(() {
        _isLoading = true;
        _error = null;
      });

      final settings = await SettingsService.fetchPublicSettings();
      setState(() {
        _settings = settings;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _isLoading = false;
      });
      log('Error loading settings: $e', 'error');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const SizedBox(
        height: 200,
        child: Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null) {
      return Container(
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: AppColors.lightBackground,
          borderRadius: BorderRadius.circular(16),
        ),
        child: Center(
          child: Text(
            AppLocalizations.of(context)!.farmIntroSectionLoadError,
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.grey),
          ),
        ),
      );
    }

    String pick(String key, String fallback) {
      final v = _settings?.localizedValueOf(key) ?? '';
      return v.trim().isNotEmpty ? v : fallback;
    }

    final siteName = pick('site_name', AppStrings.appName);
    final introductionText = pick(
      'home_hero_description',
      pick(
        'introduction_on_the_app',
        AppLocalizations.of(context)!.farmIntroSectionIntroFallback,
      ),
    );

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: AppColors.lightBackground,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          SizedBox(
            height: 168,
            child: Center(
              child: Image.asset(
                'assets/images/ginseng-plant-transparent.png',
                width: 120,
                height: 160,
                fit: BoxFit.contain,
              ),
            ),
          ),

          const SizedBox(height: 16),

          Text(
            siteName,
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Color(0xFF00A651),
            ),
          ),

          const SizedBox(height: 12),

          Text(
            introductionText,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 14,
              color: Colors.black87,
              height: 1.5,
            ),
          ),

          const SizedBox(height: 24),

          Row(
            children: [
              Expanded(
                child: _buildStatItem(
                  icon: Icons.calendar_today,
                  value: _settings?.localizedValueOf('stat1') ?? '15+',
                  label:
                      _settings?.localizedDescriptionOf('stat1') ??
                      AppLocalizations.of(
                        context,
                      )!.farmIntroSectionStatYearsExperience,
                  color: const Color(0xFF00A651),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: _buildStatItem(
                  icon: Icons.eco,
                  value: _settings?.localizedValueOf('stat2') ?? '50+',
                  label:
                      _settings?.localizedDescriptionOf('stat2') ??
                      AppLocalizations.of(context)!.farmIntroSectionStatGardens,
                  color: const Color(0xFF00A651),
                ),
              ),
            ],
          ),

          const SizedBox(height: 16),

          Row(
            children: [
              Expanded(
                child: _buildStatItem(
                  icon: Icons.people,
                  value: _settings?.localizedValueOf('stat3') ?? '10,000+',
                  label:
                      _settings?.localizedDescriptionOf('stat3') ??
                      AppLocalizations.of(
                        context,
                      )!.farmIntroSectionStatHappyCustomers,
                  color: const Color(0xFF00A651),
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: _buildStatItem(
                  icon: Icons.grass,
                  value: _settings?.localizedValueOf('stat4') ?? '100+',
                  label:
                      _settings?.localizedDescriptionOf('stat4') ??
                      AppLocalizations.of(
                        context,
                      )!.farmIntroSectionStatRareVarieties,
                  color: const Color(0xFF00A651),
                ),
              ),
            ],
          ),

          const SizedBox(height: 24),

        ],
      ),
    );
  }

  Widget _buildStatItem({
    required IconData icon,
    required String value,
    required String label,
    required Color color,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withOpacity(0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withOpacity(0.2), width: 1),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
            child: Icon(icon, color: Colors.white, size: 24),
          ),
          const SizedBox(height: 8),
          Text(
            value,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: color,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            label,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 12,
              color: Colors.black54,
              height: 1.2,
            ),
          ),
        ],
      ),
    );
  }
}
