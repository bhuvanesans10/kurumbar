import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:provider/provider.dart';
import 'package:kurumbar/backend/api/otp_api_service.dart';
import 'package:kurumbar/backend/api/protected_routes_api_service.dart';
import 'package:kurumbar/backend/providers/app_locale_provider.dart';
import 'package:kurumbar/backend/providers/auth_provider.dart';
import 'package:kurumbar/pages/login_page.dart';
import 'package:kurumbar/utils/image_resolver.dart';

void main() {
  group('resolveCommunityImagePath', () {
    const fallback = 'assets/images/realistic/wool_kambli.jpg';

    test('maps API web-relative /images/ paths to Flutter assets/images/', () {
      expect(
        resolveCommunityImagePath(
          '/images/realistic/bride_sowmiya.jpg',
          fallbackAsset: fallback,
        ),
        equals('assets/images/realistic/bride_sowmiya.jpg'),
      );
      expect(
        resolveCommunityImagePath(
          'images/realistic/groom_karthikeyan.jpg',
          fallbackAsset: fallback,
        ),
        equals('assets/images/realistic/groom_karthikeyan.jpg'),
      );
    });

    test('preserves assets/ and http(s):// paths and falls back on empty/bad input', () {
      expect(
        resolveCommunityImagePath(
          'assets/images/member_avatar.png',
          fallbackAsset: fallback,
        ),
        equals('assets/images/member_avatar.png'),
      );
      expect(
        resolveCommunityImagePath(
          'https://cdn.kurumbar.org/photo.jpg',
          fallbackAsset: fallback,
        ),
        equals('https://cdn.kurumbar.org/photo.jpg'),
      );
      expect(
        resolveCommunityImagePath(null, fallbackAsset: fallback),
        equals(fallback),
      );
      expect(
        resolveCommunityImagePath('   ', fallbackAsset: fallback),
        equals(fallback),
      );
      expect(
        resolveCommunityImagePath('blob:http://localhost:3000/123', fallbackAsset: fallback),
        equals(fallback),
      );
    });

    test('decodes valid base64 data:image URIs to MemoryImage and falls back on malformed base64', () {
      const tinyPngDataUri =
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      expect(
        resolveCommunityImagePath(tinyPngDataUri, fallbackAsset: fallback),
        equals(tinyPngDataUri),
      );
      expect(
        buildCommunityImageProvider(tinyPngDataUri, fallbackAsset: fallback),
        isA<MemoryImage>(),
      );
      expect(
        buildCommunityImageProvider(
          'data:image/png;base64,!!!not-valid-base64!!!',
          fallbackAsset: fallback,
        ),
        isA<AssetImage>(),
      );
    });
  });

  group('OtpApiService', () {
    test('sendOtp and verifyOtp succeed with member hydration and accessToken', () async {
      final mockClient = MockClient((request) async {
        if (request.url.path.endsWith('/otp/send')) {
          return http.Response(
            jsonEncode({
              'success': true,
              'mobile': '9876543210',
              'expiresInSeconds': 300,
              'resendAfterSeconds': 30,
              'deliveryMode': 'SANDBOX',
              'devOtp': '654321',
              'message': 'OTP generated in API sandbox mode.',
            }),
            200,
            headers: {'content-type': 'application/json'},
          );
        }
        if (request.url.path.endsWith('/otp/verify')) {
          final body = jsonDecode(request.body) as Map<String, dynamic>;
          if (body['otp'] == '654321') {
            return http.Response(
              jsonEncode({
                'verified': true,
                'mobile': '9876543210',
                'verificationToken': 'tok.sig',
                'accessToken': 'jwt.access.token',
                'member': {
                  'membershipId': 'TNERM123456',
                  'nameEn': 'M. Karthikeyan',
                  'nameTa': 'மு. கார்த்திகேயன்',
                  'mobile': '9876543210',
                  'photoUrl': '/images/member_avatar.png',
                },
              }),
              200,
              headers: {'content-type': 'application/json'},
            );
          }
          return http.Response(
            jsonEncode({'message': 'Invalid OTP code.'}),
            400,
            headers: {'content-type': 'application/json'},
          );
        }
        return http.Response('Not found', 404);
      });

      final otpService = OtpApiService(
        apiService: ProtectedRoutesApiService(client: mockClient),
      );

      final sent = await otpService.sendOtp(mobile: '9876543210', purpose: 'LOGIN');
      expect(sent.success, isTrue);
      expect(sent.devOtp, equals('654321'));

      final badVerify = await otpService.verifyOtp(mobile: '9876543210', otp: '000000');
      expect(badVerify.verified, isFalse);
      expect(badVerify.message, contains('Invalid OTP'));

      final verified = await otpService.verifyOtp(mobile: '9876543210', otp: '654321');
      expect(verified.verified, isTrue);
      expect(verified.verificationToken, equals('tok.sig'));
      expect(verified.accessToken, equals('jwt.access.token'));
      expect(verified.member?['nameEn'], equals('M. Karthikeyan'));
    });

    test('sendOtp returns structured failure on network exception', () async {
      final failingClient = MockClient((_) async {
        throw Exception('No route to host');
      });
      final otpService = OtpApiService(
        apiService: ProtectedRoutesApiService(client: failingClient),
      );

      final sent = await otpService.sendOtp(mobile: '9876543210', purpose: 'REGISTRATION');
      expect(sent.success, isFalse);
      expect(sent.statusCode, equals(0));
      expect(sent.message, contains('Unable to reach'));
    });
  });

  group('LoginPage OTP flow widget test', () {
    testWidgets('starts with empty mobile field and authenticates via 6-digit OTP API', (
      WidgetTester tester,
    ) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final mockClient = MockClient((request) async {
        if (request.url.path.endsWith('/otp/send')) {
          return http.Response(
            jsonEncode({
              'success': true,
              'mobile': '9843210987',
              'expiresInSeconds': 300,
              'resendAfterSeconds': 30,
              'deliveryMode': 'SANDBOX',
              'devOtp': '482910',
              'message': 'OTP generated',
            }),
            200,
            headers: {'content-type': 'application/json'},
          );
        }
        return http.Response(
          jsonEncode({
            'verified': true,
            'mobile': '9843210987',
            'verificationToken': 'signed.token',
            'accessToken': 'jwt.member.token',
            'member': {
              'membershipId': 'TNERM482910',
              'nameEn': 'M. Karthikeyan',
              'nameTa': 'மு. கார்த்திகேயன்',
              'mobile': '9843210987',
              'photoUrl': '/images/member_avatar.png',
            },
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final authProvider = AuthProvider(initialAuth: false);
      final otpService = OtpApiService(
        apiService: ProtectedRoutesApiService(
          client: mockClient,
          baseUrl: 'http://localhost:3005/api',
        ),
      );

      await tester.pumpWidget(
        MultiProvider(
          providers: [
            ChangeNotifierProvider(create: (_) => AppLocaleProvider()),
            ChangeNotifierProvider.value(value: authProvider),
          ],
          child: ScreenUtilInit(
            designSize: const Size(390, 844),
            builder: (_, _) => MaterialApp(
              home: LoginPage(otpApiService: otpService),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Phone field starts blank (not pre-filled with a personal number)
      final phoneField = tester.widget<TextField>(find.byType(TextField).first);
      expect(phoneField.controller?.text, isEmpty);

      // Enter phone number and tap Send OTP
      await tester.enterText(find.byType(TextField).first, '9843210987');
      await tester.ensureVisible(find.text('Send OTP'));
      await tester.tap(find.text('Send OTP'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));

      // Sandbox OTP banner and 6-digit OTP input appear
      expect(find.text('482910'), findsOneWidget);
      await tester.ensureVisible(find.text('Auto-fill'));
      await tester.tap(find.text('Auto-fill'));
      await tester.pump();

      await tester.ensureVisible(find.text('Verify & Sign In'));
      await tester.tap(find.text('Verify & Sign In'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 200));

      expect(authProvider.isAuthenticated, isTrue);
      expect(authProvider.accessToken, equals('jwt.member.token'));
      expect(authProvider.member['id'], equals('TNERM482910'));
      expect(authProvider.member['nameEn'], equals('M. Karthikeyan'));

      // Unmount widget so periodic resend timer is disposed cleanly
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pump();
    });
  });
}
