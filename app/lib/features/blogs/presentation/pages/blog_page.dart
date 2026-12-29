import 'package:flutter/material.dart';
import 'package:iwefarm/l10n/generated/app_localizations.dart';
import 'package:iwefarm/core/core.dart';
import 'package:iwefarm/features/blogs/presentation/widgets/blog_card.dart';
import 'package:iwefarm/features/blogs/services/blog_service.dart';
import 'package:iwefarm/models/blog.dart';
import 'blog_detail_page.dart';
import 'package:iwefarm/shared/widgets/common_app_bar.dart';

class BlogListPage extends StatefulWidget {
  const BlogListPage({super.key});

  @override
  State<BlogListPage> createState() => _BlogListPageState();
}

class _BlogListPageState extends State<BlogListPage> {
  final List<Blog> _blogs = [];
  final ScrollController _scrollController = ScrollController();
  int _currentPage = 1;
  bool _isLoading = false;
  bool _hasMore = true;

  @override
  void initState() {
    super.initState();
    _fetchBlogs();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.removeListener(_onScroll);
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 200) {
      if (!_isLoading && _hasMore) {
        _fetchBlogs();
      }
    }
  }

  Future<void> _fetchBlogs() async {
    if (_isLoading) return;

    setState(() => _isLoading = true);

    try {
      final result = await BlogService.fetchBlogs(page: _currentPage);
      final List<Blog> newBlogs = result['blogs'];
      final bool hasMore = result['hasMore'];

      if (!mounted) return;
      setState(() {
        _blogs.addAll(newBlogs);
        _currentPage++;
        _hasMore = hasMore;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(AppLocalizations.of(context)!.blogPageLoadError(e.toString())),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _onRefresh() async {
    setState(() {
      _blogs.clear();
      _currentPage = 1;
      _hasMore = true;
    });
    await _fetchBlogs();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: CommonAppBar(
        title: AppLocalizations.of(context)!.blogPageTitle,
        showBackButton: true,
        showNotification: true,
        showCart: true,
        backgroundColor: AppColors.lightPrimary,
        foregroundColor: Colors.white,
      ),
      body: Container(
        color: Colors.grey[100],
        child: RefreshIndicator(
          onRefresh: _onRefresh,
          child:
              _blogs.isEmpty && _isLoading
                  ? const Center(child: CircularProgressIndicator())
                  : ListView.builder(
                    controller: _scrollController,
                    itemCount: _blogs.length + (_hasMore ? 1 : 0),
                    itemBuilder: (context, index) {
                      if (index < _blogs.length) {
                        final article = _blogs[index];
                        return ArticleCard(
                          article: article,
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder:
                                    (context) => BlogPage(article: article),
                              ),
                            );
                          },
                        );
                      } else {
                        return Container(
                          padding: const EdgeInsets.all(16),
                          alignment: Alignment.center,
                          child:
                              _isLoading
                                  ? const CircularProgressIndicator()
                                  : const SizedBox.shrink(),
                        );
                      }
                    },
                  ),
        ),
      ),
    );
  }
}
