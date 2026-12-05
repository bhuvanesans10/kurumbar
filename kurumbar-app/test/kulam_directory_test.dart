import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:kurumbar/backend/providers/app_locale_provider.dart';
import 'package:kurumbar/data/kulam_data.dart';
import 'package:kurumbar/pages/kulam_directory_page.dart';

void main() {
  group('Kulam & Kuladeivam dataset integrity', () {
    test('contains all 84 traditional Kurumbar Kulam types with valid fields', () {
      expect(kKurumbar84Kulams.length, equals(84));
      expect(kKurumbar84Kulams.first.id, equals(1));
      expect(kKurumbar84Kulams.first.nameTa, equals('கெங்கைகுலம்'));
      expect(kKurumbar84Kulams.last.id, equals(84));
      expect(kKurumbar84Kulams.last.nameTa, equals('உங்கர குலம் (மோதிரம்)'));

      for (final item in kKurumbar84Kulams) {
        expect(item.nameTa.trim().isNotEmpty, isTrue);
        expect(item.nameEn.trim().isNotEmpty, isTrue);
        expect(item.searchKey.trim().isNotEmpty, isTrue);
      }
    });

    test('contains all 166 Kulam-Kuladeivam-Oor records without empty values', () {
      expect(kKulamKuladeivamRecords.length, equals(166));
      expect(kKulamKuladeivamRecords.first.kulamTa, equals('வெள்ளி'));
      expect(kKulamKuladeivamRecords.first.oorTa, equals('பூச்சியூர்'));
      expect(
        kKulamKuladeivamRecords.first.kuladeivamTa,
        equals('வீரபத்திரசாமி தொட்டம்மாள்'),
      );
      expect(kKulamKuladeivamRecords.last.slNo, equals('164'));
      expect(kKulamKuladeivamRecords.last.kulamTa, equals('குட்டே'));
      expect(
        kKulamKuladeivamRecords.last.kuladeivamTa,
        equals('சென்றாய பெருமாள் சாமி'),
      );

      for (final rec in kKulamKuladeivamRecords) {
        expect(rec.slNo.trim().isNotEmpty, isTrue);
        expect(rec.kulamTa.trim().isNotEmpty, isTrue);
        expect(rec.districtTa.trim().isNotEmpty, isTrue);
        expect(rec.districtEn.trim().isNotEmpty, isTrue);
        expect(rec.oorTa.trim().isNotEmpty, isTrue);
        expect(rec.kuladeivamTa.trim().isNotEmpty, isTrue);
      }
    });

    test('findKuladeivamSuggestions resolves Kulams and handles empty/unknown inputs', () {
      expect(findKuladeivamSuggestions(''), isEmpty);
      expect(findKuladeivamSuggestions('   '), isEmpty);
      expect(findKuladeivamSuggestions('NonExistentClanXYZ'), isEmpty);

      final velliMatches = findKuladeivamSuggestions('பெள்ளிகுலம் (Pelli / Velli Kulam)');
      expect(velliMatches, isNotEmpty);
      expect(velliMatches.any((r) => r.oorTa == 'பூச்சியூர்'), isTrue);

      final aariyaMatches = findKuladeivamSuggestions('ஆரிய குலம் (Aariya Kulam)');
      expect(aariyaMatches.length, greaterThanOrEqualTo(10));
    });

    test('unique districts and kulam names are sorted by frequency descending', () {
      final districts = getUniqueKulamDistricts();
      expect(districts.length, equals(27));
      expect(districts.first, equals('கோவை'));

      final kulamNames = getUniqueKulamNames();
      expect(kulamNames.length, equals(63));
    });
  });

  group('KulamDirectoryPage widget tests', () {
    testWidgets('renders directory, filters by search, and navigates 84 Kulams tab', (
      WidgetTester tester,
    ) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(
        ChangeNotifierProvider(
          create: (_) => AppLocaleProvider()..setLocale(const Locale('ta')),
          child: ScreenUtilInit(
            designSize: const Size(390, 844),
            builder: (_, _) => const MaterialApp(home: KulamDirectoryPage()),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Verify title & initial 166 count
      expect(find.text('குலமும் குலதெய்வமும்'), findsOneWidget);
      expect(find.text('166 பதிவுகள்'), findsOneWidget);
      expect(find.text('வீரபத்திரசாமி தொட்டம்மாள்'), findsWidgets);

      // Filter by village name "குடுமியான்மலை"
      await tester.enterText(find.byType(TextField).first, 'குடுமியான்மலை');
      await tester.pumpAndSettle();
      expect(find.text('1 பதிவுகள்'), findsOneWidget);
      expect(find.text('மொங்கையா சாமி'), findsOneWidget);

      // Clear search and switch to 84 Kulam Types tab
      await tester.tap(find.byIcon(Icons.clear));
      await tester.pumpAndSettle();
      expect(find.text('166 பதிவுகள்'), findsOneWidget);

      await tester.tap(find.text('84 குல வகைகள்'));
      await tester.pumpAndSettle();
      expect(find.text('கெங்கைகுலம்'), findsOneWidget);
      expect(find.text('ஆரிய குலம்'), findsOneWidget);

      // Tap "ஆரிய குலம்" to jump back to Tab 1 filtered to ஆரிய
      await tester.tap(find.text('ஆரிய குலம்'));
      await tester.pumpAndSettle();
      expect(find.text('செக்காரப்பட்டி'), findsOneWidget);
      expect(find.text('மகாலட்சுமி சாமி'), findsWidgets);
    });
  });
}
