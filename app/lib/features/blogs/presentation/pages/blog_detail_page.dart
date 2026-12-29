import 'package:flutter/material.dart';
import 'package:iwefarm/models/blog.dart';
import 'package:iwefarm/features/blogs/presentation/widgets/blog_gallery.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:flutter_html/flutter_html.dart';
import 'dart:convert';
import 'package:intl/intl.dart';

class BlogPage extends StatefulWidget {
  final Blog article;
  const BlogPage({super.key, required this.article});

  @override
  State<BlogPage> createState() => _BlogPageState();
}

class _BlogPageState extends State<BlogPage> {
  late ScrollController _scrollController;
  bool _showAppBar = false;

  @override
  void initState() {
    super.initState();
    _scrollController = ScrollController();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    final showAppBar = _scrollController.offset > 200;
    if (_showAppBar != showAppBar) {
      setState(() {
        _showAppBar = showAppBar;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      body: CustomScrollView(
        controller: _scrollController,
        slivers: [
          SliverAppBar(
            pinned: true,
            expandedHeight: size.height * 0.38,
            backgroundColor: Colors.white,
            elevation: _showAppBar ? 4 : 0,
            leading: IconButton(
              icon: const Icon(
                Icons.arrow_back_ios_new,
                color: Color(0xFF4D785E),
              ),
              onPressed: () => Navigator.of(context).maybePop(),
            ),
            flexibleSpace: FlexibleSpaceBar(
              titlePadding: const EdgeInsetsDirectional.only(start: 56.0, bottom: 16.0),
              title: _showAppBar
                  ? Text(
                      widget.article.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    )
                  : null,
              background: widget.article.imageUrl.isNotEmpty
                  ? ClipRRect(
                      borderRadius: const BorderRadius.vertical(bottom: Radius.circular(20)),
                      child: Image.network(
                        widget.article.imageUrl,
                        fit: BoxFit.cover,
                        width: double.infinity,
                      ),
                    )
                  : Container(color: Colors.grey.shade200),
            ),
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(
                      color: AppColors.metadataBackground,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(widget.article.category ?? AppLocalizations.of(context)!.blogDetailPageCategoryFallback, style: AppTextStyle.category),
                  ),
                  const SizedBox(height: 12),
                  Text(widget.article.title, style: AppTextStyle.heading),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.metadataBackground,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 14,
                          backgroundImage: widget.article.authorAvatarUrl != null && widget.article.authorAvatarUrl!.isNotEmpty
                              ? NetworkImage(widget.article.authorAvatarUrl!)
                              : NetworkImage(AppStrings.avatarDefaultUrl),
                        ),
                        const SizedBox(width: 8),
                        Text(AppLocalizations.of(context)!.blogDetailPageAuthorLabel, style: TextStyle(color: Colors.grey.shade700)),
                        Text(widget.article.author ?? 'iWEFARM', style: AppTextStyle.author),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (widget.article.date != null)
                    Text(AppLocalizations.of(context)!.blogDetailPagePublishedDate(DateFormat('dd/MM/yyyy').format(widget.article.date!)),
                        style: const TextStyle(fontSize: 14, color: Colors.grey, fontStyle: FontStyle.italic)),
                  const SizedBox(height: 16),
                  Html(
                    data: widget.article.content,
                    style: {
                      "h1": Style(fontWeight: FontWeight.bold, fontSize: FontSize(22), margin: Margins.only(top: 12, bottom: 4)),
                      "h2": Style(fontWeight: FontWeight.bold, fontSize: FontSize(19), margin: Margins.only(top: 10, bottom: 4)),
                      "h3": Style(fontWeight: FontWeight.bold, fontSize: FontSize(17), margin: Margins.only(top: 8, bottom: 4)),
                      "h4, h5, h6": Style(fontWeight: FontWeight.bold, margin: Margins.only(top: 6, bottom: 3)),
                      "ul, ol": Style(margin: Margins.only(top: 2, bottom: 4, left: 16), padding: HtmlPaddings.zero),
                      "body": Style(margin: Margins.zero, padding: HtmlPaddings.zero, fontSize: FontSize(15), lineHeight: const LineHeight(1.5), color: Colors.black87),
                      "p": Style(fontSize: FontSize(15), lineHeight: const LineHeight(1.5), margin: Margins.only(bottom: 4), padding: HtmlPaddings.zero),
                      "li": Style(margin: Margins.only(bottom: 3), padding: HtmlPaddings.zero, fontSize: FontSize(15), lineHeight: const LineHeight(1.5)),
                      "img": Style(margin: Margins.only(top: 6, bottom: 6)),
                      "strong, b": Style(fontWeight: FontWeight.bold),
                      "em, i": Style(fontStyle: FontStyle.italic),
                      "hr": Style(margin: Margins.only(top: 12, bottom: 12), border: Border(top: BorderSide(color: Colors.grey.shade300, width: 1))),
                    },
                    extensions: [
                      TagExtension(tagsToExtend: {"hr"}, builder: (extensionContext) {
                        return Container(margin: const EdgeInsets.symmetric(vertical: 12), height: 1, width: double.infinity, decoration: BoxDecoration(color: Colors.grey.shade300));
                      }),
                      TagExtension(tagsToExtend: {"img"}, builder: (extensionContext) {
                        final src = extensionContext.attributes['src'];
                        if (src != null) {
                          final trimmedSrc = src.trim();
                          if (trimmedSrc.startsWith('data:')) {
                            try {
                              final base64Part = trimmedSrc.split(',').last;
                              final bytes = base64Decode(base64Part);
                              return Container(
                                margin: const EdgeInsets.symmetric(vertical: 6),
                                width: double.infinity,
                                constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width - 40),
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: Image.memory(
                                    bytes,
                                    width: double.infinity,
                                    fit: BoxFit.fitWidth,
                                  ),
                                ),
                              );
                            } catch (e) {
                              return Container(
                                height: 150,
                                width: double.infinity,
                                decoration: BoxDecoration(color: Colors.grey[100], borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.grey[300]!, width: 1)),
                                child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                                  Icon(Icons.broken_image_outlined, size: 40, color: Colors.grey[400]),
                                  const SizedBox(height: 8),
                                  Text(AppLocalizations.of(context)!.blogDetailPageImageLoadError, style: TextStyle(color: Colors.grey[600], fontSize: 14)),
                                ]),
                              );
                            }
                          }
                          return Container(
                            margin: const EdgeInsets.symmetric(vertical: 6),
                            width: double.infinity,
                            constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width - 40),
                              child: ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: Image.network(
                                src,
                                width: double.infinity,
                                fit: BoxFit.fitWidth,
                                loadingBuilder: (context, child, loadingProgress) {
                                  if (loadingProgress == null) return child;
                                  return Container(
                                    height: 200,
                                    color: Colors.grey[100],
                                    child: Center(
                                      child: CircularProgressIndicator(value: loadingProgress.expectedTotalBytes != null ? loadingProgress.cumulativeBytesLoaded / loadingProgress.expectedTotalBytes! : null),
                                    ),
                                  );
                                },
                                errorBuilder: (context, error, stackTrace) {
                                  return Container(
                                    height: 150,
                                    width: double.infinity,
                                    decoration: BoxDecoration(color: Colors.grey[100], borderRadius: BorderRadius.circular(8), border: Border.all(color: Colors.grey[300]!, width: 1)),
                                    child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                                      Icon(Icons.broken_image_outlined, size: 40, color: Colors.grey[400]),
                                      const SizedBox(height: 8),
                                      Text(AppLocalizations.of(context)!.blogDetailPageImageLoadError, style: TextStyle(color: Colors.grey[600], fontSize: 14)),
                                    ]),
                                  );
                                },
                              ),
                            ),
                          );
                        }
                        return const SizedBox.shrink();
                      }),
                    ],
                    onLinkTap: (url, attributes, element) {},
                  ),
                  BlogGallery(media: widget.article.media),
                  const SizedBox(height: 40),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
