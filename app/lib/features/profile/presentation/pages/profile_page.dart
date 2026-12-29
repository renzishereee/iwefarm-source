import 'package:flutter/material.dart';
import 'package:iwefarm/core/core.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'asset_page.dart';
import 'package:iwefarm/features/profile/services/profile_service.dart';
import 'package:iwefarm/features/profile/models/user_profile.dart';
import 'package:iwefarm/features/auth/services/auth_service.dart';
import 'package:iwefarm/features/plants/presentation/pages/plant_age_list_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';
import 'personal_info_page.dart';
import 'change_password_page.dart';
import 'package:iwefarm/features/profile/presentation/widgets/referral_input_dialog.dart';
import 'package:iwefarm/features/order/presentation/pages/orders_screen.dart';
import 'package:iwefarm/features/pin/presentation/pages/pin_page.dart';
import 'package:iwefarm/features/profile/presentation/pages/banking_page.dart';
import 'package:iwefarm/features/profile/presentation/pages/document_page.dart';
import 'package:iwefarm/features/settings/presentation/pages/terms_of_usage_page.dart';
import 'package:iwefarm/features/settings/presentation/pages/policy_page.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_shell_page.dart';
import 'package:iwefarm/features/profile/presentation/pages/downline_users_page.dart';
import 'package:iwefarm/features/settings/services/settings_service.dart';
import 'package:iwefarm/features/settings/models/setting.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:iwefarm/core/theme/language_cubit.dart';
import 'package:iwefarm/features/settings/presentation/pages/security_settings_page.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _isLoggedIn = false;
  SettingsResponse? _settings;
  final GlobalKey<RefreshIndicatorState> _refreshIndicatorKey =
      GlobalKey<RefreshIndicatorState>();

  @override
  void initState() {
    super.initState();
    _checkAuthStatus();
    _fetchSettings();
  }

  Future<void> _fetchSettings() async {
    try {
      final settings = await SettingsService.fetchPublicSettings();
      if (mounted) {
        setState(() {
          _settings = settings;
        });
      }
    } catch (e) {
      log('Failed to fetch settings: $e', 'error');
    }
  }

  Future<void> _checkAuthStatus() async {
    final prefs = await SharedPreferences.getInstance();
    final accessToken = prefs.getString('access_token') ?? '';

    setState(() {
      _isLoggedIn = accessToken.isNotEmpty;
    });
  }

  Future<UserProfile?> _fetchProfile() async {
    final result = await ProfileService.fetchMyProfile();

    final prefs = await SharedPreferences.getInstance();
    final accessToken = prefs.getString('access_token') ?? '';

    if (accessToken.isEmpty && mounted) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          Navigator.of(
            context,
          ).pushNamedAndRemoveUntil('/home', (route) => false);
        }
      });
      return null;
    }

    return result;
  }

  Future<void> _refreshProfile() async {
    await _checkAuthStatus();

    await _fetchSettings();

    if (mounted) {
      setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey[100],
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.profilePageTitle,
        showBackButton: false,
        showNotification: true,
        showCart: true,
      ),
      body: _isLoggedIn ? _buildLoggedInProfile() : _buildLoginRequired(),
    );
  }

  Widget _buildLoginRequired() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.person_outline, size: 80, color: Colors.grey[400]),
          const SizedBox(height: 16),
          Text(
            AppLocalizations.of(context)!.profilePageLoginToViewProfile,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w600,
              color: Colors.grey[700],
            ),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.profilePageLoginRequiredDescription,
            style: TextStyle(fontSize: 14, color: Colors.grey[600]),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: () => Navigator.of(context).pushNamed('/auth'),
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF4CAF50),
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            child: Text(AppLocalizations.of(context)!.profilePageLoginNow),
          ),
        ],
      ),
    );
  }

  Widget _buildLoggedInProfile() {
    return FutureBuilder(
      future: _fetchProfile(),
      builder: (context, asyncSnapshot) {
        final fullName = asyncSnapshot.data?.fullName ?? 'Loading...';
        final avatarUrl =
            asyncSnapshot.data?.avatarUrl ?? AppStrings.avatarDefaultUrl;
        final rank = asyncSnapshot.data?.rank ?? 'Loading...';
        final rankColor = asyncSnapshot.data?.rankColor ?? Colors.grey[300];

        return RefreshIndicator(
          key: _refreshIndicatorKey,
          onRefresh: _refreshProfile,
          color: const Color(0xFF4D785E),
          backgroundColor: Colors.white,
          strokeWidth: 2.5,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            child: Column(
              children: [
                const SizedBox(height: 40),
                _buildProfileHeader(
                  fullName: fullName,
                  avatarUrl: avatarUrl,
                  rank: rank,
                  rankColor: rankColor,
                  rankLevel: asyncSnapshot.data?.rankLevel,
                ),
                const SizedBox(height: 30),
                _buildMenuList(context),
                const SizedBox(height: 50),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildProfileHeader({
    Color? rankColor,
    String fullName = 'Loading...',
    String avatarUrl = AppStrings.avatarDefaultUrl,
    String rank = 'Loading...',
    int? rankLevel,
  }) {
    return Column(
      children: [
        Stack(
          children: [
            Container(
              width: 120,
              height: 120,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.grey[300],
                image:
                    avatarUrl.isNotEmpty
                        ? DecorationImage(
                          image: NetworkImage(avatarUrl),
                          fit: BoxFit.cover,
                        )
                        : null,
              ),
              child:
                  avatarUrl.isEmpty
                      ? const Icon(
                        Icons.person,
                        size: 56,
                        color: Colors.white70,
                      )
                      : null,
            ),
          ],
        ),
        const SizedBox(height: 10),
        Text(
          fullName,
          style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 4),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(
                color: rankColor ?? Colors.grey[600],
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                rank,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color:
                      (rankColor ?? Colors.grey.shade600).computeLuminance() >
                              0.5
                          ? Colors.black
                          : Colors.white,
                ),
              ),
            ),
            if (rankLevel != null) ...[
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                child: Text(
                  AppLocalizations.of(context)!.downlineUsersPageLevelBadge(rankLevel),
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: Colors.grey[800],
                  ),
                ),
              ),
            ],
          ],
        ),
      ],
    );
  }

  Widget _buildMenuList(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Column(
        children: [
          _buildSectionTitle(AppLocalizations.of(context)!.profilePageSectionAssets),
          _buildMenuItem(
            context: context,
            iconWidget: Transform.flip(
              child: SvgPicture.asset(
                'assets/icons/wallet.svg',
                width: 26,
                height: 26,
                color: AppColors.iconColor,
              ),
            ),
            title: AppLocalizations.of(context)!.profilePagePointsWallet,
            subtitle: AppLocalizations.of(context)!.profilePagePointsWalletSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => AssetScreen()),
              );
            },
          ),
          _buildMenuItem(
            context: context,
            iconWidget: Transform.flip(
              child: SvgPicture.asset(
                'assets/icons/lightLeaf.svg',
                width: 26,
                height: 26,
                color: AppColors.iconColor,
              ),
            ),
            title: AppLocalizations.of(context)!.profilePagePlants,
            subtitle: AppLocalizations.of(context)!.profilePagePlantsSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => const PlantAgeListScreen(),
                ),
              );
            },
          ),

          _buildSectionTitle(AppLocalizations.of(context)!.profilePageSectionAccount),
          _buildMenuItem(
            context: context,
            iconWidget: SvgPicture.asset(
              'assets/icons/profile.svg',
              width: 26,
              height: 26,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePagePersonalInfo,
            subtitle: AppLocalizations.of(context)!.profilePagePersonalInfoSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => const PersonalInfoPage(),
                ),
              );
            },
          ),
          _buildMenuItem(
            context: context,
            iconWidget: SvgPicture.asset(
              'assets/icons/lock.svg',
              width: 26,
              height: 26,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePageChangePassword,
            subtitle: AppLocalizations.of(context)!.profilePageChangePasswordSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => const ChangePasswordPage(),
                ),
              );
            },
          ),
          _buildMenuItem(
            context: context,
            iconWidget: Icon(
              Icons.group_add_outlined,
              size: 30,
              color: AppColors.iconColor,
            ),
            title: 'Người giới thiệu',
            subtitle: 'Bổ sung mã giới thiệu nếu quên khi đăng ký',
            onTap: () => ReferralHelper.open(context),
          ),
          _buildMenuItem(
            context: context,
            iconWidget: Icon(
              Icons.account_balance,
              size: 35,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePageBankAccount,
            subtitle: AppLocalizations.of(context)!.profilePageBankAccountSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const BankingPage()),
              );
            },
          ),
          _buildMenuItem(
            context: context,
            iconWidget: Icon(
              Icons.credit_card,
              size: 35,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePageIdDocuments,
            subtitle: AppLocalizations.of(context)!.profilePageIdDocumentsSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const DocumentPage()),
              );
            },
          ),
          _buildMenuItem(
            context: context,
            iconWidget: Icon(
              Icons.receipt_long,
              size: 35,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePageOrders,
            subtitle: AppLocalizations.of(context)!.profilePageOrdersSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const OrdersScreen()),
              );
            },
          ),

          _buildSectionTitle(AppLocalizations.of(context)!.profilePageSectionCommunity),
          if (_settings?.boolValue('trading_page', defaultValue: false) == true)
            _buildMenuItem(
              context: context,
              iconWidget: Icon(
                Icons.swap_horiz,
                size: 35,
                color: AppColors.iconColor,
              ),
              title: AppLocalizations.of(context)!.profilePageConsignment,
              subtitle: AppLocalizations.of(context)!.profilePageConsignmentSubtitle,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => const TradingShellPage(),
                  ),
                );
              },
            ),
          _buildMenuItem(
            context: context,
            iconWidget: Icon(Icons.group, size: 35, color: AppColors.iconColor),
            title: AppLocalizations.of(context)!.profilePageInvitedFriends,
            subtitle: AppLocalizations.of(context)!.profilePageInvitedFriendsSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => const DownlineUsersPage(),
                ),
              );
            },
          ),

          _buildSectionTitle(AppLocalizations.of(context)!.profilePageSectionSecurity),
          _buildMenuItem(
            context: context,
            iconWidget: SvgPicture.asset(
              'assets/icons/lock.svg',
              width: 26,
              height: 26,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePageSetupPin,
            subtitle: AppLocalizations.of(context)!.profilePageSetupPinSubtitle,
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const SecuritySettingsPage()),
              );
            },
          ),
          _buildSectionTitle(AppLocalizations.of(context)!.profilePageSectionPolicySupport),
          _buildMenuItem(
            context: context,
            iconWidget: SvgPicture.asset(
              'assets/icons/generalSetting.svg',
              width: 26,
              height: 26,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePageTermsOfUse,
            subtitle: AppLocalizations.of(context)!.profilePageTermsOfUseSubtitle,
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (context) => const TermsOfUsagePage(),
                ),
              );
            },
          ),

          _buildMenuItem(
            context: context,
            iconWidget: Icon(
              Icons.privacy_tip,
              size: 35,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.profilePagePrivacyPolicy,
            subtitle: AppLocalizations.of(context)!.profilePagePrivacyPolicySubtitle,
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (context) => const PrivacyPolicyPage(),
                ),
              );
            },
          ),

          _buildMenuItem(
            context: context,
            iconWidget: Icon(
              Icons.language,
              size: 35,
              color: AppColors.iconColor,
            ),
            title: AppLocalizations.of(context)!.language,
            subtitle:
                context.watch<LanguageCubit>().state.languageCode == 'en'
                    ? AppLocalizations.of(context)!.english
                    : AppLocalizations.of(context)!.vietnamese,
            onTap: () => _showLanguageDialog(context),
          ),
          const SizedBox(height: 20),
          _buildLogoutButton(context),

          const SizedBox(height: 12),
          const SizedBox(height: 12),
          _buildSectionTitle(AppLocalizations.of(context)!.profilePageSectionDangerZone, color: Colors.redAccent),
          Padding(
            padding: const EdgeInsets.only(bottom: 20),
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(15),
                boxShadow: [
                  BoxShadow(
                    color: Colors.grey.withOpacity(0.1),
                    spreadRadius: 1,
                    blurRadius: 5,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                leading: SvgPicture.asset(
                  'assets/icons/lock.svg',
                  width: 24,
                  height: 24,
                  color: Colors.redAccent,
                ),
                title: Text(
                  AppLocalizations.of(context)!.profilePageDeleteAccount,
                  style: TextStyle(
                    fontWeight: FontWeight.w500,
                    color: Colors.redAccent,
                  ),
                ),
                subtitle: Text(
                  AppLocalizations.of(context)!.profilePageDeleteAccountSubtitle,
                  style: TextStyle(color: Colors.grey[600]),
                ),
                trailing: const Icon(
                  Icons.delete_forever,
                  size: 20,
                  color: Colors.redAccent,
                ),
                onTap: () async {
                  final shouldDelete = await showDialog<bool>(
                    context: context,
                    barrierDismissible: false,
                    builder: (context) {
                      final TextEditingController ctrl =
                          TextEditingController();
                      return StatefulBuilder(
                        builder: (context, setState) {
                          final input = ctrl.text.trim().toLowerCase();
                          final enabled =
                              input == 'đồng ý' ||
                              input == 'dong y' ||
                              input == 'dongy' ||
                              input == 'Đồng ý' ||
                              input == 'Dong y';
                          return AlertDialog(
                            insetPadding: const EdgeInsets.symmetric(
                              horizontal: 16,
                              vertical: 24,
                            ),
                            title: Text(
                              AppLocalizations.of(context)!.profilePageDeleteAccount,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            content: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 420),
                              child: SingleChildScrollView(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      AppLocalizations.of(context)!.profilePageDeleteAccountConfirmInstruction,
                                    ),
                                    const SizedBox(height: 12),
                                    TextField(
                                      controller: ctrl,
                                      autofocus: true,
                                      decoration: InputDecoration(
                                        hintText: AppLocalizations.of(context)!.profilePageDeleteAccountConfirmHint,
                                      ),
                                      onChanged: (_) => setState(() {}),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            actionsPadding: const EdgeInsets.fromLTRB(
                              24,
                              0,
                              24,
                              20,
                            ),
                            actions: [
                              OverflowBar(
                                spacing: 8,
                                overflowSpacing: 8,
                                children: [
                                  TextButton(
                                    onPressed:
                                        () => Navigator.of(context).pop(false),
                                    child: Text(AppLocalizations.of(context)!.profilePageCancel),
                                  ),
                                  TextButton(
                                    onPressed:
                                        enabled
                                            ? () =>
                                                Navigator.of(context).pop(true)
                                            : null,
                                    child: Text(
                                      AppLocalizations.of(context)!.profilePageDelete,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color:
                                            enabled
                                                ? Colors.redAccent
                                                : Colors.grey,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          );
                        },
                      );
                    },
                  );

                  if (shouldDelete != true) return;
                  if (!context.mounted) return;

                  showDialog(
                    context: context,
                    barrierDismissible: false,
                    builder:
                        (context) =>
                            const Center(child: CircularProgressIndicator()),
                  );

                  final success = await ProfileService.deleteAccount();
                  if (!context.mounted) return;

                  Navigator.of(context).pop();

                  if (success) {
                    await AuthService.logout();
                    if (!context.mounted) return;
                    Navigator.of(
                      context,
                    ).pushNamedAndRemoveUntil('/auth', (route) => false);
                  } else {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(
                          AppLocalizations.of(context)!.profilePageDeleteAccountFailed,
                        ),
                      ),
                    );
                  }
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionTitle(String title, {Color color = Colors.black87}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8.0, top: 12.0, left: 4.0),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Text(
          title,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: color,
          ),
        ),
      ),
    );
  }

  void _showLanguageDialog(BuildContext context) {
    showDialog(
      context: context,
      builder:
          (dialogContext) => AlertDialog(
            title: Text(AppLocalizations.of(context)!.language),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children:
                  LanguageCubit.supportedLocales.map((locale) {
                    return BlocBuilder<LanguageCubit, Locale>(
                      builder: (ctx, currentLocale) {
                        return RadioListTile<Locale>(
                          title: Text(
                            locale.languageCode == 'en'
                                ? AppLocalizations.of(context)!.english
                                : AppLocalizations.of(context)!.vietnamese,
                          ),
                          value: locale,
                          groupValue: currentLocale,
                          onChanged: (value) {
                            if (value != null) {
                              ctx.read<LanguageCubit>().changeLanguage(value);
                              Navigator.of(dialogContext).pop();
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

  Widget _buildMenuItem({
    required BuildContext context,
    required Widget iconWidget,
    required String title,
    required String subtitle,
    VoidCallback? onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(15),
          boxShadow: [
            BoxShadow(
              color: Colors.grey.withOpacity(0.1),
              spreadRadius: 1,
              blurRadius: 5,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: ListTile(
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 8,
          ),
          leading: Container(
            width: 49,
            height: 49,
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.grey[200],
              borderRadius: BorderRadius.circular(10),
            ),
            child: iconWidget,
          ),
          title: Text(
            title,
            style: const TextStyle(fontWeight: FontWeight.w500),
          ),
          subtitle: Text(subtitle, style: TextStyle(color: Colors.grey[600])),
          trailing: const Icon(
            Icons.arrow_forward_ios,
            size: 16,
            color: Colors.grey,
          ),
          onTap: onTap,
        ),
      ),
    );
  }

  Widget _buildLogoutButton(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 20, bottom: 20),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(15),
          boxShadow: [
            BoxShadow(
              color: Colors.grey.withOpacity(0.1),
              spreadRadius: 1,
              blurRadius: 5,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: ListTile(
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 8,
          ),
          leading: SvgPicture.asset(
            'assets/icons/logout.svg',
            width: 24,
            height: 24,
            color: AppColors.iconColor,
          ),
          title: Text(
            AppLocalizations.of(context)!.profilePageLogout,
            style: const TextStyle(fontWeight: FontWeight.w500),
          ),
          trailing: const Icon(
            Icons.arrow_forward_ios,
            size: 16,
            color: Colors.grey,
          ),
          onTap: () async {
            final confirm = await showDialog<bool>(
              context: context,
              builder:
                  (context) => AlertDialog(
                    insetPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 24,
                    ),
                    title: Text(
                      AppLocalizations.of(context)!.profilePageLogoutDialogTitle,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    content: ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: 420),
                      child: Text(AppLocalizations.of(context)!.profilePageLogoutConfirm),
                    ),
                    actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
                    actions: [
                      OverflowBar(
                        spacing: 8,
                        overflowSpacing: 8,
                        children: [
                          TextButton(
                            onPressed: () => Navigator.of(context).pop(false),
                            child: Text(AppLocalizations.of(context)!.profilePageCancel),
                          ),
                          TextButton(
                            onPressed: () => Navigator.of(context).pop(true),
                            child: Text(
                              AppLocalizations.of(context)!.profilePageLogoutDialogTitle,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
            );

            if (confirm != true) return;

            try {
              await AuthService.logout();

              if (context.mounted) {
                Navigator.of(
                  context,
                ).pushNamedAndRemoveUntil('/auth', (route) => false);
              }
            } catch (e) {
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(AppLocalizations.of(context)!.profilePageLogoutFailed(e.toString()))),
                );
              }
            }
          },
        ),
      ),
    );
  }
}
