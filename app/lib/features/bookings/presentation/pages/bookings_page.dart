import 'package:flutter/material.dart';
import 'package:iwefarm/features/bookings/services/booking_service.dart';
import 'package:iwefarm/features/messages/presentation/pages/context_conversation_page.dart';

class BookingsPage extends StatefulWidget {
  const BookingsPage({super.key});

  @override
  State<BookingsPage> createState() => _BookingsPageState();
}

class _BookingsPageState extends State<BookingsPage> {
  late Future<Map<String, dynamic>> _future;

  @override
  void initState() {
    super.initState();
    _future = BookingService.list();
  }

  void _reload() => setState(() => _future = BookingService.list());

  Future<void> _createBooking() async {
    try {
      final branches = await BookingService.branches();
      if (!mounted) return;
      if (branches.isEmpty) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Chưa có chi nhánh để đặt lịch')),
        );
        return;
      }
      int? branchId = int.tryParse(branches.first['id'].toString());
      var resources =
          branchId == null
              ? <Map<String, dynamic>>[]
              : await BookingService.resources(branchId);
      if (!mounted) return;
      int? resourceId =
          resources.isEmpty
              ? null
              : int.tryParse(resources.first['id'].toString());
      var startAt = DateTime.now()
          .add(const Duration(days: 1))
          .copyWith(minute: 0, second: 0, millisecond: 0, microsecond: 0);
      var endAt = startAt.add(const Duration(hours: 1));
      final creditController = TextEditingController(text: '0');
      final noteController = TextEditingController();

      final confirmed = await showDialog<bool>(
        context: context,
        builder:
            (context) => StatefulBuilder(
              builder: (context, setDialogState) {
                Future<DateTime?> pick(DateTime current) async {
                  final date = await showDatePicker(
                    context: context,
                    initialDate: current,
                    firstDate: DateTime.now(),
                    lastDate: DateTime.now().add(const Duration(days: 365)),
                  );
                  if (date == null || !context.mounted) return null;
                  final time = await showTimePicker(
                    context: context,
                    initialTime: TimeOfDay.fromDateTime(current),
                  );
                  if (time == null) return null;
                  return DateTime(
                    date.year,
                    date.month,
                    date.day,
                    time.hour,
                    time.minute,
                  );
                }

                return AlertDialog(
                  title: const Text('Tạo booking'),
                  content: SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        DropdownButtonFormField<int>(
                          initialValue: branchId,
                          decoration: const InputDecoration(
                            labelText: 'Chi nhánh',
                          ),
                          items:
                              branches
                                  .map(
                                    (branch) => DropdownMenuItem(
                                      value: int.parse(branch['id'].toString()),
                                      child: Text(
                                        branch['name']?.toString() ??
                                            'Chi nhánh',
                                      ),
                                    ),
                                  )
                                  .toList(),
                          onChanged: (value) async {
                            if (value == null) return;
                            final nextResources =
                                await BookingService.resources(value);
                            setDialogState(() {
                              branchId = value;
                              resources = nextResources;
                              resourceId =
                                  resources.isEmpty
                                      ? null
                                      : int.tryParse(
                                        resources.first['id'].toString(),
                                      );
                            });
                          },
                        ),
                        DropdownButtonFormField<int>(
                          key: ValueKey('$branchId-$resourceId'),
                          initialValue: resourceId,
                          decoration: const InputDecoration(labelText: 'Box'),
                          items:
                              resources
                                  .map(
                                    (resource) => DropdownMenuItem(
                                      value: int.parse(
                                        resource['id'].toString(),
                                      ),
                                      child: Text(
                                        '${resource['name']} · ${resource['hourly_rate'] ?? 0} ₫/giờ',
                                      ),
                                    ),
                                  )
                                  .toList(),
                          onChanged:
                              (value) =>
                                  setDialogState(() => resourceId = value),
                        ),
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: const Text('Bắt đầu'),
                          subtitle: Text(startAt.toString()),
                          onTap: () async {
                            final value = await pick(startAt);
                            if (value != null) {
                              setDialogState(() => startAt = value);
                            }
                          },
                        ),
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: const Text('Kết thúc'),
                          subtitle: Text(endAt.toString()),
                          onTap: () async {
                            final value = await pick(endAt);
                            if (value != null) {
                              setDialogState(() => endAt = value);
                            }
                          },
                        ),
                        TextField(
                          controller: creditController,
                          keyboardType: TextInputType.number,
                          decoration: const InputDecoration(
                            labelText: 'Dùng phút ưu đãi',
                          ),
                        ),
                        TextField(
                          controller: noteController,
                          decoration: const InputDecoration(
                            labelText: 'Ghi chú',
                          ),
                        ),
                      ],
                    ),
                  ),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context, false),
                      child: const Text('Hủy'),
                    ),
                    ElevatedButton(
                      onPressed:
                          resourceId != null && endAt.isAfter(startAt)
                              ? () => Navigator.pop(context, true)
                              : null,
                      child: const Text('Đặt lịch'),
                    ),
                  ],
                );
              },
            ),
      );
      if (confirmed == true && resourceId != null) {
        final creditMinutes = int.tryParse(creditController.text.trim()) ?? 0;
        if (creditMinutes < 0) {
          throw Exception('Số phút ưu đãi không hợp lệ');
        }
        final result = await BookingService.create(
          resourceId: resourceId!,
          startAt: startAt,
          endAt: endAt,
          creditMinutes: creditMinutes,
          note: noteController.text,
        );
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(result['message']?.toString() ?? 'Đã tạo booking'),
            ),
          );
          _reload();
        }
      }
      creditController.dispose();
      noteController.dispose();
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(error.toString())));
      }
    }
  }

  Future<void> _rateBooking(Map<String, dynamic> booking) async {
    var rating = 5;
    final commentController = TextEditingController();
    final result = await showDialog<bool>(
      context: context,
      builder:
          (context) => StatefulBuilder(
            builder:
                (context, setDialogState) => AlertDialog(
                  title: const Text('Đánh giá chi nhánh'),
                  content: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(
                          5,
                          (index) => IconButton(
                            onPressed:
                                () => setDialogState(() => rating = index + 1),
                            icon: Icon(
                              Icons.star,
                              color:
                                  index < rating ? Colors.amber : Colors.grey,
                            ),
                          ),
                        ),
                      ),
                      TextField(
                        controller: commentController,
                        maxLines: 3,
                        decoration: const InputDecoration(
                          hintText: 'Nhận xét (không bắt buộc)',
                        ),
                      ),
                    ],
                  ),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context, false),
                      child: const Text('Hủy'),
                    ),
                    ElevatedButton(
                      onPressed: () async {
                        try {
                          await BookingService.rateBranch(
                            bookingId: int.parse(booking['id'].toString()),
                            rating: rating,
                            comment: commentController.text,
                          );
                          if (context.mounted) {
                            Navigator.pop(context, true);
                          }
                        } catch (error) {
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(content: Text(error.toString())),
                            );
                          }
                        }
                      },
                      child: const Text('Gửi'),
                    ),
                  ],
                ),
          ),
    );
    commentController.dispose();
    if (result == true && mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Đã gửi đánh giá')));
    }
  }

  Future<void> _rescheduleBooking(Map<String, dynamic> booking) async {
    var startAt =
        DateTime.tryParse(booking['start_at']?.toString() ?? '')?.toLocal() ??
        DateTime.now().add(const Duration(days: 1));
    var endAt =
        DateTime.tryParse(booking['end_at']?.toString() ?? '')?.toLocal() ??
        startAt.add(const Duration(hours: 1));
    final reason = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder:
          (context) => StatefulBuilder(
            builder: (context, setDialogState) {
              Future<DateTime?> pick(DateTime current) async {
                final date = await showDatePicker(
                  context: context,
                  initialDate: current,
                  firstDate: DateTime.now(),
                  lastDate: DateTime.now().add(const Duration(days: 365)),
                );
                if (date == null || !context.mounted) return null;
                final time = await showTimePicker(
                  context: context,
                  initialTime: TimeOfDay.fromDateTime(current),
                );
                if (time == null) return null;
                return DateTime(
                  date.year,
                  date.month,
                  date.day,
                  time.hour,
                  time.minute,
                );
              }

              return AlertDialog(
                title: Text('Chuyển giờ ${booking['booking_no'] ?? ''}'),
                content: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ListTile(
                      title: const Text('Bắt đầu'),
                      subtitle: Text(startAt.toString()),
                      onTap: () async {
                        final value = await pick(startAt);
                        if (value != null) {
                          setDialogState(() => startAt = value);
                        }
                      },
                    ),
                    ListTile(
                      title: const Text('Kết thúc'),
                      subtitle: Text(endAt.toString()),
                      onTap: () async {
                        final value = await pick(endAt);
                        if (value != null) {
                          setDialogState(() => endAt = value);
                        }
                      },
                    ),
                    TextField(
                      controller: reason,
                      decoration: const InputDecoration(
                        labelText: 'Lý do thay đổi',
                      ),
                    ),
                  ],
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(context, false),
                    child: const Text('Hủy'),
                  ),
                  ElevatedButton(
                    onPressed:
                        endAt.isAfter(startAt)
                            ? () => Navigator.pop(context, true)
                            : null,
                    child: const Text('Kiểm tra và chuyển'),
                  ),
                ],
              );
            },
          ),
    );
    if (confirmed != true) {
      reason.dispose();
      return;
    }
    try {
      final result = await BookingService.reschedule(
        bookingId: int.parse(booking['id'].toString()),
        startAt: startAt,
        endAt: endAt,
        resourceId: int.tryParse(booking['resource_id']?.toString() ?? ''),
        reason: reason.text,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message']?.toString() ?? 'Đã chuyển giờ'),
          ),
        );
        _reload();
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(error.toString())));
      }
    } finally {
      reason.dispose();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Booking của tôi')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _createBooking,
        icon: const Icon(Icons.add),
        label: const Text('Tạo booking'),
      ),
      body: FutureBuilder<Map<String, dynamic>>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(
              child: Text('Không tải được booking: ${snapshot.error}'),
            );
          }
          final bookings = List<Map<String, dynamic>>.from(
            snapshot.data?['data'] ?? const [],
          );
          return RefreshIndicator(
            onRefresh: () async => _reload(),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                FutureBuilder<Map<String, dynamic>>(
                  future: BookingService.timeWallet(),
                  builder: (context, walletSnapshot) {
                    final wallet = walletSnapshot.data?['wallet'];
                    final minutes =
                        wallet is Map ? wallet['balance_minutes'] ?? 0 : 0;
                    return Card(
                      child: ListTile(
                        leading: const Icon(Icons.schedule),
                        title: const Text('Ví thời gian'),
                        subtitle: Text('$minutes phút khả dụng'),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 8),
                if (bookings.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(32),
                    child: Center(child: Text('Chưa có booking')),
                  ),
                ...bookings.map(
                  (booking) => Card(
                    child: ListTile(
                      title: Text(
                        booking['booking_no']?.toString() ?? 'Booking',
                      ),
                      subtitle: Text(
                        '${booking['start_at'] ?? ''}\n'
                        'Trạng thái: ${booking['status'] ?? ''} · '
                        '${booking['payable_amount'] ?? 0} ₫',
                      ),
                      isThreeLine: true,
                      trailing: PopupMenuButton<String>(
                        onSelected: (action) {
                          if (action == 'reschedule') {
                            _rescheduleBooking(booking);
                          } else if (action == 'rate') {
                            _rateBooking(booking);
                          } else if (action == 'chat') {
                            final conversation = Map<String, dynamic>.from(
                              (booking['conversations'] as List).first as Map,
                            );
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder:
                                    (_) => ContextConversationPage(
                                      conversation: conversation,
                                    ),
                              ),
                            );
                          }
                        },
                        itemBuilder:
                            (_) => [
                              if (booking['conversations'] is List &&
                                  (booking['conversations'] as List).isNotEmpty)
                                const PopupMenuItem(
                                  value: 'chat',
                                  child: Text('Chat'),
                                ),
                              if (booking['status'] == 'pending' ||
                                  booking['status'] == 'confirmed')
                                const PopupMenuItem(
                                  value: 'reschedule',
                                  child: Text('Chuyển giờ'),
                                ),
                              if (booking['status'] == 'completed')
                                const PopupMenuItem(
                                  value: 'rate',
                                  child: Text('Đánh giá'),
                                ),
                            ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
