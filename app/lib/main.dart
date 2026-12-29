import 'package:flutter/material.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:app_links/app_links.dart';
import 'package:iwefarm/features/auth/presentation/widgets/set_password_prompt.dart';
import 'package:iwefarm/features/auth/presentation/pages/phone_register_page.dart';
import 'package:iwefarm/features/cart/presentation/pages/cart_page.dart';
import 'package:iwefarm/features/order/presentation/pages/order_success_page.dart';
import 'package:iwefarm/features/splash/presentation/pages/splash_screen.dart';
import 'package:iwefarm/core/services/app_content.dart';
import 'l10n/generated/app_localizations.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/theme_cubit.dart' as app_theme;
import 'core/theme/language_cubit.dart';
import 'features/pages.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'firebase_background_handler.dart';
import 'firebase_options.dart';
import 'package:http/http.dart' as http;
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:io' show Platform;
import 'core/core.dart' as core;
import 'core/global_keys.dart';
import 'package:iwefarm/features/dashboard/services/fcm_notification_service.dart';
import 'core/widgets/bottom_navigation.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/product_page.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/processed_product_page.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/free_tree_campaign_page.dart';
import 'package:iwefarm/features/dashboard/services/campaign_service.dart';
import 'package:iwefarm/core/widgets/biometric_lock_gate.dart';
import 'core/utils/message_utils.dart';
import 'core/widgets/force_update_gate.dart';

final FlutterLocalNotificationsPlugin flutterLocalNotificationsPlugin =
    FlutterLocalNotificationsPlugin();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);

  if (core.AppConfig.isProduction) {
    await FCMNotificationService().initialize();

    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
    const AndroidInitializationSettings initializationSettingsAndroid =
        AndroidInitializationSettings('@mipmap/sam_ngoc_linh_logo');

    const DarwinInitializationSettings initializationSettingsIOS =
        DarwinInitializationSettings(
          requestAlertPermission: true,
          requestBadgePermission: true,
          requestSoundPermission: true,
        );

    final InitializationSettings initializationSettings =
        InitializationSettings(
          android: initializationSettingsAndroid,
          iOS: initializationSettingsIOS,
        );

    await flutterLocalNotificationsPlugin.initialize(
      initializationSettings,
      onDidReceiveNotificationResponse: (payload) {
        if (payload.payload == null || payload.payload!.isEmpty) return;
        try {
          final decoded = jsonDecode(payload.payload!);
          if (decoded is Map) {
            FCMNotificationService.openMessageTarget(
              Map<String, dynamic>.from(decoded),
            );
          }
        } catch (e) {
          core.log('Invalid local notification payload: $e', 'error');
        }
      },
    );
  }
  await AppContent.loadFromCache();
  AppContent.refresh();

  runApp(MyApp());
}

class MyApp extends StatefulWidget {
  @override
  State<MyApp> createState() => _MyAppState();
}

class _MyAppState extends State<MyApp> {
  final FirebaseMessaging _messaging = FirebaseMessaging.instance;
  final AppLinks _appLinks = AppLinks();
  StreamSubscription<Uri>? _appLinkSubscription;

  @override
  void initState() {
    super.initState();
    _initAppLinks();
    if (core.AppConfig.isProduction) {
      requestPermission();
      configureListeners();
      getAndRegisterToken();
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      MessageUtils.initializeMessaging();
    });
  }

  @override
  void dispose() {
    _appLinkSubscription?.cancel();
    super.dispose();
  }

  Future<void> _initAppLinks() async {
    _appLinkSubscription = _appLinks.uriLinkStream.listen(
      _handleAppLink,
      onError: (error) => core.log('App link stream error: $error', 'error'),
    );

    try {
      final initialUri = await _appLinks.getInitialLink();
      if (initialUri != null) {
        _handleAppLink(initialUri);
      }
    } catch (error) {
      core.log('Initial app link error: $error', 'error');
    }
  }

  void _handleAppLink(Uri uri) {
    core.log('Received app link: $uri', 'debug');

    if (uri.scheme == 'iwefarm' && uri.host == 'register') {
      final ref =
          uri.queryParameters['ref'] ?? uri.queryParameters['referral_code'];
      WidgetsBinding.instance.addPostFrameCallback((_) {
        final navigator = rootNavigatorKey.currentState;
        if (navigator == null) return;
        navigator.push(
          MaterialPageRoute(
            builder: (_) => PhoneRegisterPage(initialReferralCode: ref),
          ),
        );
      });
      return;
    }

    final isOrderSuccessLink =
        uri.scheme == 'iwefarm' &&
        uri.host == 'orders' &&
        uri.pathSegments.length >= 2 &&
        uri.pathSegments[0] == 'success';

    if (!isOrderSuccessLink) return;

    final orderId = uri.pathSegments[1];
    if (orderId.isEmpty) return;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      final navigator = rootNavigatorKey.currentState;
      if (navigator == null) return;

      navigator.pushAndRemoveUntil(
        MaterialPageRoute(
          builder:
              (_) =>
                  OrderSuccessPage(orderId: orderId, autoPayOnPending: false),
        ),
        (_) => false,
      );
    });
  }

  void requestPermission() async {
    NotificationSettings settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );
    core.log(
      'User granted permission: ${settings.authorizationStatus}',
      'debug',
    );
  }

  void configureListeners() {
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      core.log('onMessage: ${message.notification?.title}', 'debug');
      showLocalNotification(message);
    });

    FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
      core.log('onMessageOpenedApp: ${message.data}', 'debug');
    });
  }

  void showLocalNotification(RemoteMessage message) async {
    RemoteNotification? notification = message.notification;
    if (notification != null) {
      final title = notification.title ?? message.data['title'] ?? '';
      final body =
          notification.body ??
          message.data['full_body'] ??
          message.data['body'] ??
          '';
      final AndroidNotificationDetails androidDetails =
          AndroidNotificationDetails(
            'default_channel',
            'Default',
            channelDescription: 'Default channel',
            importance: Importance.max,
            priority: Priority.high,
            styleInformation: BigTextStyleInformation(
              body,
              contentTitle: title,
              summaryText: title,
            ),
          );

      const DarwinNotificationDetails iosDetails = DarwinNotificationDetails(
        presentAlert: true,
        presentBadge: true,
        presentSound: true,
      );

      final NotificationDetails platformDetails = NotificationDetails(
        android: androidDetails,
        iOS: iosDetails,
      );

      await flutterLocalNotificationsPlugin.show(
        notification.hashCode,
        title,
        body,
        platformDetails,
        payload: jsonEncode(message.data),
      );
    }
  }

  void getAndRegisterToken() async {
    try {
      if (Platform.isIOS) {
        String? apnsToken = await _messaging.getAPNSToken();
        if (apnsToken == null) {
          await Future.delayed(const Duration(seconds: 3));
          apnsToken = await _messaging.getAPNSToken();
        }
        core.log(
          'APNS Token status: ${apnsToken != null ? 'Available' : 'Not available'}',
          'debug',
        );
        if (apnsToken == null) {
          core.log(
            'Skip FCM token registration until APNS token is available',
            'warning',
          );
          return;
        }
      }

      String? token = await _messaging.getToken();
      core.log('FCM token: $token', 'debug');
      if (token != null) {
        await registerTokenToBackend(token);
      }

      FirebaseMessaging.instance.onTokenRefresh.listen((newToken) {
        registerTokenToBackend(newToken);
      });
    } catch (e) {
      core.log('Token error: $e', 'error');
    }
  }

  Future<void> registerTokenToBackend(String token) async {
    final uri = Uri.parse(core.ApiEndpoints.fcm);
    final headers = await core.ApiEndpoints.authHeaders();
    core.logApiDebug('POST', uri.toString(), headers, null);
    final response = await http.post(
      uri,
      headers: headers,
      body: jsonEncode({
        'fcm_token': token,
        'language': LanguageCubit.currentLanguageCode,
      }),
    );
    if (response.statusCode == 200 || response.statusCode == 201) {
      core.log('Token registered on backend', 'debug');
    } else {
      core.log(
        'Register token failed: ${response.statusCode} ${response.body}',
        'error',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return MultiBlocProvider(
      providers: [
        BlocProvider(create: (_) => app_theme.ThemeCubit()),
        BlocProvider(create: (_) => LanguageCubit()),
      ],
      child: BlocBuilder<LanguageCubit, Locale>(
        builder: (context, locale) {
          return BlocBuilder<app_theme.ThemeCubit, app_theme.ThemeMode>(
            builder: (context, themeMode) {
              return MaterialApp(
                navigatorKey: rootNavigatorKey,
                scaffoldMessengerKey: rootScaffoldMessengerKey,
                title: 'Sâm Ngọc Linh',

                localizationsDelegates: const [
                  AppLocalizations.delegate,
                  GlobalMaterialLocalizations.delegate,
                  GlobalWidgetsLocalizations.delegate,
                  GlobalCupertinoLocalizations.delegate,
                ],
                supportedLocales: LanguageCubit.supportedLocales,
                locale: locale,

                theme: AppTheme.lightTheme,
                darkTheme: AppTheme.darkTheme,
                themeMode: _getThemeMode(themeMode),

                home: const ForceUpdateGate(
                  child: BiometricLockGate(child: SplashScreen()),
                ),
                routes: {
                  '/splash': (context) => const SplashScreen(),
                  '/main': (context) => const MainScreen(),
                  '/onboarding': (context) => const OnBoardingPage(),
                  '/login': (context) => const LoginPage(),
                  '/register': (context) => const RegisterPage(),
                  '/phone_register': (context) => const PhoneRegisterPage(),
                  '/phone_login': (context) => const PhoneLoginPage(),
                  '/settings': (context) => const SettingsPage(),
                  '/home': (context) => const MainScreen(),
                  '/messages': (context) => const ConversationsPage(),
                  '/bookings': (context) => const BookingsPage(),
                  '/ai-chat': (context) => const AIChatPage(),
                  '/home_with_index': (context) {
                    final args = ModalRoute.of(context)?.settings.arguments;
                    final index = args is int ? args : 0;
                    return MainScreen(initialIndex: index);
                  },
                  '/auth': (context) => const AuthPage(),
                  '/cart': (context) => const CartPage(),
                },

                debugShowCheckedModeBanner: false,

                builder:
                    (context, child) => RefreshConfiguration(
                      footerBuilder:
                          () => CustomFooter(
                            builder:
                                (ctx, mode) =>
                                    mode == LoadStatus.loading
                                        ? const Center(
                                          child: Padding(
                                            padding: EdgeInsets.all(12),
                                            child: SizedBox(
                                              height: 22,
                                              width: 22,
                                              child: CircularProgressIndicator(
                                                strokeWidth: 2,
                                              ),
                                            ),
                                          ),
                                        )
                                        : const SizedBox.shrink(),
                          ),
                      child: child ?? const SizedBox.shrink(),
                    ),
              );
            },
          );
        },
      ),
    );
  }

  ThemeMode _getThemeMode(app_theme.ThemeMode themeMode) {
    switch (themeMode) {
      case app_theme.ThemeMode.light:
        return ThemeMode.light;
      case app_theme.ThemeMode.dark:
        return ThemeMode.dark;
      case app_theme.ThemeMode.system:
        return ThemeMode.system;
    }
  }
}

class MainScreen extends StatefulWidget {
  final int initialIndex;
  const MainScreen({super.key, this.initialIndex = 0});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  late int _currentIndex;
  late List<Widget> _pages;
  late List<Widget> _icons;
  bool _showCampaignTab = false;
  bool _showAiChatFab = true;

  @override
  void initState() {
    super.initState();

    final initial = widget.initialIndex;
    if (initial < 0 || initial >= 4) {
      _currentIndex = 0;
    } else {
      _currentIndex = initial;
    }

    _rebuildNavigationItems();
    _updateIcons();
    _loadCampaignTabState();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) SetPasswordPromptHelper.maybeShow(context);
    });

  }

  void _rebuildNavigationItems() {
    _pages = [
      const DashboardPage(),
      const ProductPage(),
      const ProcessedProductPage(),
      if (_showCampaignTab) const FreeTreeCampaignPage(),
      ProfileScreen(),
    ];

    if (_currentIndex >= _pages.length) {
      _currentIndex = _pages.length - 1;
    }
  }

  List<String> _navLabels(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    return [
      l.navHome,
      l.navGrowGinseng,
      l.navStore,
      if (_showCampaignTab) l.navPromotion,
      l.navAccount,
    ];
  }

  Future<void> _loadCampaignTabState() async {
    try {
      final campaign =
          await CampaignService.fetchFirstVerifiedFreeTreeCampaign();
      final shouldShow =
          campaign != null &&
          (campaign.hasAvailableRewards || campaign.remainingCount > 0);
      if (!mounted || shouldShow == _showCampaignTab) return;
      setState(() {
        final wasOnProfile = !_showCampaignTab && _currentIndex == 3;
        _showCampaignTab = shouldShow;
        if (shouldShow && wasOnProfile) {
          _currentIndex = 4;
        }
        _rebuildNavigationItems();
        _updateIcons();
      });
    } catch (e) {
      core.log('Failed to load campaign menu state: $e', 'error');
    }
  }

  void _updateIcons() {
    _icons = [
      Icon(
        Icons.home_outlined,
        color: _currentIndex == 0 ? Colors.white : Colors.grey.shade700,
      ),
      SvgPicture.asset(
        'assets/icons/trongSam.svg',
        color: _currentIndex == 1 ? Colors.white : Colors.grey.shade700,
        width: 30,
        height: 30,
      ),
      Icon(
        Icons.store_outlined,
        color: _currentIndex == 2 ? Colors.white : Colors.grey.shade700,
      ),
      if (_showCampaignTab)
        Icon(
          Icons.card_giftcard_rounded,
          color: _currentIndex == 3 ? Colors.white : Colors.grey.shade700,
        ),
      SvgPicture.asset(
        'assets/icons/profile.svg',
        color:
            _currentIndex == (_showCampaignTab ? 4 : 3)
                ? Colors.white
                : Colors.grey.shade700,
        width: 20,
        height: 20,
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    _rebuildNavigationItems();
    _updateIcons();

    return Scaffold(
      body: IndexedStack(index: _currentIndex, children: _pages),
      floatingActionButton: _showAiChatFab ? _buildSupportFab(context) : null,
      bottomNavigationBar: BottomNavigation(
        currentIndex: _currentIndex,
        onTap: _onNavigationTap,
        labels: _navLabels(context),
        icons: _icons,
      ),
    );
  }

  Widget _buildSupportFab(BuildContext context) {
    return SizedBox(
      width: 72,
      height: 72,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned(
            right: 0,
            bottom: 0,
            child: FloatingActionButton(
              heroTag: 'ai-chat-fab',
              onPressed:
                  () => showModalBottomSheet<void>(
                    context: context,
                    showDragHandle: true,
                    builder:
                        (sheetContext) => SafeArea(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              ListTile(
                                leading: const Icon(
                                  Icons.support_agent_rounded,
                                ),
                                title: const Text('Chat với CSKH'),
                                subtitle: const Text(
                                  'Mở cuộc hội thoại với bộ phận hỗ trợ',
                                ),
                                onTap: () {
                                  Navigator.pop(sheetContext);
                                  Navigator.pushNamed(context, '/messages');
                                },
                              ),
                              ListTile(
                                leading: const Icon(Icons.smart_toy_outlined),
                                title: Text(
                                  AppLocalizations.of(context)!.aiChatPageTitle,
                                ),
                                subtitle: const Text(
                                  'Hỏi nhanh trợ lý iWE FARM',
                                ),
                                onTap: () {
                                  Navigator.pop(sheetContext);
                                  Navigator.pushNamed(context, '/ai-chat');
                                },
                              ),
                            ],
                          ),
                        ),
                  ),
              backgroundColor: const Color(0xFF4D785E),
              foregroundColor: Colors.white,
              tooltip: 'Hỗ trợ',
              child: const Icon(Icons.support_agent_rounded, size: 30),
            ),
          ),
          Positioned(
            right: -4,
            top: -4,
            child: Material(
              color: Colors.white,
              shape: const CircleBorder(),
              elevation: 3,
              child: InkWell(
                customBorder: const CircleBorder(),
                onTap: () {
                  setState(() => _showAiChatFab = false);
                },
                child: const SizedBox(
                  width: 26,
                  height: 26,
                  child: Icon(
                    Icons.close_rounded,
                    size: 18,
                    color: Color(0xFF4D785E),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _onNavigationTap(int index) {
    if (_currentIndex != index) {
      setState(() => _currentIndex = index);
    }
  }
}
