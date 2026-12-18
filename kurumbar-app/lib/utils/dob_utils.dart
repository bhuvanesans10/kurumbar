class DobMonthOption {
  const DobMonthOption({
    required this.value,
    required this.labelTa,
    required this.labelEn,
    required this.shortEn,
  });

  final int value;
  final String labelTa;
  final String labelEn;
  final String shortEn;
}

const List<DobMonthOption> kDobMonths = [
  DobMonthOption(
    value: 1,
    labelTa: '01 - ஜனவரி',
    labelEn: '01 - Jan',
    shortEn: 'Jan',
  ),
  DobMonthOption(
    value: 2,
    labelTa: '02 - பிப்ரவரி',
    labelEn: '02 - Feb',
    shortEn: 'Feb',
  ),
  DobMonthOption(
    value: 3,
    labelTa: '03 - மார்ச்',
    labelEn: '03 - Mar',
    shortEn: 'Mar',
  ),
  DobMonthOption(
    value: 4,
    labelTa: '04 - ஏப்ரல்',
    labelEn: '04 - Apr',
    shortEn: 'Apr',
  ),
  DobMonthOption(
    value: 5,
    labelTa: '05 - மே',
    labelEn: '05 - May',
    shortEn: 'May',
  ),
  DobMonthOption(
    value: 6,
    labelTa: '06 - ஜூன்',
    labelEn: '06 - Jun',
    shortEn: 'Jun',
  ),
  DobMonthOption(
    value: 7,
    labelTa: '07 - ஜூலை',
    labelEn: '07 - Jul',
    shortEn: 'Jul',
  ),
  DobMonthOption(
    value: 8,
    labelTa: '08 - ஆகஸ்ட்',
    labelEn: '08 - Aug',
    shortEn: 'Aug',
  ),
  DobMonthOption(
    value: 9,
    labelTa: '09 - செப்டம்பர்',
    labelEn: '09 - Sep',
    shortEn: 'Sep',
  ),
  DobMonthOption(
    value: 10,
    labelTa: '10 - அக்டோபர்',
    labelEn: '10 - Oct',
    shortEn: 'Oct',
  ),
  DobMonthOption(
    value: 11,
    labelTa: '11 - நவம்பர்',
    labelEn: '11 - Nov',
    shortEn: 'Nov',
  ),
  DobMonthOption(
    value: 12,
    labelTa: '12 - டிசம்பர்',
    labelEn: '12 - Dec',
    shortEn: 'Dec',
  ),
];

class ParsedIsoDate {
  const ParsedIsoDate({
    required this.year,
    required this.month,
    required this.day,
  });

  final int year;
  final int month;
  final int day;
}

bool isLeapYear(int year) =>
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0);

int getDaysInMonth(int month, {int? year}) {
  if (month == 2) {
    if (year == null) return 29;
    return isLeapYear(year) ? 29 : 28;
  }
  if (month == 4 || month == 6 || month == 9 || month == 11) {
    return 30;
  }
  return 31;
}

List<int> getEligibleBirthYears({
  int minAge = 18,
  int maxAge = 100,
  DateTime? referenceDate,
}) {
  final ref = referenceDate ?? DateTime.now();
  final maxYear = ref.year - minAge;
  final minYear = ref.year - maxAge;
  return [for (int y = maxYear; y >= minYear; y--) y];
}

ParsedIsoDate? parseIsoDate(String isoDate) {
  final match = RegExp(r'^(\d{4})-(\d{2})-(\d{2})$').firstMatch(isoDate.trim());
  if (match == null) return null;

  final year = int.parse(match.group(1)!);
  final month = int.parse(match.group(2)!);
  final day = int.parse(match.group(3)!);

  if (month < 1 || month > 12) return null;
  final maxDays = getDaysInMonth(month, year: year);
  if (day < 1 || day > maxDays) return null;

  return ParsedIsoDate(year: year, month: month, day: day);
}

String buildIsoDate(int year, int month, int day) {
  final maxDays = getDaysInMonth(month, year: year);
  final safeDay = day.clamp(1, maxDays);
  final y = year.toString().padLeft(4, '0');
  final m = month.toString().padLeft(2, '0');
  final d = safeDay.toString().padLeft(2, '0');
  return '$y-$m-$d';
}

int? calculateAgeFromIso(String isoDate, {DateTime? referenceDate}) {
  final parsed = parseIsoDate(isoDate);
  if (parsed == null) return null;

  final ref = referenceDate ?? DateTime.now();
  var age = ref.year - parsed.year;
  if (ref.month < parsed.month ||
      (ref.month == parsed.month && ref.day < parsed.day)) {
    age -= 1;
  }
  return age;
}

String formatDobDisplay(String isoDate) {
  final parsed = parseIsoDate(isoDate);
  if (parsed == null) return isoDate;
  final monthInfo = kDobMonths[parsed.month - 1];
  final dayStr = parsed.day.toString().padLeft(2, '0');
  return '$dayStr-${monthInfo.shortEn}-${parsed.year}';
}

List<DobMonthOption> getEligibleMonths({
  int? year,
  int minAge = 18,
  DateTime? referenceDate,
}) {
  final ref = referenceDate ?? DateTime.now();
  final cutoffYear = ref.year - minAge;
  if (year != null && year == cutoffYear) {
    return kDobMonths.where((m) => m.value <= ref.month).toList();
  }
  return kDobMonths;
}

int getEligibleMaxDays({
  required int month,
  int? year,
  int minAge = 18,
  DateTime? referenceDate,
}) {
  final maxDays = getDaysInMonth(month, year: year);
  final ref = referenceDate ?? DateTime.now();
  final cutoffYear = ref.year - minAge;
  if (year != null && year == cutoffYear && month == ref.month) {
    return ref.day < maxDays ? ref.day : maxDays;
  }
  return maxDays;
}

bool isValidIndianMobile(String rawPhone) {
  return RegExp(r'^[6-9]\d{9}$').hasMatch(rawPhone.trim());
}

String maskPhoneNumber(String rawPhone) {
  final digits = rawPhone.replaceAll(RegExp(r'\D'), '');
  if (digits.length < 6) return '**********';
  return '${digits.substring(0, 5)}*****';
}

String formatBirthTimeDigits(String raw) {
  var digits = raw.replaceAll(RegExp(r'\D'), '');
  if (digits.length > 4) {
    digits = digits.substring(0, 4);
  }
  if (digits.length <= 2) return digits;
  return '${digits.substring(0, 2)}:${digits.substring(2)}';
}

bool isValidBirthTime12h(String formatted) {
  return RegExp(r'^(0[1-9]|1[0-2]):[0-5]\d$').hasMatch(formatted.trim());
}
