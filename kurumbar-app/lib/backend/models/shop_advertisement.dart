class ShopAdvertisement {
  const ShopAdvertisement({
    required this.id,
    required this.shopName,
    required this.businessType,
    required this.businessDescription,
    required this.shopLocation,
    required this.shopAddress,
    required this.mobileNumber,
    required this.photos,
    this.websiteUrl,
  });

  final String id;
  final String shopName;
  final String businessType;
  final String businessDescription;
  final String shopLocation;
  final String shopAddress;
  final String mobileNumber;
  final String? websiteUrl;
  final List<String> photos;

  factory ShopAdvertisement.fromJson(Map<String, dynamic> json) {
    final rawPhotos = json['photos'];
    final photosList = rawPhotos is List
        ? rawPhotos
              .map((e) => e?.toString().trim() ?? '')
              .where((e) => e.isNotEmpty)
              .toList()
        : <String>[];

    final rawWebsite = json['websiteUrl']?.toString().trim();

    return ShopAdvertisement(
      id: json['id']?.toString() ?? '',
      shopName: json['shopName']?.toString() ?? '',
      businessType: json['businessType']?.toString() ?? '',
      businessDescription: json['businessDescription']?.toString() ?? '',
      shopLocation: json['shopLocation']?.toString() ?? '',
      shopAddress: json['shopAddress']?.toString() ?? '',
      mobileNumber: json['mobileNumber']?.toString() ?? '',
      websiteUrl: (rawWebsite != null && rawWebsite.isNotEmpty)
          ? rawWebsite
          : null,
      photos: photosList,
    );
  }
}
