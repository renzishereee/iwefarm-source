library;

String _p(int n) => n.toString().padLeft(2, '0');

String vnDateTime(dynamic raw, {String fallback = ''}) {
  if (raw == null) return fallback;
  final d = DateTime.tryParse(raw.toString());
  if (d == null) return raw.toString();
  final u = d.toUtc();
  return '${_p(u.day)}/${_p(u.month)}/${u.year} ${_p(u.hour)}:${_p(u.minute)}';
}

String vnDate(dynamic raw, {String fallback = ''}) {
  if (raw == null) return fallback;
  final d = DateTime.tryParse(raw.toString());
  if (d == null) return raw.toString();
  final u = d.toUtc();
  return '${_p(u.day)}/${_p(u.month)}/${u.year}';
}

DateTime? vnParse(dynamic raw) {
  if (raw == null) return null;
  final d = DateTime.tryParse(raw.toString());
  return d?.toUtc();
}

DateTime vnNow() => DateTime.now().toUtc().add(const Duration(hours: 7));

int? vnMinutesLeft(dynamic deadline) {
  final d = vnParse(deadline);
  if (d == null) return null;
  return d.difference(vnNow()).inMinutes;
}
