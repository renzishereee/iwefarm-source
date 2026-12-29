import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class TradingGuidePage extends StatelessWidget {
  const TradingGuidePage({super.key});

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    final sections = <_GuideSection>[
      _GuideSection(Icons.shopping_cart_outlined, l.tradingGuideBuyTitle, [
        l.tradingGuideBuyS1,
        l.tradingGuideBuyS2,
        l.tradingGuideBuyS3,
        l.tradingGuideBuyS4,
      ]),
      _GuideSection(Icons.sell_outlined, l.tradingGuideSellTitle, [
        l.tradingGuideSellS1,
        l.tradingGuideSellS2,
        l.tradingGuideSellS3,
        l.tradingGuideSellS4,
      ]),
      _GuideSection(Icons.campaign_outlined, l.tradingGuideRequestTitle, [
        l.tradingGuideRequestS1,
        l.tradingGuideRequestS2,
      ]),
      _GuideSection(Icons.info_outline, l.tradingGuideNotesTitle, [
        l.tradingGuideNotesS1,
        l.tradingGuideNotesS2,
        l.tradingGuideNotesS3,
        l.tradingGuideNotesS4,
      ]),
    ];

    return Scaffold(
      backgroundColor: const Color(0xFF0B2540),
      appBar: CommonAppBar(title: l.tradingGuideTitle, showBackButton: true, showCart: false),
      body: SafeArea(
        child: ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: sections.length,
          separatorBuilder: (_, __) => const SizedBox(height: 12),
          itemBuilder: (context, i) {
            final s = sections[i];
            return Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFF12202A),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(s.icon, color: const Color(0xFF4CAF50), size: 18),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          s.title,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 15,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  ...s.steps.asMap().entries.map(
                        (e) => Padding(
                          padding: const EdgeInsets.only(bottom: 6),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${e.key + 1}. ',
                                style: TextStyle(color: Colors.grey[500], fontSize: 13, height: 1.4),
                              ),
                              Expanded(
                                child: Text(
                                  e.value,
                                  style: TextStyle(color: Colors.grey[300], fontSize: 13, height: 1.4),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _GuideSection {
  final IconData icon;
  final String title;
  final List<String> steps;
  const _GuideSection(this.icon, this.title, this.steps);
}
