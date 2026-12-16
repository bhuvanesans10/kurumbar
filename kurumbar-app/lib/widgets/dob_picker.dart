import 'package:flutter/material.dart';
import 'package:kurumbar/utils/design_system.dart';
import 'package:kurumbar/utils/dob_utils.dart';

/// User-friendly Year -> Month -> Day date picker with dynamic age cutoffs
/// (e.g., 21+ for Men, 18+ for Women, or 0+ for Horoscope dates).
class DateOfBirthPicker extends StatefulWidget {
  const DateOfBirthPicker({
    super.key,
    required this.value,
    required this.onChanged,
    required this.isTa,
    this.minAge = 18,
    this.maxAge = 100,
    this.labelTa,
    this.labelEn,
    this.helperTa,
    this.helperEn,
    this.showAgeBadge = true,
    this.referenceDate,
  });

  final String value;
  final ValueChanged<String> onChanged;
  final bool isTa;
  final int minAge;
  final int maxAge;
  final String? labelTa;
  final String? labelEn;
  final String? helperTa;
  final String? helperEn;
  final bool showAgeBadge;
  final DateTime? referenceDate;

  @override
  State<DateOfBirthPicker> createState() => _DateOfBirthPickerState();
}

class _DateOfBirthPickerState extends State<DateOfBirthPicker> {
  int? _day;
  int? _month;
  int? _year;

  @override
  void initState() {
    super.initState();
    _syncFromValue(widget.value);
  }

  @override
  void didUpdateWidget(covariant DateOfBirthPicker oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value) {
      if (widget.value.isEmpty) {
        _day = null;
        _month = null;
        _year = null;
      } else {
        _syncFromValue(widget.value);
      }
    }
  }

  void _syncFromValue(String iso) {
    final parsed = parseIsoDate(iso);
    if (parsed != null) {
      _day = parsed.day;
      _month = parsed.month;
      _year = parsed.year;
    }
  }

  void _updateParts({int? day, int? month, int? year}) {
    var nextDay = day ?? _day;
    var nextMonth = month ?? _month;
    final nextYear = year ?? _year;

    final eligibleMonths = getEligibleMonths(
      year: nextYear,
      minAge: widget.minAge,
      referenceDate: widget.referenceDate,
    );
    if (nextMonth != null && !eligibleMonths.any((m) => m.value == nextMonth)) {
      nextMonth = eligibleMonths.last.value;
    }

    if (nextDay != null && nextMonth != null) {
      final maxDays = getEligibleMaxDays(
        month: nextMonth,
        year: nextYear,
        minAge: widget.minAge,
        referenceDate: widget.referenceDate,
      );
      if (nextDay > maxDays) {
        nextDay = maxDays;
      }
    }

    setState(() {
      _day = nextDay;
      _month = nextMonth;
      _year = nextYear;
    });

    if (nextDay != null && nextMonth != null && nextYear != null) {
      widget.onChanged(buildIsoDate(nextYear, nextMonth, nextDay));
    } else if (widget.value.isNotEmpty) {
      widget.onChanged('');
    }
  }

  InputDecoration _dropdownDecor() {
    return InputDecoration(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: KurumbarDesignSystem.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: KurumbarDesignSystem.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(
          color: KurumbarDesignSystem.primaryGreen,
          width: 2,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final eligibleYears = getEligibleBirthYears(
      minAge: widget.minAge,
      maxAge: widget.maxAge,
      referenceDate: widget.referenceDate,
    );
    final selectedYearInList = _year != null && eligibleYears.contains(_year)
        ? _year
        : null;

    final eligibleMonths = getEligibleMonths(
      year: selectedYearInList,
      minAge: widget.minAge,
      referenceDate: widget.referenceDate,
    );
    final selectedMonthInList =
        _month != null && eligibleMonths.any((m) => m.value == _month)
        ? _month
        : null;

    final maxDays = getEligibleMaxDays(
      month: selectedMonthInList ?? 1,
      year: selectedYearInList,
      minAge: widget.minAge,
      referenceDate: widget.referenceDate,
    );
    final selectedDayInList = _day != null && _day! <= maxDays ? _day : null;

    final completeIso = (_day != null && _month != null && _year != null)
        ? buildIsoDate(_year!, _month!, _day!)
        : '';
    final age = completeIso.isNotEmpty
        ? calculateAgeFromIso(completeIso, referenceDate: widget.referenceDate)
        : null;
    final isUnderage = age != null && age < widget.minAge;

    final defaultLabelTa = widget.minAge > 0
        ? 'பிறந்த தேதி (${widget.minAge}+ வயது) *'
        : 'தேதி (Date) *';
    final defaultLabelEn = widget.minAge > 0
        ? 'Date of Birth (${widget.minAge}+ yrs) *'
        : 'Date (Year / Month / Day) *';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(
              Icons.calendar_month,
              size: 16,
              color: KurumbarDesignSystem.primaryGreen,
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                widget.isTa
                    ? (widget.labelTa ?? defaultLabelTa)
                    : (widget.labelEn ?? defaultLabelEn),
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: KurumbarDesignSystem.textPrimary,
                ),
              ),
            ),
          ],
        ),
        if ((widget.isTa && widget.helperTa != null) ||
            (!widget.isTa && widget.helperEn != null)) ...[
          const SizedBox(height: 3),
          Text(
            widget.isTa ? widget.helperTa! : widget.helperEn!,
            style: const TextStyle(
              fontSize: 11,
              color: KurumbarDesignSystem.textSecondary,
            ),
          ),
        ],
        const SizedBox(height: 8),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 1. Year
            Expanded(
              flex: 4,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.isTa ? 'ஆண்டு (Year)' : 'Year',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: KurumbarDesignSystem.primaryDark,
                    ),
                  ),
                  const SizedBox(height: 4),
                  DropdownButtonFormField<int>(
                    key: ValueKey(
                      'dob_year_${widget.minAge}_$selectedYearInList',
                    ),
                    initialValue: selectedYearInList,
                    isExpanded: true,
                    hint: Text(
                      widget.isTa ? 'ஆண்டு' : 'YYYY',
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 13),
                    ),
                    decoration: _dropdownDecor(),
                    items: eligibleYears
                        .map(
                          (y) => DropdownMenuItem<int>(
                            value: y,
                            child: Text(
                              '$y',
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        )
                        .toList(),
                    onChanged: (val) => _updateParts(year: val),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            // 2. Month
            Expanded(
              flex: 5,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.isTa ? 'மாதம் (Month)' : 'Month',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: KurumbarDesignSystem.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  DropdownButtonFormField<int>(
                    key: ValueKey(
                      'dob_month_${eligibleMonths.length}_$selectedMonthInList',
                    ),
                    initialValue: selectedMonthInList,
                    isExpanded: true,
                    hint: Text(
                      widget.isTa ? 'மாதம்' : 'Month',
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12.5),
                    ),
                    decoration: _dropdownDecor(),
                    items: eligibleMonths
                        .map(
                          (m) => DropdownMenuItem<int>(
                            value: m.value,
                            child: Text(
                              widget.isTa ? m.labelTa : m.labelEn,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 12.5),
                            ),
                          ),
                        )
                        .toList(),
                    onChanged: (val) => _updateParts(month: val),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            // 3. Day
            Expanded(
              flex: 3,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.isTa ? 'நாள் (Day)' : 'Day',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: KurumbarDesignSystem.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  DropdownButtonFormField<int>(
                    key: ValueKey('dob_day_${maxDays}_$selectedDayInList'),
                    initialValue: selectedDayInList,
                    isExpanded: true,
                    hint: Text(
                      widget.isTa ? 'நாள்' : 'DD',
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 13),
                    ),
                    decoration: _dropdownDecor(),
                    items: [
                      for (int d = 1; d <= maxDays; d++)
                        DropdownMenuItem<int>(
                          value: d,
                          child: Text(
                            d.toString().padLeft(2, '0'),
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                    ],
                    onChanged: (val) => _updateParts(day: val),
                  ),
                ],
              ),
            ),
          ],
        ),
        if (completeIso.isNotEmpty && age != null) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: isUnderage
                  ? Colors.red.shade50
                  : KurumbarDesignSystem.primaryGreenLight,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(
                color: isUnderage
                    ? Colors.red.shade300
                    : KurumbarDesignSystem.primaryGreen.withValues(alpha: 0.35),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    widget.isTa
                        ? 'தேதி: ${formatDobDisplay(completeIso)}'
                        : 'Selected: ${formatDobDisplay(completeIso)}',
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: isUnderage
                          ? Colors.red.shade800
                          : KurumbarDesignSystem.primaryDark,
                    ),
                  ),
                ),
                if (widget.showAgeBadge) ...[
                  const SizedBox(width: 8),
                  Text(
                    widget.isTa ? 'வயது: $age' : 'Age: $age yrs',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: isUnderage
                          ? Colors.red.shade800
                          : KurumbarDesignSystem.primaryGreen,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
        if (isUnderage) ...[
          const SizedBox(height: 6),
          Text(
            widget.isTa
                ? 'குறைந்தது ${widget.minAge} வயது நிரம்பியிருக்க வேண்டும்'
                : 'Must be at least ${widget.minAge} years old',
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: Colors.red.shade700,
            ),
          ),
        ],
      ],
    );
  }
}
