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

    test('getDaysInMonth returns exact day limits for leap and non-leap years', () {
      expect(getDaysInMonth(2, year: 1996), equals(29));
      expect(getDaysInMonth(2, year: 1997), equals(28));
      expect(getDaysInMonth(4, year: 1997), equals(30));
      expect(getDaysInMonth(1, year: 1997), equals(31));
    });

    test('getEligibleBirthYears returns descending adult years', () {
      final years = getEligibleBirthYears(
        minAge: 18,
        maxAge: 100,
        referenceDate: DateTime(2026, 12, 5),
      );
      expect(years.first, equals(2008));
      expect(years.last, equals(1926));
      expect(years.length, equals(83));
    });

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
  });

  group('DateOfBirthPicker widget tests', () {
    testWidgets(
      'selects birth year via decade bottom sheet and clamps day cleanly on month/year change',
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
                  onChanged: (iso) => latestIso = iso,
                ),
              ),
            ),
          ),
        );

        // Open Year picker bottom sheet and pick 1996 from 1990s decade
        await tester.tap(find.byKey(const Key('dob_year_button')));
        await tester.pumpAndSettle();
        await tester.tap(find.text('1990s'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('1996'));
        await tester.pumpAndSettle();
        expect(find.text('1996'), findsOneWidget);

        // Pick Day = 31 (scroll inside dropdown menu list to 31)
        await tester.tap(find.byType(DropdownButtonFormField<int>).first);
        await tester.pumpAndSettle();
        await tester.scrollUntilVisible(
          find.text('31'),
          200,
          scrollable: find.byType(Scrollable).last,
        );
        await tester.tap(find.text('31').last);
        await tester.pumpAndSettle();

        // Pick Month = 01 - Jan -> emits 1996-01-31
        await tester.tap(find.byType(DropdownButtonFormField<int>).last);
        await tester.pumpAndSettle();
        await tester.tap(find.text('01 - Jan').last);
        await tester.pumpAndSettle();
        expect(latestIso, equals('1996-01-31'));
        expect(find.textContaining('31-Jan-1996'), findsOneWidget);

        // Switch Month to 02 - Feb (1996 leap year) -> clamps cleanly to 29
        await tester.tap(find.byType(DropdownButtonFormField<int>).last);
        await tester.pumpAndSettle();
        await tester.tap(find.text('02 - Feb').last);
        await tester.pumpAndSettle();
        expect(latestIso, equals('1996-02-29'));

        // Switch Year to 1997 (non-leap year) -> clamps cleanly to 28
        await tester.tap(find.byKey(const Key('dob_year_button')));
        await tester.pumpAndSettle();
        await tester.tap(find.text('1997'));
        await tester.pumpAndSettle();
        expect(latestIso, equals('1997-02-28'));
        expect(find.textContaining('28-Feb-1997'), findsOneWidget);
      },
    );
  });
}
