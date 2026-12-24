import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kurumbar/backend/models/shop_advertisement.dart';
import 'package:kurumbar/widgets/shop_ads_showcase.dart';

void main() {
  testWidgets('ShopAdsShowcase renders shop ad details and optional website', (
    WidgetTester tester,
  ) async {
    const adWithWebsite = ShopAdvertisement(
      id: 'ad_1',
      shopName: 'Sri Murugan Silks',
      businessType: 'Textiles & Sarees',
      businessDescription: 'Traditional silk sarees and wedding collections.',
      shopLocation: 'Gandhipuram, Coimbatore',
      shopAddress: '42 Cross Cut Road, Coimbatore - 641012',
      mobileNumber: '9876543210',
      websiteUrl: 'https://srimurugansilks.in',
      photos: <String>[],
    );

    const adWithoutWebsite = ShopAdvertisement(
      id: 'ad_2',
      shopName: 'Kovai Dairy Farm',
      businessType: 'Dairy & Ghee',
      businessDescription: 'Pure farm fresh A2 milk and homemade ghee.',
      shopLocation: 'Perundurai, Erode',
      shopAddress: '12 Main Road, Erode - 638052',
      mobileNumber: '9876543211',
      websiteUrl: null,
      photos: <String>[],
    );

    await tester.pumpWidget(
      ScreenUtilInit(
        designSize: const Size(390, 844),
        builder: (context, child) => const MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: ShopAdsShowcase(
                isTa: false,
                initialAds: <ShopAdvertisement>[
                  adWithWebsite,
                  adWithoutWebsite,
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Sri Murugan Silks'), findsOneWidget);
    expect(find.text('Textiles & Sarees'), findsOneWidget);
    expect(find.text('Gandhipuram, Coimbatore'), findsOneWidget);
    expect(find.text('9876543210'), findsOneWidget);
    expect(find.text('Website'), findsOneWidget);

    expect(find.text('Kovai Dairy Farm'), findsOneWidget);
    expect(find.text('9876543211'), findsOneWidget);
  });
}
