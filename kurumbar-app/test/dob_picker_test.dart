import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kurumbar/utils/dob_utils.dart';
import 'package:kurumbar/widgets/dob_picker.dart';

void main() {
  group('dob_utils unit tests', () {
    test('isLeapYear handles 4, 100, and 400 year rules accurately', () {
      expect(isLeapYear(2000), isTrue);
      expect(isLeapYear(1996), isTrue);
      expect(isLeapYear(1900), isFalse);
      expect(isLeapYear(1997), isFalse);
    });

    test(
      'getDaysInMonth returns exact day limits for leap and non-leap years',
      () {
        expect(getDaysInMonth(2, year: 1996), equals(29));
        expect(getDaysInMonth(2, year: 1997), equals(28));
        expect(getDaysInMonth(4, year: 1997), equals(30));
        expect(getDaysInMonth(1, year: 1997), equals(31));
      },
    );

    test(
      'getEligibleBirthYears returns descending adult years for 18+ and 21+',
      () {
        final ref = DateTime(2026, 12, 16);
        final years18 = getEligibleBirthYears(
          minAge: 18,
          maxAge: 100,
          referenceDate: ref,
        );
        expect(years18.first, equals(2008));
        expect(years18.last, equals(1926));
        expect(years18.length, equals(83));

        final years21 = getEligibleBirthYears(
          minAge: 21,
          maxAge: 100,
          referenceDate: ref,
        );
        expect(years21.first, equals(2005));
      },
    );

    test(
      'getEligibleMonths and getEligibleMaxDays enforce cutoff month/day',
      () {
        final ref = DateTime(2026, 6, 15);
        final monthsCutoff = getEligibleMonths(
          year: 2005,
          minAge: 21,
          referenceDate: ref,
        );
        expect(
          monthsCutoff.map((m) => m.value).toList(),
          equals([1, 2, 3, 4, 5, 6]),
        );
        expect(
          getEligibleMaxDays(
            month: 6,
            year: 2005,
            minAge: 21,
            referenceDate: ref,
          ),
          equals(15),
        );
      },
    );

    test('calculateAgeFromIso checks exact month and day boundaries', () {
      final ref = DateTime(2026, 12, 5);
      expect(calculateAgeFromIso('2008-12-05', referenceDate: ref), equals(18));
      expect(calculateAgeFromIso('2008-12-06', referenceDate: ref), equals(17));
      expect(calculateAgeFromIso('1996-02-29', referenceDate: ref), equals(30));
      expect(calculateAgeFromIso('1997-02-29', referenceDate: ref), isNull);
    });

    test('buildIsoDate clamps day when switching to shorter months', () {
      expect(buildIsoDate(1996, 2, 31), equals('1996-02-29'));
      expect(buildIsoDate(1997, 2, 31), equals('1997-02-28'));
      expect(formatDobDisplay('1998-08-14'), equals('14-Aug-1998'));
    });

    test(
      'isValidIndianMobile and maskPhoneNumber validate and mask properly',
      () {
        expect(isValidIndianMobile('9876543210'), isTrue);
        expect(isValidIndianMobile('6000000000'), isTrue);
        expect(isValidIndianMobile('1234567890'), isFalse);
        expect(isValidIndianMobile('98765'), isFalse);
        expect(maskPhoneNumber('9876543210'), equals('98765*****'));
      },
    );

    test('formatBirthTimeDigits and isValidBirthTime12h format 4 digits with colon', () {
      expect(formatBirthTimeDigits('01'), equals('01'));
      expect(formatBirthTimeDigits('0135'), equals('01:35'));
      expect(formatBirthTimeDigits('01:3599'), equals('01:35'));
      expect(isValidBirthTime12h('01:35'), isTrue);
      expect(isValidBirthTime12h('12:59'), isTrue);
      expect(isValidBirthTime12h('13:00'), isFalse);
      expect(isValidBirthTime12h('01:60'), isFalse);
      expect(isValidBirthTime12h('01:3'), isFalse);
    });
  });

  group('DateOfBirthPicker widget tests', () {
    testWidgets(
      'selects Year -> Month -> Day and clamps day cleanly on month/year change',
      (WidgetTester tester) async {
        String latestIso = '';

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Padding(
                padding: const EdgeInsets.all(16),
                child: DateOfBirthPicker(
                  value: latestIso,
                  isTa: false,
                  referenceDate: DateTime(2026, 12, 16),
                  onChanged: (iso) => latestIso = iso,
                ),
              ),
            ),
          ),
        );

        // 1. Pick Year = 1996 (first dropdown: Year -> Month -> Day)
        await tester.tap(find.byType(DropdownButtonFormField<int>).at(0));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.text('1996'),
          250,
          scrollable: find.byType(Scrollable).last,
        );
        await tester.tap(find.text('1996').last);
        await tester.pumpAndSettle();

        // 2. Pick Month = 01 - Jan (second dropdown)
        await tester.tap(find.byType(DropdownButtonFormField<int>).at(1));
        await tester.pumpAndSettle();
        await tester.tap(find.text('01 - Jan').last);
        await tester.pumpAndSettle();

        // 3. Pick Day = 31 (third dropdown) -> emits 1996-01-31
        await tester.tap(find.byType(DropdownButtonFormField<int>).at(2));
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.text('31'),
          250,
          scrollable: find.byType(Scrollable).last,
        );
        await tester.tap(find.text('31').last);
        await tester.pumpAndSettle();

        expect(latestIso, equals('1996-01-31'));
        expect(find.textContaining('31-Jan-1996'), findsOneWidget);

        // Switch Month to 02 - Feb (1996 leap year) -> clamps cleanly to 29
        await tester.tap(find.byType(DropdownButtonFormField<int>).at(1));
        await tester.pumpAndSettle();
        await tester.tap(find.text('02 - Feb').last);
        await tester.pumpAndSettle();
        expect(latestIso, equals('1996-02-29'));

        // Switch Year to 1997 (non-leap year) -> clamps cleanly to 28
        await tester.tap(find.byType(DropdownButtonFormField<int>).at(0));
        await tester.pumpAndSettle();
        await tester.drag(find.byType(Scrollable).last, const Offset(0, 120));
        await tester.pumpAndSettle();
        await tester.ensureVisible(find.text('1997').last);
        await tester.tap(find.text('1997').last);
        await tester.pumpAndSettle();
        expect(latestIso, equals('1997-02-28'));
        expect(find.textContaining('28-Feb-1997'), findsOneWidget);
      },
    );
  });
}
