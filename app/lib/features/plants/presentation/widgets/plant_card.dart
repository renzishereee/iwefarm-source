import 'package:flutter/material.dart';
import 'package:iwefarm/features/plants/models/plant.dart';
import 'package:iwefarm/features/plants/utils/plant_age_image.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';

class PlantCard extends StatelessWidget {
  final Plant plant;
  final bool isSelected;
  final VoidCallback onTap;
  final VoidCallback? onViewDetail;
  final VoidCallback? onHarvest;
  final String Function(int) formatCurrency;

  const PlantCard({
    Key? key,
    required this.plant,
    required this.isSelected,
    required this.onTap,
    this.onViewDetail,
    this.onHarvest,
    required this.formatCurrency,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    final Color selectedColor = const Color(0xFF0984e3);
    final bool locked = plant.isLocked;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color:
              locked
                  ? Colors.grey.shade300
                  : (isSelected ? selectedColor : Colors.transparent),
          width: locked ? 1 : (isSelected ? 2 : 0),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.05),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: InkWell(
        onTap: locked ? null : onTap,
        borderRadius: BorderRadius.circular(12),
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child:
                        locked
                            ? Container(
                              width: 22,
                              height: 22,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: Colors.grey.shade300,
                                border: Border.all(
                                  color: Colors.grey.shade400,
                                  width: 1.2,
                                ),
                              ),
                              child: const Icon(
                                Icons.lock,
                                size: 12,
                                color: Colors.white,
                              ),
                            )
                            : Container(
                              width: 20,
                              height: 20,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color:
                                    isSelected
                                        ? selectedColor
                                        : Colors.transparent,
                                border: Border.all(
                                  color:
                                      isSelected
                                          ? selectedColor
                                          : Colors.grey.shade400,
                                  width: 2,
                                ),
                              ),
                              child:
                                  isSelected
                                      ? const Icon(
                                        Icons.check,
                                        size: 12,
                                        color: Colors.white,
                                      )
                                      : null,
                            ),
                  ),
                  const SizedBox(width: 12),
                  SizedBox(
                    width: 80,
                    height: 80,
                    child: Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Container(
                          width: 80,
                          height: 80,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(8),
                            color: Colors.grey.shade200,
                          ),
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child:
                                plant.images.isNotEmpty
                                    ? ColorFiltered(
                                      colorFilter:
                                          locked
                                              ? const ColorFilter.matrix(
                                                <double>[
                                                  0.2126,
                                                  0.7152,
                                                  0.0722,
                                                  0,
                                                  0,
                                                  0.2126,
                                                  0.7152,
                                                  0.0722,
                                                  0,
                                                  0,
                                                  0.2126,
                                                  0.7152,
                                                  0.0722,
                                                  0,
                                                  0,
                                                  0,
                                                  0,
                                                  0,
                                                  1,
                                                  0,
                                                ],
                                              )
                                              : const ColorFilter.mode(
                                                Colors.transparent,
                                                BlendMode.dst,
                                              ),
                                      child: Image.network(
                                        plant.images.first,
                                        fit: BoxFit.cover,
                                        errorBuilder: (
                                          context,
                                          error,
                                          stackTrace,
                                        ) {
                                          return Image.asset(
                                            plantAgeImageAsset(plant.age),
                                            fit: BoxFit.cover,
                                          );
                                        },
                                      ),
                                    )
                                    : Image.asset(
                                      plantAgeImageAsset(plant.age),
                                      fit: BoxFit.cover,
                                    ),
                          ),
                        ),
                        Positioned(
                          top: -5,
                          right: -5,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color:
                                  plant.isActive
                                      ? Colors.green.shade100
                                      : Colors.red.shade100,
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color:
                                    plant.isActive
                                        ? Colors.green.shade200
                                        : Colors.red.shade200,
                                width: 1,
                              ),
                            ),
                            child: Text(
                              plant.isActive
                                  ? AppLocalizations.of(context)!.plantCardStatusActive
                                  : AppLocalizations.of(context)!.plantCardStatusPaused,
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                                color:
                                    plant.isActive
                                        ? Colors.green.shade800
                                        : Colors.red.shade800,
                              ),
                            ),
                          ),
                        ),
                        if (locked)
                          Positioned.fill(
                            child: Container(
                              decoration: BoxDecoration(
                                color: Colors.black.withOpacity(0.35),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: const Center(
                                child: Icon(
                                  Icons.lock,
                                  color: Colors.white,
                                  size: 28,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Text(
                                plant.name,
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.bold,
                                  color:
                                      locked
                                          ? Colors.grey.shade600
                                          : Colors.black87,
                                ),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            const SizedBox(width: 8),
                            Flexible(
                              child: Text(
                                formatCurrency(plant.price),
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                textAlign: TextAlign.right,
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.bold,
                                  color: selectedColor,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),

                        Wrap(
                          spacing: 8,
                          runSpacing: 4,
                          children: [
                            _InfoBadge(
                              icon: Icons.cake_outlined,
                              text: AppLocalizations.of(context)!.plantCardAge(plant.age),
                              color:
                                  locked
                                      ? Colors.grey.shade500
                                      : Colors.brown.shade400,
                            ),
                            if (plant.canHarvest)
                              _InfoBadge(
                                icon: Icons.content_cut,
                                text: AppLocalizations.of(context)!.plantCardCanHarvest,
                                color: Colors.teal.shade700,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            Builder(
              builder: (ctx) {
                final parts = <String>[];
                if (plant.gardenName != null && plant.gardenName!.isNotEmpty) {
                  parts.add(plant.gardenName!);
                }
                if (plant.bedName != null && plant.bedName!.isNotEmpty) {
                  parts.add(plant.bedName!);
                }
                if (plant.cellNumber != null) {
                  parts.add(AppLocalizations.of(ctx)!.plantCardCell(plant.cellNumber!));
                }

                final hasLocation = parts.isNotEmpty;

                return Column(
                  children: [
                    Divider(
                      height: 1,
                      thickness: 1,
                      color: Colors.grey.shade200,
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
                      child: Row(
                        children: [
                          Icon(
                            hasLocation
                                ? Icons.location_on_outlined
                                : Icons.info_outline,
                            size: 14,
                            color:
                                hasLocation
                                    ? (locked
                                        ? Colors.grey.shade400
                                        : Colors.grey.shade600)
                                    : Colors.orange.shade600,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              hasLocation
                                  ? parts.join(' · ')
                                  : AppLocalizations.of(ctx)!.plantCardNoLocation,
                              style: TextStyle(
                                fontSize: 12,
                                color:
                                    hasLocation
                                        ? Colors.grey.shade600
                                        : Colors.orange.shade700,
                                fontWeight:
                                    hasLocation
                                        ? FontWeight.normal
                                        : FontWeight.w600,
                              ),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                );
              },
            ),

            if (onViewDetail != null) ...[
              Divider(height: 1, thickness: 1, color: Colors.grey.shade200),
              Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: onViewDetail,
                        icon: const Icon(Icons.visibility_outlined, size: 16),
                        label: Text(AppLocalizations.of(context)!.plantCardViewDetail),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF4CAF50),
                          side: const BorderSide(color: Color(0xFF4CAF50)),
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                      ),
                    ),
                    if (plant.canHarvest && onHarvest != null) ...[
                      const SizedBox(width: 8),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: onHarvest,
                          icon: const Icon(Icons.content_cut, size: 16),
                          label: Text(AppLocalizations.of(context)!.plantCardHarvest),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF0F9D8A),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _InfoBadge extends StatelessWidget {
  final IconData icon;
  final String text;
  final Color color;

  const _InfoBadge({
    Key? key,
    required this.icon,
    required this.text,
    required this.color,
  }) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 180),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 3),
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 15,
                color: color,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
