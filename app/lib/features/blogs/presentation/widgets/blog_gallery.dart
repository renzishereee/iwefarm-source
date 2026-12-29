import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/models/blog.dart';
import 'package:video_player/video_player.dart';

const int _kMaxTiles = 8;

class BlogGallery extends StatelessWidget {
  const BlogGallery({super.key, required this.media});

  final List<BlogMedia> media;

  @override
  Widget build(BuildContext context) {
    if (media.isEmpty) return const SizedBox.shrink();
    final l = AppLocalizations.of(context)!;

    final items = [...media]..sort((a, b) => a.isVideo == b.isVideo ? 0 : (a.isVideo ? -1 : 1));
    final imageCount = items.where((m) => !m.isVideo).length;
    final videoCount = items.length - imageCount;
    final tiles = items.take(_kMaxTiles).toList();
    final rest = items.length - tiles.length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: Text(
                l.blogGalleryTitle,
                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: Colors.black87),
              ),
            ),
            Text(
              l.blogGalleryCounter(imageCount, videoCount),
              style: const TextStyle(fontSize: 11.5, color: Colors.black54),
            ),
          ],
        ),
        const SizedBox(height: 8),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 3,
            crossAxisSpacing: 6,
            mainAxisSpacing: 6,
          ),
          itemCount: tiles.length,
          itemBuilder: (context, index) {
            final m = tiles[index];
            final isLast = index == tiles.length - 1 && rest > 0;
            return GestureDetector(
              onTap: () => Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => _BlogMediaViewer(items: items, initialIndex: index),
                ),
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (m.gridUrl != null)
                      CachedNetworkImage(
                        imageUrl: m.gridUrl!,
                        fit: BoxFit.cover,
                        placeholder: (_, __) => Container(color: Colors.black12),
                        errorWidget: (_, __, ___) => Container(
                          color: Colors.black12,
                          child: const Icon(Icons.broken_image_outlined, color: Colors.black38),
                        ),
                      )
                    else
                      Container(color: const Color(0xFF263238)),
                    if (m.isVideo)
                      Container(
                        color: Colors.black26,
                        alignment: Alignment.center,
                        child: const CircleAvatar(
                          radius: 16,
                          backgroundColor: Colors.white70,
                          child: Icon(Icons.play_arrow_rounded, color: Color(0xFF2E7D32)),
                        ),
                      ),
                    if (isLast)
                      Container(
                        color: Colors.black54,
                        alignment: Alignment.center,
                        child: Text(
                          '+$rest',
                          style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold),
                        ),
                      ),
                  ],
                ),
              ),
            );
          },
        ),
      ],
    );
  }
}

class _BlogMediaViewer extends StatefulWidget {
  const _BlogMediaViewer({required this.items, required this.initialIndex});

  final List<BlogMedia> items;
  final int initialIndex;

  @override
  State<_BlogMediaViewer> createState() => _BlogMediaViewerState();
}

class _BlogMediaViewerState extends State<_BlogMediaViewer> {
  late final PageController _controller = PageController(initialPage: widget.initialIndex);
  late int _index = widget.initialIndex;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        elevation: 0,
        title: Text('${_index + 1}/${widget.items.length}', style: const TextStyle(fontSize: 14)),
      ),
      body: Column(
        children: [
          Expanded(
            child: PageView.builder(
              controller: _controller,
              itemCount: widget.items.length,
              onPageChanged: (i) => setState(() => _index = i),
              itemBuilder: (context, i) {
                final m = widget.items[i];
                if (m.isVideo) return _VideoTile(url: m.url, poster: m.thumbnailUrl);
                return InteractiveViewer(
                  maxScale: 4,
                  child: Center(
                    child: CachedNetworkImage(
                      imageUrl: m.url,
                      fit: BoxFit.contain,
                      placeholder: (_, __) => const Center(
                        child: CircularProgressIndicator(color: Colors.white54),
                      ),
                      errorWidget: (_, __, ___) =>
                          const Icon(Icons.broken_image_outlined, color: Colors.white38, size: 48),
                    ),
                  ),
                );
              },
            ),
          ),
          if ((widget.items[_index].caption ?? '').isNotEmpty)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(
                widget.items[_index].caption!,
                style: const TextStyle(color: Colors.white70, fontSize: 12.5),
                textAlign: TextAlign.center,
              ),
            ),
        ],
      ),
    );
  }
}

class _VideoTile extends StatefulWidget {
  const _VideoTile({required this.url, this.poster});

  final String url;
  final String? poster;

  @override
  State<_VideoTile> createState() => _VideoTileState();
}

class _VideoTileState extends State<_VideoTile> {
  VideoPlayerController? _controller;
  bool _ready = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      final c = VideoPlayerController.networkUrl(Uri.parse(widget.url));
      await c.initialize();
      if (!mounted) {
        await c.dispose();
        return;
      }
      setState(() {
        _controller = c;
        _ready = true;
      });
      await c.play();
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context)!;
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(l.blogGalleryVideoError, style: const TextStyle(color: Colors.white70), textAlign: TextAlign.center),
        ),
      );
    }
    if (!_ready || _controller == null) {
      return Stack(
        fit: StackFit.expand,
        children: [
          if (widget.poster != null) CachedNetworkImage(imageUrl: widget.poster!, fit: BoxFit.contain),
          const Center(child: CircularProgressIndicator(color: Colors.white54)),
        ],
      );
    }
    final c = _controller!;
    return Center(
      child: AspectRatio(
        aspectRatio: c.value.aspectRatio == 0 ? 16 / 9 : c.value.aspectRatio,
        child: Stack(
          alignment: Alignment.bottomCenter,
          children: [
            VideoPlayer(c),
            VideoProgressIndicator(c, allowScrubbing: true),
            Center(
              child: IconButton(
                iconSize: 56,
                color: Colors.white70,
                icon: Icon(c.value.isPlaying ? Icons.pause_circle_filled : Icons.play_circle_fill),
                onPressed: () => setState(() => c.value.isPlaying ? c.pause() : c.play()),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
