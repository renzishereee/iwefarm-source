import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/auth/services/auth_service.dart';
import 'package:iwefarm/features/dashboard/services/notification_service.dart';
import 'package:iwefarm/features/dashboard/presentation/pages/notifications_page.dart';
import 'package:iwefarm/features/cart/presentation/pages/cart_page.dart';
import 'package:iwefarm/features/cart/services/cart_service.dart';
import 'package:iwefarm/features/dashboard/services/fcm_notification_service.dart';

class CommonAppBar extends StatefulWidget implements PreferredSizeWidget {
  final Widget? titleWidget;
  final String? title;
  final bool showBackButton;
  final VoidCallback? onBackPressed;
  final List<Widget>? additionalActions;
  final bool showNotification;
  final bool showCart;
  final Color? backgroundColor;
  final Color? foregroundColor;

  const CommonAppBar({
    Key? key,
    this.titleWidget,
    this.title,
    this.showBackButton = true,
    this.onBackPressed,
    this.additionalActions,
    this.showNotification = true,
    this.showCart = true,
    this.backgroundColor,
    this.foregroundColor,
  }) : super(key: key);

  @override
  State<CommonAppBar> createState() => _CommonAppBarState();

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);
}

class _CommonAppBarState extends State<CommonAppBar> {
  int _unreadNotifications = 0;
  int _cartItemCount = 0;

  @override
  void initState() {
    super.initState();
    if (widget.showNotification) {
      _fetchUnreadNotifications();
      FCMNotificationService().onNotificationReceived =
          _fetchUnreadNotifications;
    }
    if (widget.showCart) {
      _fetchCartItemCount();
      CartService.cartChanged.addListener(_fetchCartItemCount);
    }
  }

  @override
  void dispose() {
    CartService.cartChanged.removeListener(_fetchCartItemCount);
    super.dispose();
  }

  void _fetchUnreadNotifications() async {
    try {
      final isLoggedIn = await AuthService.isLoggedIn();
      if (!isLoggedIn) {
        if (mounted) {
          setState(() {
            _unreadNotifications = 0;
          });
        }
        return;
      }

      final count = await NotificationService.getUnreadCount();
      if (mounted) {
        setState(() {
          _unreadNotifications = count;
        });
      }
    } catch (e) {
      log('Failed to fetch unread notifications: $e', 'error');
      if (mounted) {
        setState(() {
          _unreadNotifications = 0;
        });
      }
    }
  }

  void _fetchCartItemCount() async {
    try {
      final cart = await CartService.fetchCart();
      if (mounted) {
        setState(() {
          _cartItemCount = cart.totalItems;
        });
      }
    } catch (e) {
      log('Failed to fetch cart item count: $e', 'error');
      if (mounted) {
        setState(() {
          _cartItemCount = 0;
        });
      }
    }
  }

  void _notificationsHandler() async {
    final isLoggedIn = await AuthService.isLoggedIn();
    if (!mounted) return;

    if (!isLoggedIn) {
      await Navigator.of(context).pushNamed('/login');
      _fetchUnreadNotifications();
      return;
    }

    await Navigator.of(
      context,
    ).push(MaterialPageRoute(builder: (_) => const NotificationsPage()));

    try {
      await NotificationService.markNotificationsAsRead();
      _fetchUnreadNotifications();
    } catch (e) {
      log('Failed to mark notifications as read: $e', 'error');
    }
  }

  void _cartHandler() async {
    final result = await Navigator.of(
      context,
    ).push(MaterialPageRoute(builder: (_) => const CartPage()));

    if (result == true || result == null) {
      _fetchCartItemCount();
    }
  }

  @override
  Widget build(BuildContext context) {
    final bgColor = widget.backgroundColor ?? AppColors.lightPrimary;
    final fgColor = widget.foregroundColor ?? AppColors.lightOnPrimary;

    final bool useGradient = widget.backgroundColor == null;

    return Container(
      decoration: BoxDecoration(
        color: useGradient ? null : bgColor,
        gradient: useGradient ? AppColors.primaryGradient : null,
        boxShadow: [
          BoxShadow(
            color: AppColors.boxShadow,
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: SafeArea(
        bottom: false,
        child: SizedBox(
          height: kToolbarHeight,
          child: Row(
            children: [
              if (widget.showBackButton)
                IconButton(
                  icon: Icon(Icons.arrow_back, color: fgColor),
                  onPressed:
                      widget.onBackPressed ?? () => Navigator.of(context).pop(),
                )
              else
                const SizedBox(width: 12),

              if (widget.titleWidget != null)
                Expanded(
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: IconTheme(
                      data: IconThemeData(color: fgColor),
                      child: DefaultTextStyle(
                        style: AppTextStyle.kumbhSans(
                          fontSize: 20,
                          fontWeight: FontWeight.w600,
                          height: 1,
                          color: fgColor,
                        ),
                        child: widget.titleWidget!,
                      ),
                    ),
                  ),
                )
              else if (widget.title != null)
                Expanded(
                  child: Text(
                    widget.title!,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyle.kumbhSans(
                      fontSize: 20,
                      fontWeight: FontWeight.w600,
                      height: 1,
                      color: fgColor,
                    ),
                  ),
                ),

              if (widget.additionalActions != null)
                ...widget.additionalActions!,

              if (widget.showCart)
                Padding(
                  padding: const EdgeInsets.only(right: 4.0),
                  child: Stack(
                    children: [
                      IconButton(
                        icon: SvgPicture.asset(
                          'assets/icons/cart.svg',
                          colorFilter: ColorFilter.mode(
                            fgColor,
                            BlendMode.srcIn,
                          ),
                        ),
                        onPressed: _cartHandler,
                      ),
                      if (_cartItemCount > 0)
                        Positioned(
                          right: 6,
                          top: 6,
                          child: Container(
                            padding: const EdgeInsets.all(3),
                            decoration: BoxDecoration(
                              color: AppColors.income,
                              shape: BoxShape.circle,
                              boxShadow: [
                                BoxShadow(color: Colors.black26, blurRadius: 2),
                              ],
                            ),
                            constraints: const BoxConstraints(
                              minWidth: 16,
                              minHeight: 16,
                            ),
                            child: Text(
                              _cartItemCount > 99
                                  ? '99+'
                                  : _cartItemCount.toString(),
                              style: TextStyle(
                                color: AppColors.lightOnPrimary,
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),

              if (widget.showNotification)
                Padding(
                  padding: const EdgeInsets.only(right: 8.0),
                  child: Stack(
                    children: [
                      IconButton(
                        icon: SvgPicture.asset(
                          'assets/icons/notification.svg',
                          colorFilter: ColorFilter.mode(
                            fgColor,
                            BlendMode.srcIn,
                          ),
                        ),
                        onPressed: _notificationsHandler,
                      ),
                      if (_unreadNotifications > 0)
                        Positioned(
                          right: 6,
                          top: 6,
                          child: Container(
                            padding: const EdgeInsets.all(3),
                            decoration: BoxDecoration(
                              color: AppColors.lightError,
                              shape: BoxShape.circle,
                              boxShadow: [
                                BoxShadow(color: Colors.black26, blurRadius: 2),
                              ],
                            ),
                            constraints: const BoxConstraints(
                              minWidth: 16,
                              minHeight: 16,
                            ),
                            child: Text(
                              _unreadNotifications > 99
                                  ? '99+'
                                  : _unreadNotifications.toString(),
                              style: TextStyle(
                                color: AppColors.lightOnError,
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
