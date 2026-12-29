import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/buy_orders_tab.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/create_buy_request_tab.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/create_sell_order_tab.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_floor_page.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/trading_guide_page.dart';
import 'package:iwefarm/features/trading_floor/presentation/pages/my_complaints_page.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class TradingShellPage extends StatefulWidget {
  const TradingShellPage({super.key});

  @override
  State<TradingShellPage> createState() => _TradingShellPageState();
}

class _TradingShellPageState extends State<TradingShellPage> {
  int _currentIndex = 0;

  final List<Widget> _pages = const [
    TradingFloorPage(),
    BuyOrdersTab(),
    CreateBuyRequestTab(),
    CreateSellOrderTab(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.profilePageConsignment,
        showBackButton: true,
        showCart: false,
        additionalActions: [
          IconButton(
            icon: const Icon(Icons.report_problem_outlined),
            tooltip: AppLocalizations.of(context)!.complaintsMineTitle,
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const MyComplaintsPage()),
            ),
          ),
          IconButton(
            icon: const Icon(Icons.help_outline),
            tooltip: AppLocalizations.of(context)!.tradingGuideTitle,
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const TradingGuidePage()),
            ),
          ),
        ],
      ),
      body: _pages[_currentIndex],
      floatingActionButton: null,
      bottomNavigationBar: BottomNavigationBar(
        type: BottomNavigationBarType.fixed,
        backgroundColor: const Color(0xFF0F2B3E),
        selectedItemColor: const Color(0xFF4CAF50),
        unselectedItemColor: Colors.grey[400],
        currentIndex: _currentIndex,
        onTap: (i) => setState(() => _currentIndex = i),
        items: [
          BottomNavigationBarItem(
            icon: const Icon(Icons.storefront),
            label: AppLocalizations.of(context)!.tradingShellPageFloor,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.receipt_long),
            label: AppLocalizations.of(context)!.tradingShellPagePurchased,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.add_shopping_cart),
            label: AppLocalizations.of(context)!.tradingShellPagePlaceBuyOrder,
          ),
          BottomNavigationBarItem(
            icon: const Icon(Icons.add_box),
            label: AppLocalizations.of(context)!.createBuyRequestTabSell,
          ),
        ],
      ),
    );
  }
}
