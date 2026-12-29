class Banner {
  final int id;
  final String? title;
  final String imageUrl;
  final String? link;
  final DateTime? startAt;
  final DateTime? endAt;
  final int sortOrder;

  Banner({
    required this.id,
    this.title,
    required this.imageUrl,
    this.link,
    this.startAt,
    this.endAt,
    required this.sortOrder,
  });

  factory Banner.fromJson(Map<String, dynamic> json) {
    return Banner(
      id: int.tryParse(json['id'].toString()) ?? 0,
      title: json['title']?.toString(),
      imageUrl: json['image_url']?.toString() ?? '',
      link: json['link']?.toString(),
      startAt: DateTime.tryParse(json['start_at']?.toString() ?? ''),
      endAt: DateTime.tryParse(json['end_at']?.toString() ?? ''),
      sortOrder: int.tryParse(json['sort_order']?.toString() ?? '') ?? 0,
    );
  }
}
