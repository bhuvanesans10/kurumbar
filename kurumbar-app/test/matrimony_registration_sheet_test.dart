import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:kurumbar/backend/api/protected_routes_api_service.dart';
import 'package:kurumbar/widgets/matrimony_registration_sheet.dart';

void main() {
  testWidgets(
    'MatrimonyRegistrationSheet enforces single name, 21+/18+ DOB, phone, mandatory Raasi/Nakshatram, and uploaded Jathagam only',
    (WidgetTester tester) async {
      tester.view.physicalSize = const Size(1080, 1920);
      tester.view.devicePixelRatio = 1.0;
      const storageChannel = MethodChannel(
        'plugins.it_nomads.com/flutter_secure_storage',
      );
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(storageChannel, (_) async => null);
      addTearDown(() {
        TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
            .setMockMethodCallHandler(storageChannel, null);
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      Map<String, dynamic>? registeredProfile;
      Map<String, dynamic>? capturedPayload;
      final mockApi = ProtectedRoutesApiService(
        baseUrl: 'http://localhost:3000/api',
        client: MockClient((request) async {
          capturedPayload = jsonDecode(request.body) as Map<String, dynamic>;
          return http.Response('{"profileId":"KMP-M-TEST-1"}', 201);
        }),
      );
      addTearDown(mockApi.dispose);

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: MatrimonyRegistrationSheet(
              isTa: false,
              apiService: mockApi,
              referenceDate: DateTime(2026, 12, 16),
              onPickJathagam: () async => const UploadedJathagamFile(
                fileName: 'manoj_jathagam.jpg',
                dataUrl: 'data:image/jpeg;base64,/9j/4AAQ',
                isPdf: false,
              ),
              onRegistered: (profile) => registeredProfile = profile,
            ),
          ),
        ),
      );

      // Single Name field only
      expect(find.byKey(const Key('matrimony_name_field')), findsOneWidget);
      await tester.enterText(
        find.byKey(const Key('matrimony_name_field')),
        'K. Karthikeyan',
      );

      // Switch to Bride (18+), pick 2007-01-01 (19 yrs old)
      await tester.tap(find.byKey(const Key('matrimony_gender_female')));
      await tester.pumpAndSettle();

      await tester.tap(find.byType(DropdownButtonFormField<int>).at(0));
      await tester.pumpAndSettle();
      await tester.tap(find.text('2007').last);
      await tester.pumpAndSettle();

      await tester.tap(find.byType(DropdownButtonFormField<int>).at(1));
      await tester.pumpAndSettle();
      await tester.tap(find.text('01 - Jan').last);
      await tester.pumpAndSettle();

      await tester.tap(find.byType(DropdownButtonFormField<int>).at(2));
      await tester.pumpAndSettle();
      await tester.tap(find.text('01').last);
      await tester.pumpAndSettle();

      expect(find.textContaining('Age: 19 yrs'), findsOneWidget);

      // Switch back to Groom (21+) -> immediate underage warning appears
      await tester.tap(find.byKey(const Key('matrimony_gender_male')));
      await tester.pumpAndSettle();
      expect(find.text('Must be at least 21 years old'), findsOneWidget);

      // Fill Education, Place, and invalid Phone -> blocked
      await tester.enterText(
        find.byKey(const Key('matrimony_education_field')),
        'B.E. CSE',
      );
      await tester.enterText(
        find.byKey(const Key('matrimony_place_field')),
        'Coimbatore',
      );
      await tester.enterText(
        find.byKey(const Key('matrimony_phone_field')),
        '1234567890',
      );
      await tester.pumpAndSettle();

      // Fix DOB to 1996-01-01 (30 yrs old)
      await tester.ensureVisible(
        find.byType(DropdownButtonFormField<int>).at(0),
      );
      await tester.tap(find.byType(DropdownButtonFormField<int>).at(0));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('1996').last,
        250,
        scrollable: find.byType(Scrollable).last,
      );
      await tester.ensureVisible(find.text('1996').last);
      await tester.tap(find.text('1996').last);
      await tester.pumpAndSettle();

      // Tap Next with invalid phone 1234567890 -> shows phone error
      await tester.tap(find.text('Next: Upload Jathagam'));
      await tester.pumpAndSettle();
      expect(
        find.textContaining('valid 10-digit Indian mobile number'),
        findsOneWidget,
      );

      // Enter valid Indian mobile 9876543210 -> shows masked preview & advances to Step 2
      await tester.enterText(
        find.byKey(const Key('matrimony_phone_field')),
        '9876543210',
      );
      await tester.pumpAndSettle();
      expect(find.textContaining('98765*****'), findsOneWidget);

      await tester.tap(find.text('Next: Upload Jathagam'));
      await tester.pumpAndSettle();

      // Step 2: 3-step How to Upload Jathagam guide is visible, no kattam grids
      expect(
        find.text('How to Upload Jathagam (3 Easy Steps)'),
        findsOneWidget,
      );
      expect(find.textContaining('SouthIndian'), findsNothing);

      // Submitting without Raasi -> blocked
      await tester.tap(find.text('Submit Profile'));
      await tester.pumpAndSettle();
      expect(find.text('Please select Raasi (Mandatory)'), findsOneWidget);

      // Select Raasi
      await tester.tap(find.byKey(const Key('matrimony_raasi_dropdown')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('மேஷம் (Mesham)').last);
      await tester.pumpAndSettle();

      // Submitting without Nakshatram -> blocked
      await tester.tap(find.text('Submit Profile'));
      await tester.pumpAndSettle();
      expect(find.text('Please select Nakshatram (Mandatory)'), findsOneWidget);

      // Select Nakshatram
      await tester.tap(find.byKey(const Key('matrimony_nakshatram_dropdown')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('அஸ்வினி (Ashwini)').last);
      await tester.pumpAndSettle();

      // Select Horoscope Date (2025-01-01)
      await tester.tap(find.byType(DropdownButtonFormField<int>).at(0));
      await tester.pumpAndSettle();
      await tester.tap(find.text('2025').last);
      await tester.pumpAndSettle();

      await tester.tap(find.byType(DropdownButtonFormField<int>).at(1));
      await tester.pumpAndSettle();
      await tester.tap(find.text('01 - Jan').last);
      await tester.pumpAndSettle();

      await tester.tap(find.byType(DropdownButtonFormField<int>).at(2));
      await tester.pumpAndSettle();
      await tester.tap(find.text('01').last);
      await tester.pumpAndSettle();

      // Upload Jathagam via mocked callback
      await tester.scrollUntilVisible(
        find.byKey(const Key('matrimony_upload_jathagam_btn')),
        200,
      );
      await tester.tap(find.byKey(const Key('matrimony_upload_jathagam_btn')));
      await tester.pumpAndSettle();
      expect(find.textContaining('manoj_jathagam.jpg'), findsOneWidget);

      // Submit Profile
      await tester.tap(find.text('Submit Profile'));
      await tester.pumpAndSettle();

      expect(find.textContaining('Please'), findsNothing);
      expect(registeredProfile, isNotNull);
      expect(registeredProfile!['id'], equals('KMP-M-TEST-1'));
      expect(registeredProfile!['name'], equals('K. Karthikeyan'));
      expect(registeredProfile!['raasi'], equals('மேஷம் (Mesham)'));
      expect(registeredProfile!['nakshatram'], equals('அஸ்வினி (Ashwini)'));
      expect(registeredProfile!['maskedPhone'], equals('98765*****'));
      expect(registeredProfile!['hasHoroscope'], isTrue);

      expect(capturedPayload, isNotNull);
      expect(capturedPayload!['nameTa'], equals('K. Karthikeyan'));
      expect(capturedPayload!['nameEn'], equals('K. Karthikeyan'));
      expect(capturedPayload!['dob'], equals('1996-01-01'));
      expect(capturedPayload!['contactPhone'], equals('9876543210'));
      expect(capturedPayload!['raasi'], equals('மேஷம் (Mesham)'));
      expect(capturedPayload!['nakshatram'], equals('அஸ்வினி (Ashwini)'));
      expect(capturedPayload!['horoscopeDate'], equals('2025-01-01'));
      expect(
        capturedPayload!['horoscopeUrl'],
        equals('data:image/jpeg;base64,/9j/4AAQ'),
      );
    },
  );
}
