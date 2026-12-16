import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:kurumbar/backend/api/api_config.dart';
import 'package:kurumbar/backend/api/api_response.dart';

/// Central HTTP request wrapper with timeout and structured error extraction.
class ProtectedRoutesApiService {
  ProtectedRoutesApiService({
    http.Client? client,
    this.baseUrl,
    this.timeout = const Duration(seconds: 12),
  }) : _client = client ?? http.Client(),
       _ownsClient = client == null;

  final http.Client _client;
  final bool _ownsClient;
  final String? baseUrl;
  final Duration timeout;

  Future<ApiResponse> makeRequest({
    required String path,
    String method = 'GET',
    Map<String, String>? headers,
    Object? body,
    bool includeAuth = true,
  }) async {
    final resolvedBaseUrl = (baseUrl ?? await ApiConfig.getEndpoint())
        .replaceAll(RegExp(r'/+$'), '');
    final normalizedPath = path.startsWith('/') ? path : '/$path';
    final uri = Uri.parse('$resolvedBaseUrl$normalizedPath');

    final requestHeaders = <String, String>{
      'Content-Type': 'application/json',
      ...?headers,
    };
    if (includeAuth && !requestHeaders.containsKey('Authorization')) {
      final token = await ApiConfig.getAccessToken();
      if (token != null && token.isNotEmpty) {
        requestHeaders['Authorization'] = 'Bearer $token';
      }
    }

    late final http.Response response;
    switch (method.toUpperCase()) {
      case 'POST':
        response = await _client
            .post(
              uri,
              headers: requestHeaders,
              body: body == null ? null : jsonEncode(body),
            )
            .timeout(timeout);
      case 'PATCH':
        response = await _client
            .patch(
              uri,
              headers: requestHeaders,
              body: body == null ? null : jsonEncode(body),
            )
            .timeout(timeout);
      case 'DELETE':
        response = await _client
            .delete(uri, headers: requestHeaders)
            .timeout(timeout);
      default:
        response = await _client
            .get(uri, headers: requestHeaders)
            .timeout(timeout);
    }

    final isSuccess = response.statusCode >= 200 && response.statusCode < 300;
    dynamic parsed;
    if (response.body.isNotEmpty) {
      try {
        parsed = jsonDecode(response.body);
      } catch (_) {
        parsed = response.body;
      }
    }

    String? message;
    if (parsed is Map<String, dynamic> && parsed['message'] != null) {
      final rawMessage = parsed['message'];
      if (rawMessage is List) {
        message = rawMessage.map((e) => e.toString()).join(', ');
      } else {
        message = rawMessage.toString();
      }
    }

    return ApiResponse(
      statusCode: response.statusCode,
      isSuccess: isSuccess,
      data: parsed,
      message: message,
    );
  }

  void dispose() {
    if (_ownsClient) {
      _client.close();
    }
  }
}
