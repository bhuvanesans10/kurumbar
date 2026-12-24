import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:kurumbar/backend/api/api_config.dart';
import 'package:kurumbar/backend/models/shop_advertisement.dart';

class ShopAdsApiService {
  const ShopAdsApiService._();

  static Future<List<ShopAdvertisement>> fetchActiveAds() async {
    try {
      final baseUrl = await ApiConfig.getEndpoint();
      final uri = Uri.parse('$baseUrl/ads');
      final response = await http.get(uri).timeout(const Duration(seconds: 10));
      if (response.statusCode >= 200 && response.statusCode < 300) {
        final decoded = jsonDecode(response.body);
        if (decoded is List) {
          return decoded
              .whereType<Map>()
              .map(
                (item) =>
                    ShopAdvertisement.fromJson(Map<String, dynamic>.from(item)),
              )
              .toList();
        }
      }
    } catch (_) {
      // Gracefully fall back to empty list if API is unreachable.
    }
    return const <ShopAdvertisement>[];
  }
}
