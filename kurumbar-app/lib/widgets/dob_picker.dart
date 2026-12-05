import 'package:flutter/material.dart';
import 'package:kurumbar/utils/design_system.dart';
import 'package:kurumbar/utils/dob_utils.dart';

/// User-friendly Day / Month / Year Date of Birth picker with a decade-grouped
/// Year bottom sheet so users can select any birth year in 2 taps.
class DateOfBirthPicker extends StatefulWidget {
  const DateOfBirthPicker({
    super.key,
    required this.value,
    required this.onChanged,
    required this.isTa,
    this.minAge = 18,
    this.maxAge = 100,
  });

  final String value;
  final ValueChanged<String> onChanged;
  final bool isTa;
  final int minAge;
  final int maxAge;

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
    if (oldWidget.value != widget.value && widget.value.isNotEmpty) {
      _syncFromValue(widget.value);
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
    final nextMonth = month ?? _month;
    final nextYear = year ?? _year;

    if (nextDay != null && nextMonth != null) {
      final maxDays = getDaysInMonth(nextMonth, year: nextYear);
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

  Future<void> _openYearPickerModal() async {
    final years = getEligibleBirthYears(
      minAge: widget.minAge,
      maxAge: widget.maxAge,
    );

    final Map<int, List<int>> decades = {};
    for (final y in years) {
      final d = (y ~/ 10) * 10;
      decades.putIfAbsent(d, () => <int>[]).add(y);
    }
    final decadeKeys = decades.keys.toList();
    int activeDecade = _year != null
        ? ((_year! ~/ 10) * 10)
        : (decadeKeys.contains(1990) ? 1990 : decadeKeys.first);
    if (!decades.containsKey(activeDecade)) {
      activeDecade = decadeKeys.first;
    }

    final chosen = await showModalBottomSheet<int>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final decadeYears = decades[activeDecade] ?? <int>[];
            return SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade300,
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      widget.isTa
                          ? 'பிறந்த ஆண்டைத் தேர்ந்தெடுக்கவும் (Select Birth Year)'
                          : 'Select Birth Year',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: KurumbarDesignSystem.primaryDark,
                      ),
                    ),
                    const SizedBox(height: 10),
                    // Quick Decade Selector Pills
                    SizedBox(
                      height: 38,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: decadeKeys.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 8),
                        itemBuilder: (_, idx) {
                          final dec = decadeKeys[idx];
                          final isSelected = dec == activeDecade;
                          return ChoiceChip(
                            label: Text(
                              '${dec}s',
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.bold,
                                color: isSelected
                                    ? Colors.white
                                    : KurumbarDesignSystem.primaryDark,
                              ),
                            ),
                            selected: isSelected,
                            selectedColor: KurumbarDesignSystem.primaryGreen,
                            backgroundColor: KurumbarDesignSystem.background,
                            onSelected: (_) =>
                                setModalState(() => activeDecade = dec),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 14),
                    // 4-column easy-tap Year Grid
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate:
                          const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 4,
                            mainAxisSpacing: 8,
                            crossAxisSpacing: 8,
                            childAspectRatio: 2.1,
                          ),
                      itemCount: decadeYears.length,
                      itemBuilder: (_, idx) {
                        final y = decadeYears[idx];
                        final selected = y == _year;
                        return InkWell(
                          onTap: () => Navigator.of(ctx).pop(y),
                          borderRadius: BorderRadius.circular(10),
                          child: Container(
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: selected
                                  ? KurumbarDesignSystem.primaryGreen
                                  : KurumbarDesignSystem.primaryGreenLight,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: selected
                                    ? KurumbarDesignSystem.primaryDark
                                    : KurumbarDesignSystem.primaryGreen
                                          .withValues(alpha: 0.25),
                              ),
                            ),
                            child: Text(
                              '$y',
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                                color: selected
                                    ? Colors.white
                                    : KurumbarDesignSystem.primaryDark,
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );

    if (chosen != null) {
      _updateParts(year: chosen);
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
    final maxDays = getDaysInMonth(_month ?? 1, year: _year);
    final completeIso = (_day != null && _month != null && _year != null)
        ? buildIsoDate(_year!, _month!, _day!)
        : '';
    final age = completeIso.isNotEmpty
        ? calculateAgeFromIso(completeIso)
        : null;
    final isUnderage = age != null && age < widget.minAge;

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
                    ? 'பிறந்த தேதி (Date of Birth) *'
                    : 'Date of Birth (Day / Month / Year) *',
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
        const SizedBox(height: 8),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Day
            Expanded(
              flex: 3,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.isTa ? 'நாள்' : 'Day',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: KurumbarDesignSystem.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  DropdownButtonFormField<int>(
                    key: ValueKey('dob_day_${maxDays}_$_day'),
                    initialValue: (_day != null && _day! <= maxDays)
                        ? _day
                        : null,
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
            const SizedBox(width: 8),
            // Month
            Expanded(
              flex: 5,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.isTa ? 'மாதம்' : 'Month',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: KurumbarDesignSystem.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  DropdownButtonFormField<int>(
                    key: ValueKey('dob_month_$_month'),
                    initialValue: _month,
                    isExpanded: true,
                    hint: Text(
                      widget.isTa ? 'மாதம்' : 'Month',
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12.5),
                    ),
                    decoration: _dropdownDecor(),
                    items: kDobMonths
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
            // Year (opens instant decade-tabbed Year Grid bottom sheet!)
            Expanded(
              flex: 4,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.isTa ? 'ஆண்டு' : 'Year',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: KurumbarDesignSystem.primaryDark,
                    ),
                  ),
                  const SizedBox(height: 4),
                  InkWell(
                    key: const Key('dob_year_button'),
                    onTap: _openYearPickerModal,
                    borderRadius: BorderRadius.circular(10),
                    child: Container(
                      height: 48,
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: _year != null
                              ? KurumbarDesignSystem.primaryGreen
                              : KurumbarDesignSystem.border,
                        ),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Text(
                              _year?.toString() ??
                                  (widget.isTa ? 'ஆண்டு' : 'YYYY'),
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 13.5,
                                fontWeight: _year != null
                                    ? FontWeight.w800
                                    : FontWeight.w500,
                                color: _year != null
                                    ? KurumbarDesignSystem.primaryDark
                                    : KurumbarDesignSystem.textSecondary,
                              ),
                            ),
                          ),
                          const Icon(
                            Icons.arrow_drop_down,
                            size: 20,
                            color: KurumbarDesignSystem.primaryGreen,
                          ),
                        ],
                      ),
                    ),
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
            ),
          ),
        ],
      ],
    );
  }
}
