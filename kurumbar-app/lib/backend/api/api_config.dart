import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Secure endpoint and token storage configuration.
abstract final class ApiConfig {
  static const FlutterSecureStorage _storage = FlutterSecureStorage();
  static const String _endpointKey = 'api_endpoint';
  static const String defaultBaseUrl = 'http://localhost:3005/api';

  static Future<String> getEndpoint() async {
    try {
      final stored = await _storage.read(key: _endpointKey);
      if (stored != null && stored.trim().isNotEmpty) {
        return stored.trim().replaceAll(RegExp(r'/+$'), '');
      }
    } catch (_) {
      // Secure storage plugin may be unavailable in tests or unsupported platforms.
    }

    if (dotenv.isInitialized) {
      final envUrl = dotenv.env['API_BASE_URL']?.trim();
      if (envUrl != null && envUrl.isNotEmpty) {
        return envUrl.replaceAll(RegExp(r'/+$'), '');
      }
    }

    return defaultBaseUrl;
  }
}
