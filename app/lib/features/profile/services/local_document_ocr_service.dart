import 'dart:io';
import 'package:vision_text_recognition/vision_text_recognition.dart';

class LocalDocumentOcrService {
  static final RegExp _datePattern = RegExp(
    r'(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})',
  );

  static const List<String> _allLabels = [
    'so',
    'số',
    'no',
    'id',
    'ho va ten',
    'họ và tên',
    'full name',
    'name',
    'ngay sinh',
    'ngày sinh',
    'date of birth',
    'dob',
    'gioi tinh',
    'giới tính',
    'sex',
    'quoc tich',
    'quốc tịch',
    'nationality',
    'que quan',
    'quê quán',
    'place of origin',
    'noi thuong tru',
    'nơi thường trú',
    'place of residence',
    'address',
    'ngay cap',
    'ngày cấp',
    'date of issue',
    'co gia tri den',
    'có giá trị đến',
    'date of expiry',
    'expiry',
    'noi cap',
    'nơi cấp',
    'place of issue',
  ];

  static Future<Map<String, dynamic>> recognize(
    File image, {
    bool isFront = true,
  }) async {
    try {
      final imageBytes = await image.readAsBytes();
      final result = await VisionTextRecognition.recognizeText(imageBytes);

      final data = _parseVietnameseIdText(result.fullText, isFront: isFront);
      final hasAnyField = [
        'id_number',
        'full_name',
        'dob',
        'gender',
        'address',
        'issue_date',
        'expiry_date',
        'issue_place',
      ].any((key) => data[key]?.toString().trim().isNotEmpty == true);

      return {
        'success': hasAnyField,
        'data': data,
        'message':
            hasAnyField
                ? 'OCR thành công'
                : 'Không đọc được thông tin rõ ràng, vui lòng nhập tay',
      };
    } catch (e) {
      return {
        'success': false,
        'data': <String, dynamic>{},
        'message': 'Không OCR được ảnh: $e',
      };
    }
  }

  static Map<String, dynamic> _parseVietnameseIdText(
    String rawText, {
    bool isFront = true,
  }) {
    final lines =
        rawText
            .replaceAll('\r', '\n')
            .split('\n')
            .map((line) => line.replaceAll(RegExp(r'\s+'), ' ').trim())
            .where((line) => line.isNotEmpty)
            .toList();
    final normalizedText = lines.join('\n');

    final mrzData = _parseMrz(lines);

    final issuePlace = _findMultiLineValue(lines, const [
      'nơi cấp',
      'noi cap',
      'place of issue',
    ], maxLines: 2);

    final allDates =
        _datePattern
            .allMatches(normalizedText)
            .map((match) => _normalizeDate(match.group(0)!))
            .whereType<String>()
            .toSet()
            .toList();

    if (!isFront) {
      final idNumber =
          (mrzData != null && (mrzData['id_number'] ?? '').isNotEmpty)
              ? mrzData['id_number']!
              : _findIdNumber(normalizedText);

      final fullName =
          (mrzData != null && (mrzData['full_name'] ?? '').isNotEmpty)
              ? mrzData['full_name']!
              : '';

      final dob =
          (mrzData != null && (mrzData['dob'] ?? '').isNotEmpty)
              ? mrzData['dob']!
              : '';

      final gender =
          (mrzData != null && (mrzData['gender'] ?? '').isNotEmpty)
              ? mrzData['gender']!
              : '';

      final expiryDate =
          (mrzData != null && (mrzData['expiry_date'] ?? '').isNotEmpty)
              ? mrzData['expiry_date']!
              : '';

      String issueDate = '';
      for (var rawDate in allDates) {
        if (rawDate != dob && rawDate != expiryDate) {
          issueDate = rawDate;
          break;
        }
      }

      return {
        'id_number': idNumber,
        'full_name': fullName,
        'dob': dob,
        'gender': gender,
        'address': '',
        'issue_date': issueDate,
        'expiry_date': expiryDate,
        'issue_place': issuePlace,
        'raw_text': rawText,
      };
    }

    final idNumber =
        (mrzData != null && (mrzData['id_number'] ?? '').isNotEmpty)
            ? mrzData['id_number']!
            : _findIdNumber(normalizedText);

    final fullName =
        (mrzData != null && (mrzData['full_name'] ?? '').isNotEmpty)
            ? mrzData['full_name']!
            : _findFullName(lines);

    String dob =
        (mrzData != null && (mrzData['dob'] ?? '').isNotEmpty) ? mrzData['dob']! : '';
    String expiryDate =
        (mrzData != null && (mrzData['expiry_date'] ?? '').isNotEmpty)
            ? mrzData['expiry_date']!
            : '';
    String issueDate = '';

    if (dob.isNotEmpty) {
      allDates.remove(dob);
    } else {
      final dobFound = _findDateByLabels(lines, const [
        'ngày sinh',
        'ngay sinh',
        'date of birth',
        'dob',
      ]);
      if (dobFound != null) {
        dob = dobFound;
        allDates.remove(dob);
      }
    }

    if (expiryDate.isNotEmpty) {
      allDates.remove(expiryDate);
    } else {
      final expiryFound = _findDateByLabels(lines, const [
        'có giá trị đến',
        'co gia tri den',
        'date of expiry',
        'expiry',
      ]);
      if (expiryFound != null) {
        expiryDate = expiryFound;
        allDates.remove(expiryDate);
      }
    }

    final issueFound = _findDateByLabels(lines, const [
      'ngày cấp',
      'ngay cap',
      'date of issue',
    ]);
    if (issueFound != null) {
      issueDate = issueFound;
      allDates.remove(issueDate);
    }

    if (allDates.isNotEmpty) {
      if (dob.isEmpty) {
        allDates.sort();
        dob = allDates.first;
        allDates.remove(dob);
      }
    }

    if (allDates.isNotEmpty) {
      final hasBackKeywords = _containsAny(normalizedText, const [
        'ngày cấp',
        'ngay cap',
        'cục trưởng',
        'cuc truong',
        'giám đốc',
        'giam doc',
        'công an',
        'cong an',
      ]);

      if (hasBackKeywords) {
        if (issueDate.isEmpty && allDates.isNotEmpty) {
          issueDate = allDates.first;
        }
      } else {
        if (expiryDate.isEmpty && allDates.isNotEmpty) {
          expiryDate = allDates.first;
        }
      }
    }

    final gender =
        (mrzData != null && (mrzData['gender'] ?? '').isNotEmpty)
            ? mrzData['gender']!
            : _normalizeGender(
              _findValue(lines, const ['giới tính', 'gioi tinh', 'sex']),
            );

    final rawAddress = _findMultiLineValue(
      lines,
      const [
        'nơi thường trú',
        'noi thuong tru',
        'place of residence',
        'address',
      ],
      maxLines: 3,
      isAddress: true,
    );

    final address = _cleanAddress(rawAddress);

    var finalExpiryDate = expiryDate;
    var finalIssueDate = issueDate;
    if (dob.isNotEmpty) {
      if (finalExpiryDate == dob) {
        finalExpiryDate = '';
      }
      if (finalIssueDate == dob) {
        finalIssueDate = '';
      }
    }

    return {
      'id_number': idNumber,
      'full_name': fullName,
      'dob': dob,
      'gender': gender,
      'address': address,
      'issue_date': finalIssueDate,
      'expiry_date': finalExpiryDate,
      'issue_place': issuePlace,
      'raw_text': rawText,
    };
  }

  static Map<String, String>? _parseMrz(List<String> lines) {
    for (int i = 0; i < lines.length - 2; i++) {
      final line1 = lines[i].replaceAll(' ', '').toUpperCase();
      final line2 = lines[i + 1].replaceAll(' ', '').toUpperCase();
      final line3 = lines[i + 2].replaceAll(' ', '').toUpperCase();

      final cleanLine1 = line1.replaceAll(RegExp(r'[^A-Z0-9<]'), '');
      final cleanLine2 = line2.replaceAll(RegExp(r'[^A-Z0-9<]'), '');
      final cleanLine3 = line3.replaceAll(RegExp(r'[^A-Z0-9<]'), '');

      if (cleanLine1.length < 20 || cleanLine2.length < 20) continue;

      final hasVnm =
          cleanLine1.contains('VNM') ||
          cleanLine2.contains('VNM') ||
          cleanLine1.contains('YNM') ||
          cleanLine2.contains('YNM');
      final digitCount1 = cleanLine1.replaceAll(RegExp(r'[^\d]'), '').length;
      final digitCount2 = cleanLine2.replaceAll(RegExp(r'[^\d]'), '').length;

      if ((hasVnm || digitCount1 >= 10) && digitCount2 >= 10) {
        String name = '';
        final mrzNameLine = cleanLine3.replaceAll(RegExp(r'[«»\(\)\[\]]'), '<');
        final namePart = mrzNameLine.replaceAll(RegExp(r'<+$'), '');
        final nameChunks = namePart.split('<<');
        if (nameChunks.isNotEmpty) {
          final surname = nameChunks[0].replaceAll('<', ' ').trim();
          final givenNames =
              nameChunks.length > 1
                  ? nameChunks[1].replaceAll('<', ' ').trim()
                  : '';
          name = '$surname $givenNames'.replaceAll(RegExp(r'\s+'), ' ').trim();
        }

        String idNumber = '';
        if (cleanLine1.length >= 27) {
          final rawId = cleanLine1.substring(15, 27);
          idNumber = rawId
              .replaceAll('O', '0')
              .replaceAll('o', '0')
              .replaceAll('I', '1')
              .replaceAll('l', '1')
              .replaceAll(RegExp(r'[^\d]'), '');
        }
        if (idNumber.length != 12) {
          final allDigits = cleanLine1.replaceAll(RegExp(r'[^\d]'), '');
          if (allDigits.length >= 12) {
            idNumber = allDigits.substring(allDigits.length - 12);
          } else {
            idNumber = allDigits;
          }
        }

        String dob = '';
        String gender = '';
        String expiry = '';

        if (cleanLine2.length >= 15) {
          final dobStr = cleanLine2
              .substring(0, 6)
              .replaceAll('O', '0')
              .replaceAll('o', '0')
              .replaceAll('I', '1')
              .replaceAll('l', '1');
          if (RegExp(r'^\d{6}$').hasMatch(dobStr)) {
            final yy = int.tryParse(dobStr.substring(0, 2)) ?? 0;
            final mm = dobStr.substring(2, 4);
            final dd = dobStr.substring(4, 6);
            final currentYear = DateTime.now().year % 100;
            final century = (yy <= currentYear) ? '20' : '19';
            dob = '$century${dobStr.substring(0, 2)}-$mm-$dd';
          }

          final genderChar = cleanLine2[7];
          if (genderChar == 'F' || genderChar == '0' || genderChar == 'O') {
            gender = 'female';
          } else if (genderChar == 'M' ||
              genderChar == '1' ||
              genderChar == 'I') {
            gender = 'male';
          }

          final expiryStr = cleanLine2
              .substring(8, 14)
              .replaceAll('O', '0')
              .replaceAll('o', '0')
              .replaceAll('I', '1')
              .replaceAll('l', '1');
          if (RegExp(r'^\d{6}$').hasMatch(expiryStr)) {
            final mm = expiryStr.substring(2, 4);
            final dd = expiryStr.substring(4, 6);
            expiry = '20${expiryStr.substring(0, 2)}-$mm-$dd';
          }
        }

        return {
          'full_name': name,
          'id_number': idNumber,
          'dob': dob,
          'gender': gender,
          'expiry_date': expiry,
        };
      }
    }
    return null;
  }

  static String _cleanNameCandidate(String text) {
    var cleaned = text.trim();
    cleaned = cleaned.replaceAll(RegExp(r'[:：\-/,._|<>«»\\\[\]\{\}]'), ' ');
    cleaned = cleaned.replaceAll(RegExp(r'\s+'), ' ').trim();
    return cleaned;
  }

  static String _findFullName(List<String> lines) {
    int labelIndex = -1;
    for (var i = 0; i < lines.length; i++) {
      if (_containsAny(lines[i], const [
        'họ và tên',
        'ho va ten',
        'full name',
      ])) {
        labelIndex = i;
        final value = _valueAfterLabel(lines[i], const [
          'họ và tên',
          'ho va ten',
          'full name',
        ]);
        final cleanedValue = _cleanNameCandidate(value).toUpperCase();
        if (cleanedValue.isNotEmpty && _isValidName(cleanedValue)) {
          return cleanedValue;
        }
      }
    }

    if (labelIndex != -1) {
      for (var i = 1; i <= 3; i++) {
        final nextIdx = labelIndex + i;
        if (nextIdx < lines.length) {
          final candidate = _cleanNameCandidate(lines[nextIdx]).toUpperCase();
          if (_isValidName(candidate)) {
            return candidate;
          }
        }
      }

      for (var i = 1; i <= 2; i++) {
        final prevIdx = labelIndex - i;
        if (prevIdx >= 0) {
          final candidate = _cleanNameCandidate(lines[prevIdx]).toUpperCase();
          if (_isValidName(candidate)) {
            return candidate;
          }
        }
      }
    }

    for (final line in lines) {
      final candidate = _cleanNameCandidate(line).toUpperCase();
      if (_isValidName(candidate)) {
        return candidate;
      }
    }

    return '';
  }

  static bool _isValidName(String text) {
    final cleaned = text.trim();
    if (cleaned.isEmpty) return false;

    if (cleaned != cleaned.toUpperCase()) return false;

    if (RegExp(r'\d').hasMatch(cleaned)) return false;

    if (cleaned.length < 3) return false;

    final lower = cleaned.toLowerCase();
    const blacklist = [
      'cộng hòa',
      'cong hoa',
      'độc lập',
      'doc lap',
      'tự do',
      'tu do',
      'hạnh phúc',
      'hanh phuc',
      'căn cước',
      'can cuoc',
      'công dân',
      'cong dan',
      'citizen',
      'identity',
      'ngày sinh',
      'ngay sinh',
      'birth',
      'sex',
      'giới tính',
      'gioi tinh',
      'quốc tịch',
      'quoc tich',
      'nationality',
      'quê quán',
      'que quan',
      'origin',
      'thường trú',
      'thuong tru',
      'residence',
      'có giá trị',
      'co gia tri',
      'expiry',
      'nơi cấp',
      'noi cap',
      'issue',
      'giám đốc',
      'giam doc',
      'cục trưởng',
      'cuc truong',
      'viet nam',
      'vietnam',
      'republic',
      'socialist',
      'independent',
      'freedom',
      'happiness',
      'quốc hiệu',
      'quoc hieu',
      'tiêu ngữ',
      'tieu ngu',
      'không thời hạn',
      'khong thoi han',
      'phạm công nguyên',
      'nguyễn duy ngọc',
      'tô lâm',
      'trần quốc tỏ',
      'lương tam quang',
      'pham cong nguyen',
      'nguyen duy ngoc',
      'to lam',
      'tran quoc to',
      'luong tam quang',
      'cảnh sát',
      'canh sat',
      'quản lý hành chính',
      'quan ly hanh chinh',
      'trật tự xã hội',
      'trat tu xa hoi',
      'director general',
      'police department',
      'social order',
      'ministry of public security',
      'bộ công an',
      'bo cong an',
      'ngón trỏ',
      'ngon tro',
      'nhận dạng',
      'nhan dang',
    ];

    for (final word in blacklist) {
      if (lower.contains(word)) return false;
    }

    return true;
  }

  static String _cleanAddress(String text) {
    if (text.isEmpty) return '';

    final parts = text.split(RegExp(r'[,;\n]'));
    final cleanedParts = <String>[];

    for (var part in parts) {
      var cleaned = part.trim();

      cleaned = cleaned.replaceAll(
        RegExp(r'\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}'),
        '',
      );
      cleaned = cleaned.replaceAll(RegExp(r'\d{4}-\d{2}-\d{2}'), '');

      final noisePatterns = [
        RegExp(r'có giá trị đến', caseSensitive: false),
        RegExp(r'co gia tri den', caseSensitive: false),
        RegExp(r'date of expiry', caseSensitive: false),
        RegExp(r'date ofbxping', caseSensitive: false),
        RegExp(r'date of exp', caseSensitive: false),
        RegExp(r'expiry', caseSensitive: false),
        RegExp(r'nơi thường trú', caseSensitive: false),
        RegExp(r'noi thuong tru', caseSensitive: false),
        RegExp(r'place of residence', caseSensitive: false),
        RegExp(r'residence', caseSensitive: false),
        RegExp(r'đăng ký', caseSensitive: false),
        RegExp(r'dang ky', caseSensitive: false),
      ];

      for (final pattern in noisePatterns) {
        cleaned = cleaned.replaceAll(pattern, '');
      }

      cleaned = cleaned.replaceFirst(RegExp(r'^[\s:：\-/,]+'), '').trim();
      cleaned = cleaned.replaceFirst(RegExp(r'[\s:：\-/,]+$'), '').trim();

      if (cleaned.isNotEmpty && RegExp(r'[a-zA-ZÀ-ỹ]').hasMatch(cleaned)) {
        cleanedParts.add(cleaned);
      }
    }

    return cleanedParts.join(', ');
  }

  static String _findIdNumber(String text) {
    final labeled = RegExp(
      r'(?:số|so|no\.?|id(?:\s*number)?)[^\d]*(\d{9,12})',
      caseSensitive: false,
      unicode: true,
      dotAll: true,
    ).firstMatch(text);
    if (labeled != null) return labeled.group(1) ?? '';

    final twelveDigits = RegExp(r'\b\d{12}\b').firstMatch(text);
    if (twelveDigits != null) return twelveDigits.group(0) ?? '';

    final nineDigits = RegExp(r'\b\d{9}\b').firstMatch(text);
    return nineDigits?.group(0) ?? '';
  }

  static String _findValue(List<String> lines, List<String> labels) {
    return _findMultiLineValue(lines, labels, maxLines: 1);
  }

  static String _findMultiLineValue(
    List<String> lines,
    List<String> labels, {
    required int maxLines,
    bool isAddress = false,
  }) {
    for (var index = 0; index < lines.length; index++) {
      final line = lines[index];
      if (!_containsAny(line, labels)) continue;

      final sameLine = _valueAfterLabel(line, labels);
      final values = <String>[];
      if (sameLine.isNotEmpty && !_looksLikeOnlyLabel(sameLine)) {
        values.add(sameLine);
      }

      for (
        var nextIndex = index + 1;
        nextIndex < lines.length && values.length < maxLines;
        nextIndex++
      ) {
        final candidate = lines[nextIndex].trim();
        if (candidate.isEmpty) break;

        if (!isAddress) {
          if (_containsAny(candidate, _allLabels)) break;
        } else {
          final startsWithLabel = _allLabels.any(
            (label) =>
                candidate.toLowerCase().startsWith(label.toLowerCase()) ||
                candidate.toLowerCase().startsWith('số') ||
                candidate.toLowerCase().startsWith('họ và tên'),
          );
          if (startsWithLabel) break;
        }

        values.add(candidate);
      }

      if (values.isNotEmpty) return values.join(', ');
    }

    return '';
  }

  static String? _findDateByLabels(List<String> lines, List<String> labels) {
    for (var index = 0; index < lines.length; index++) {
      final line = lines[index];
      if (!_containsAny(line, labels)) continue;

      final sameLineDate = _firstDate(line);
      if (sameLineDate != null) return sameLineDate;

      if (index + 1 < lines.length) {
        final nextLineDate = _firstDate(lines[index + 1]);
        if (nextLineDate != null) return nextLineDate;
      }
    }

    return null;
  }

  static String _valueAfterLabel(String line, List<String> labels) {
    final lowerLine = line.toLowerCase();
    String? matchedLabel;
    var labelStart = -1;

    for (final label in labels) {
      final index = lowerLine.indexOf(label.toLowerCase());
      if (index >= 0 && (labelStart == -1 || index < labelStart)) {
        labelStart = index;
        matchedLabel = label;
      }
    }

    if (matchedLabel == null) return '';

    final colonIndex = line.indexOf(':', labelStart);
    final value =
        colonIndex >= 0
            ? line.substring(colonIndex + 1)
            : line.substring(labelStart + matchedLabel.length);

    return value.replaceFirst(RegExp(r'^[\s:：\-/]+'), '').trim();
  }

  static bool _containsAny(String value, List<String> needles) {
    final lowerValue = value.toLowerCase();
    return needles.any((needle) => lowerValue.contains(needle.toLowerCase()));
  }

  static bool _looksLikeOnlyLabel(String value) {
    final lowerValue = value.toLowerCase();
    return _allLabels.any((label) => lowerValue == label.toLowerCase()) ||
        lowerValue.startsWith('/ ');
  }

  static String? _firstDate(String value) {
    final match = _datePattern.firstMatch(value);
    if (match == null) return null;
    return _normalizeDate(match.group(0)!);
  }

  static String? _normalizeDate(String value) {
    final match = _datePattern.firstMatch(value);
    if (match == null) return null;

    final day = match.group(1)!.padLeft(2, '0');
    final month = match.group(2)!.padLeft(2, '0');
    final year = match.group(3)!;
    return '$year-$month-$day';
  }

  static String _normalizeGender(String value) {
    final normalized = value.toLowerCase().trim();
    if (normalized.isEmpty) return '';
    if (normalized.contains('nữ') ||
        normalized == 'nu' ||
        normalized.contains('female')) {
      return 'female';
    }
    if (normalized.contains('nam') || normalized.contains('male')) {
      return 'male';
    }
    return value;
  }
}
