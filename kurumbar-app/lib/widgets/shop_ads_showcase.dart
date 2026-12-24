import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kurumbar/backend/api/shop_ads_api_service.dart';
import 'package:kurumbar/backend/models/shop_advertisement.dart';
import 'package:kurumbar/utils/design_system.dart';
import 'package:kurumbar/utils/image_resolver.dart';

class ShopAdsShowcase extends StatefulWidget {
  const ShopAdsShowcase({super.key, required this.isTa, this.initialAds});

  final bool isTa;
  final List<ShopAdvertisement>? initialAds;

  @override
  State<ShopAdsShowcase> createState() => _ShopAdsShowcaseState();
}

class _ShopAdsShowcaseState extends State<ShopAdsShowcase> {
  List<ShopAdvertisement> _ads = const <ShopAdvertisement>[];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    if (widget.initialAds != null) {
      _ads = widget.initialAds!;
      _isLoading = false;
    } else {
      _loadAds();
    }
  }

  Future<void> _loadAds() async {
    final loaded = await ShopAdsApiService.fetchActiveAds();
    if (!mounted) return;
    setState(() {
      _ads = loaded;
      _isLoading = false;
    });
  }

  Future<void> _copyWithNotice(String value, String label) async {
    await Clipboard.setData(ClipboardData(text: value));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$label: $value'),
        behavior: SnackBarBehavior.floating,
        duration: const Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const SizedBox.shrink();
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: KurumbarDesignSystem.accentYellow,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.campaign_rounded,
                    size: 14,
                    color: KurumbarDesignSystem.primaryDark,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    widget.isTa ? 'சிறப்பு விளம்பரங்கள்' : 'FEATURED ADS',
                    style: const TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w900,
                      color: KurumbarDesignSystem.primaryDark,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                widget.isTa
                    ? 'நமது சமுதாய கடைகள் & பிராண்டுகள்'
                    : 'Community Shops & Brands',
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: KurumbarDesignSystem.primaryDark,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (_ads.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: KurumbarDesignSystem.primaryGreen.withValues(
                  alpha: 0.25,
                ),
              ),
            ),
            child: Column(
              children: [
                const Icon(
                  Icons.storefront_rounded,
                  size: 36,
                  color: KurumbarDesignSystem.primaryGreen,
                ),
                const SizedBox(height: 8),
                Text(
                  widget.isTa
                      ? 'உங்கள் கடை & பிராண்ட் விளம்பரங்கள் இங்கு தோன்றும்'
                      : 'Featured Shop & Brand Advertisements Appear Here',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 13.5,
                    color: KurumbarDesignSystem.primaryDark,
                  ),
                ),
              ],
            ),
          )
        else
          Column(
            children: _ads
                .map(
                  (ad) => Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: _ShopAdCard(
                      ad: ad,
                      isTa: widget.isTa,
                      onCopyPhone: () => _copyWithNotice(
                        ad.mobileNumber,
                        widget.isTa
                            ? 'கைபேசி எண் நகலெடுக்கப்பட்டது'
                            : 'Phone copied',
                      ),
                      onCopyWebsite: ad.websiteUrl == null
                          ? null
                          : () => _copyWithNotice(
                              ad.websiteUrl!,
                              widget.isTa
                                  ? 'இணையதள முகவரி நகலெடுக்கப்பட்டது'
                                  : 'Website URL copied',
                            ),
                    ),
                  ),
                )
                .toList(),
          ),
      ],
    );
  }
}

class _ShopAdCard extends StatefulWidget {
  const _ShopAdCard({
    required this.ad,
    required this.isTa,
    required this.onCopyPhone,
    this.onCopyWebsite,
  });

  final ShopAdvertisement ad;
  final bool isTa;
  final VoidCallback onCopyPhone;
  final VoidCallback? onCopyWebsite;

  @override
  State<_ShopAdCard> createState() => _ShopAdCardState();
}

class _ShopAdCardState extends State<_ShopAdCard> {
  int _photoIndex = 0;

  @override
  Widget build(BuildContext context) {
    final ad = widget.ad;
    final photos = ad.photos;

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(
          color: KurumbarDesignSystem.primaryGreen.withValues(alpha: 0.25),
          width: 1.5,
        ),
        boxShadow: KurumbarDesignSystem.floatingShadow,
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Large Ad Photo Carousel
          SizedBox(
            height: 220,
            width: double.infinity,
            child: Stack(
              fit: StackFit.expand,
              children: [
                if (photos.isNotEmpty)
                  PageView.builder(
                    itemCount: photos.length,
                    onPageChanged: (index) =>
                        setState(() => _photoIndex = index),
                    itemBuilder: (context, index) {
                      return Image(
                        image: buildCommunityImageProvider(
                          photos[index],
                          fallbackAsset: 'assets/images/wool_kambli.png',
                        ),
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) => Container(
                          color: KurumbarDesignSystem.primaryDark,
                          child: const Icon(
                            Icons.store_rounded,
                            color: KurumbarDesignSystem.accentYellow,
                            size: 56,
                          ),
                        ),
                      );
                    },
                  )
                else
                  Container(
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        colors: [
                          KurumbarDesignSystem.primaryDark,
                          KurumbarDesignSystem.primaryGreen,
                        ],
                      ),
                    ),
                    child: const Center(
                      child: Icon(
                        Icons.store_rounded,
                        color: KurumbarDesignSystem.accentYellow,
                        size: 56,
                      ),
                    ),
                  ),
                Positioned(
                  top: 12,
                  left: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: KurumbarDesignSystem.accentYellow,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      ad.businessType,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                        color: KurumbarDesignSystem.primaryDark,
                      ),
                    ),
                  ),
                ),
                if (photos.length > 1)
                  Positioned(
                    bottom: 10,
                    left: 0,
                    right: 0,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(
                        photos.length,
                        (idx) => Container(
                          margin: const EdgeInsets.symmetric(horizontal: 3),
                          width: idx == _photoIndex ? 16 : 7,
                          height: 7,
                          decoration: BoxDecoration(
                            color: idx == _photoIndex
                                ? KurumbarDesignSystem.accentYellow
                                : Colors.white70,
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // Ad Details
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  ad.shopName,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w900,
                    color: KurumbarDesignSystem.primaryDark,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  ad.businessDescription,
                  style: const TextStyle(
                    fontSize: 13.5,
                    height: 1.45,
                    color: KurumbarDesignSystem.textPrimary,
                  ),
                ),
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFAFAF5),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: KurumbarDesignSystem.border),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(
                        Icons.location_on_rounded,
                        size: 18,
                        color: KurumbarDesignSystem.primaryGreen,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              ad.shopLocation,
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 13,
                                color: KurumbarDesignSystem.primaryDark,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              ad.shopAddress,
                              style: const TextStyle(
                                fontSize: 12,
                                color: KurumbarDesignSystem.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: KurumbarDesignSystem.primaryGreen,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: widget.onCopyPhone,
                      icon: const Icon(Icons.phone_rounded, size: 16),
                      label: Text(
                        ad.mobileNumber,
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 13,
                        ),
                      ),
                    ),
                    if (ad.websiteUrl != null && widget.onCopyWebsite != null)
                      OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: KurumbarDesignSystem.primaryDark,
                          side: const BorderSide(
                            color: KurumbarDesignSystem.primaryGreen,
                          ),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        onPressed: widget.onCopyWebsite,
                        icon: const Icon(Icons.language_rounded, size: 16),
                        label: Text(
                          widget.isTa ? 'இணையதளம்' : 'Website',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 13,
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
