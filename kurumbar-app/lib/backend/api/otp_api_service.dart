import 'package:kurumbar/backend/api/protected_routes_api_service.dart';

class OtpSendResult {
  const OtpSendResult({
    required this.success,
    required this.statusCode,
    required this.mobile,
    required this.expiresInSeconds,
    required this.resendAfterSeconds,
    required this.deliveryMode,
    required this.message,
    this.devOtp,
    this.challengeToken,
  });

  final bool success;
  final int statusCode;
  final String mobile;
  final int expiresInSeconds;
  final int resendAfterSeconds;
  final String deliveryMode;
  final String message;
  final String? devOtp;
  final String? challengeToken;
}

class OtpVerifyResult {
  const OtpVerifyResult({
    required this.verified,
    required this.statusCode,
    required this.mobile,
    required this.message,
    this.verificationToken,
    this.accessToken,
    this.member,
  });

  final bool verified;
  final int statusCode;
  final String mobile;
  final String message;
  final String? verificationToken;
  final String? accessToken;
  final Map<String, dynamic>? member;
}

/// Client for Kurumbar Mobile OTP API (`POST /otp/send` and `POST /otp/verify`).
class OtpApiService {
  OtpApiService({ProtectedRoutesApiService? apiService})
    : _api = apiService ?? ProtectedRoutesApiService(),
      _ownsApi = apiService == null;

  final ProtectedRoutesApiService _api;
  final bool _ownsApi;

  Future<OtpSendResult> sendOtp({
    required String mobile,
    String purpose = 'LOGIN',
  }) async {
    final cleanedMobile = mobile.trim();
    try {
      final res = await _api.makeRequest(
        path: '/otp/send',
        method: 'POST',
        includeAuth: false,
        body: {'mobile': cleanedMobile, 'purpose': purpose},
      );

      final map = res.data is Map
          ? Map<String, dynamic>.from(res.data as Map)
          : <String, dynamic>{};

      if (!res.isSuccess) {
        return OtpSendResult(
          success: false,
          statusCode: res.statusCode,
          mobile: cleanedMobile,
          expiresInSeconds: 0,
          resendAfterSeconds: 0,
          deliveryMode: 'SANDBOX',
          message:
              res.message ??
              (res.statusCode == 409
                  ? 'This mobile number is already registered.'
                  : 'Unable to send OTP. Please try again.'),
        );
      }

      return OtpSendResult(
        success: map['success'] == true || res.isSuccess,
        statusCode: res.statusCode,
        mobile: map['mobile']?.toString() ?? cleanedMobile,
        expiresInSeconds: (map['expiresInSeconds'] is num)
            ? (map['expiresInSeconds'] as num).toInt()
            : 300,
        resendAfterSeconds: (map['resendAfterSeconds'] is num)
            ? (map['resendAfterSeconds'] as num).toInt()
            : 30,
        deliveryMode: map['deliveryMode']?.toString() ?? 'SANDBOX',
        message:
            map['message']?.toString() ??
            'OTP sent successfully to your mobile number.',
        devOtp: map['devOtp']?.toString(),
        challengeToken: map['challengeToken']?.toString(),
      );
    } catch (_) {
      return OtpSendResult(
        success: false,
        statusCode: 0,
        mobile: cleanedMobile,
        expiresInSeconds: 0,
        resendAfterSeconds: 0,
        deliveryMode: 'SANDBOX',
        message:
            'Unable to reach the OTP server. Check your connection and try again.',
      );
    }
  }

  Future<OtpVerifyResult> verifyOtp({
    required String mobile,
    required String otp,
    String? purpose,
    String? challengeToken,
  }) async {
    final cleanedMobile = mobile.trim();
    final cleanedOtp = otp.trim();
    try {
      final res = await _api.makeRequest(
        path: '/otp/verify',
        method: 'POST',
        includeAuth: false,
        body: {
          'mobile': cleanedMobile,
          'otp': cleanedOtp,
          if (purpose != null && purpose.isNotEmpty) 'purpose': purpose,
          if (challengeToken != null && challengeToken.isNotEmpty)
            'challengeToken': challengeToken,
        },
      );

      final map = res.data is Map
          ? Map<String, dynamic>.from(res.data as Map)
          : <String, dynamic>{};

      if (!res.isSuccess || map['verified'] != true) {
        return OtpVerifyResult(
          verified: false,
          statusCode: res.statusCode,
          mobile: cleanedMobile,
          message: res.message ?? 'Invalid or expired OTP code.',
        );
      }

      final rawMember = map['member'];
      final memberMap = rawMember is Map
          ? Map<String, dynamic>.from(rawMember)
          : null;

      return OtpVerifyResult(
        verified: true,
        statusCode: res.statusCode,
        mobile: map['mobile']?.toString() ?? cleanedMobile,
        message: 'Mobile number verified successfully.',
        verificationToken: map['verificationToken']?.toString(),
        accessToken: map['accessToken']?.toString(),
        member: memberMap,
      );
    } catch (_) {
      return OtpVerifyResult(
        verified: false,
        statusCode: 0,
        mobile: cleanedMobile,
        message: 'Unable to verify OTP right now. Please try again.',
      );
    }
  }

  void dispose() {
    if (_ownsApi) {
      _api.dispose();
    }
  }
}
