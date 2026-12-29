int _asInt(dynamic value) {
  if (value is int) return value;
  if (value is num) return value.toInt();
  return int.tryParse(value?.toString() ?? '') ?? 0;
}


class BlogMedia {
  final int id;
  final String type;
  final String url;
  final String? thumbnailUrl;
  final String? mediumUrl;
  final String? caption;
  final int? durationMs;

  const BlogMedia({
    required this.id,
    required this.type,
    required this.url,
    this.thumbnailUrl,
    this.mediumUrl,
    this.caption,
    this.durationMs,
  });

  bool get isVideo => type == 'video';

  String? get gridUrl => thumbnailUrl ?? mediumUrl ?? (isVideo ? null : url);

  factory BlogMedia.fromJson(Map<String, dynamic> json) {
    final d = json['duration_ms'];
    return BlogMedia(
      id: _asInt(json['id']),
      type: json['type']?.toString() ?? 'image',
      url: json['url']?.toString() ?? '',
      thumbnailUrl: json['thumbnail_url']?.toString(),
      mediumUrl: json['medium_url']?.toString(),
      caption: json['caption']?.toString(),
      durationMs: d == null ? null : _asInt(d),
    );
  }
}

class Blog {
  final int id;
  final String title;
  final String content;
  final String? excerpt;
  final String imageUrl;
  final String? author;
  final String? authorAvatarUrl;
  final String? category;
  final DateTime? date;
  final List<BlogMedia> media;

  Blog({
    required this.id,
    required this.title,
    required this.content,
    this.excerpt,
    required this.imageUrl,
    this.author,
    this.authorAvatarUrl,
    this.category,
    this.date,
    this.media = const [],
  });

  factory Blog.fromJson(Map<String, dynamic> json) {
    return Blog(
      id: _asInt(json['id']),
      title: json['title']?.toString() ?? '',
      content: json['content']?.toString() ?? '',
      excerpt: json['excerpt']?.toString(),
      imageUrl: json['image_url']?.toString() ?? '',
      author: json['author_name']?.toString(),
      authorAvatarUrl: json['author_avatar_url']?.toString(),
      category: json['category_name']?.toString(),
      date: DateTime.tryParse(json['published_at']?.toString() ?? ''),
      media: (json['media'] is List)
          ? (json['media'] as List)
              .whereType<Map>()
              .map((e) => BlogMedia.fromJson(Map<String, dynamic>.from(e)))
              .toList()
          : const [],
    );
  }
}
