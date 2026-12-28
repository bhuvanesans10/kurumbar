import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Secure endpoint and token storage configuration.
abstract final class ApiConfig {
  static const FlutterSecureStorage _storage = FlutterSecureStorage();
  static const String _endpointKey = 'api_endpoint';
  static const String _accessTokenKey = 'auth_access_token';

  static const String defaultBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://kurumbar-api.vercel.app/api',
  );

  static String? _cachedEndpoint;
  static String? _cachedAccessToken;
  static bool _accessTokenLoaded = false;

  static Future<String> getEndpoint() async {
    if (_cachedEndpoint != null && _cachedEndpoint!.isNotEmpty) {
      return _cachedEndpoint!;
    }

    try {
      final stored = await _storage.read(key: _endpointKey);
      if (stored != null && stored.trim().isNotEmpty) {
        _cachedEndpoint = stored.trim().replaceAll(RegExp(r'/+$'), '');
        return _cachedEndpoint!;
      }
    } catch (_) {
      // Secure storage plugin may be unavailable in unit/widget tests.
    }

    if (dotenv.isInitialized) {
      final envUrl = dotenv.env['API_BASE_URL']?.trim();
      if (envUrl != null && envUrl.isNotEmpty) {
        _cachedEndpoint = envUrl.replaceAll(RegExp(r'/+$'), '');
        return _cachedEndpoint!;
      }
    }

    _cachedEndpoint = defaultBaseUrl.replaceAll(RegExp(r'/+$'), '');
    return _cachedEndpoint!;
  }

  static Future<String?> getAccessToken() async {
    if (_accessTokenLoaded) {
      return _cachedAccessToken;
    }
    try {
      final stored = await _storage.read(key: _accessTokenKey);
      final cleaned = stored?.trim();
      _cachedAccessToken = (cleaned != null && cleaned.isNotEmpty)
          ? cleaned
          : null;
    } catch (_) {
      _cachedAccessToken = null;
    }
    _accessTokenLoaded = true;
    return _cachedAccessToken;
  }

  static Future<void> setAccessToken(String? token) async {
    final cleaned = token?.trim();
    _cachedAccessToken = (cleaned != null && cleaned.isNotEmpty)
        ? cleaned
        : null;
    _accessTokenLoaded = true;
    try {
      if (_cachedAccessToken == null) {
        await _storage.delete(key: _accessTokenKey);
      } else {
        await _storage.write(key: _accessTokenKey, value: _cachedAccessToken);
      }
    } catch (_) {
      // Ignore secure storage error in headless unit/widget tests.
    }
  }

  static Future<void> clearAccessToken() => setAccessToken(null);

  static void resetCacheForTests() {
    _cachedEndpoint = null;
    _cachedAccessToken = null;
    _accessTokenLoaded = false;
  }
}
