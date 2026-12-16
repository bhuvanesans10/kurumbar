import 'package:flutter_test/flutter_test.dart';
import 'package:kurumbar/backend/providers/auth_provider.dart';

void main() {
  group('AuthProvider unit tests', () {
    late AuthProvider authProvider;

    setUp(() {
      authProvider = AuthProvider(initialAuth: false);
    });

    test(
      'initial state is unauthenticated and uses neutral sample member profile',
      () {
        expect(authProvider.isAuthenticated, isFalse);
        expect(authProvider.member['id'], equals('KB-2026-8942'));
        expect(authProvider.member['nameEn'], equals('K. Senthilkumar'));
        expect(authProvider.member['phone'], equals('+91 98765 43210'));
        expect(authProvider.member['isVerified'], isTrue);
      },
    );

    test('login updates authentication state and phone number', () {
      expect(authProvider.isAuthenticated, isFalse);

      authProvider.login(phone: '+91 98765 43210', name: 'Muthusamy');
      expect(authProvider.isAuthenticated, isTrue);
      expect(authProvider.member['phone'], equals('+91 98765 43210'));
      expect(authProvider.member['nameEn'], equals('Muthusamy'));
    });

    test('hydrateFromApiMember populates member fields and normalizes photoUrl', () {
      authProvider.hydrateFromApiMember({
        'membershipId': 'TNERM482910',
        'nameEn': 'M. Karthikeyan',
        'nameTa': 'மு. கார்த்திகேயன்',
        'mobile': '9843210987',
        'kulam': 'அரச குலம்',
        'kuladeivam': 'மகாலட்சுமி சாமி — பூச்சியூர்',
        'district': 'ஈரோடு (Erode)',
        'address': '12, Gandhi Nagar',
        'pincode': '638001',
        'photoUrl': '/images/realistic/groom_karthikeyan.jpg',
      });

      expect(authProvider.isAuthenticated, isTrue);
      expect(authProvider.member['id'], equals('TNERM482910'));
      expect(authProvider.member['nameEn'], equals('M. Karthikeyan'));
      expect(authProvider.member['nameTa'], equals('மு. கார்த்திகேயன்'));
      expect(authProvider.member['phone'], equals('+91 9843210987'));
      expect(
        authProvider.member['avatarUrl'],
        equals('assets/images/realistic/groom_karthikeyan.jpg'),
      );
      expect(
        authProvider.member['address'],
        equals('12, Gandhi Nagar - 638001'),
      );
    });

    test('logout clears authentication state, accessToken, and stale member PII', () {
      authProvider.hydrateFromApiMember(
        {
          'membershipId': 'TNERM482910',
          'nameEn': 'M. Karthikeyan',
          'nameTa': 'மு. கார்த்திகேயன்',
          'mobile': '9843210987',
          'status': 'PENDING',
        },
        accessToken: 'jwt.member.token',
      );
      expect(authProvider.isAuthenticated, isTrue);
      expect(authProvider.accessToken, equals('jwt.member.token'));
      expect(authProvider.member['isVerified'], isFalse);

      authProvider.logout();
      expect(authProvider.isAuthenticated, isFalse);
      expect(authProvider.accessToken, isNull);
      expect(authProvider.member['id'], equals('KB-2026-8942'));
      expect(authProvider.member['nameEn'], equals('K. Senthilkumar'));
    });

    test('registerMember populates profile and marks as verified', () {
      final newMemberData = {
        'id': 'KB-2026-9999',
        'nameEn': 'R. Velusamy',
        'nameTa': 'ரா. வேலுசாமி',
        'phone': '+91 91234 56789',
        'kulam': 'வெள்ளி குலம் (Velli Kulam)',
        'district': 'திருப்பூர் (Tiruppur)',
      };

      authProvider.registerMember(newMemberData);
      expect(authProvider.isAuthenticated, isTrue);
      expect(authProvider.member['id'], equals('KB-2026-9999'));
      expect(authProvider.member['nameEn'], equals('R. Velusamy'));
      expect(authProvider.member['isVerified'], isTrue);
    });
  });
}
