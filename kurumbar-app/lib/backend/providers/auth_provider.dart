import 'package:flutter/material.dart';
import 'package:kurumbar/utils/image_resolver.dart';

/// Manages member authentication and profile state.
class AuthProvider extends ChangeNotifier {
  bool _isAuthenticated;

  AuthProvider({bool initialAuth = false}) : _isAuthenticated = initialAuth;

  Map<String, dynamic> _member = {
    'id': 'KB-2026-8942',
    'nameEn': 'K. Senthilkumar',
    'nameTa': 'கே. செந்தில்குமார்',
    'phone': '+91 98765 43210',
    'kulam': 'வெள்ளி குலம் (Velli Kulam)',
    'kuladeivam': 'வீரபத்திரசாமி தொட்டம்மாள் — பூச்சியூர் (கோவை)',
    'district': 'ஈரோடு (Erode)',
    'constituency': 'அந்தியூர் (Anthiyur)',
    'bloodGroup': 'O+',
    'dob': '12/10/1996',
    'avatarUrl': 'assets/images/member_avatar.png',
    'isVerified': true,
    'issuedDate': '24/11/2026',
    'validUntil': 'வாழ்நாள் உறுப்பினர் (Lifetime)',
    'address': '24, பாரதி தெரு, அந்தியூர் வட்டம், ஈரோடு மாவட்டம் - 638501',
  };

  bool get isAuthenticated => _isAuthenticated;
  Map<String, dynamic> get member => _member;

  void login({required String phone, String? name}) {
    _isAuthenticated = true;
    _member['phone'] = phone;
    if (name != null && name.isNotEmpty) {
      _member['nameEn'] = name;
    }
    notifyListeners();
  }

  /// Hydrates authenticated session from a verified API Member record.
  void hydrateFromApiMember(Map<String, dynamic> apiMember) {
    final mobileRaw = apiMember['mobile']?.toString().trim() ?? '';
    final formattedPhone = mobileRaw.isEmpty
        ? _member['phone']
        : (mobileRaw.startsWith('+') ? mobileRaw : '+91 $mobileRaw');

    final address = apiMember['address']?.toString().trim() ?? '';
    final pincode = apiMember['pincode']?.toString().trim() ?? '';
    final combinedAddress = address.isNotEmpty
        ? (pincode.isNotEmpty ? '$address - $pincode' : address)
        : _member['address'];

    _member = {
      ..._member,
      if (apiMember['membershipId'] != null)
        'id': apiMember['membershipId'].toString(),
      if (apiMember['nameEn'] != null &&
          apiMember['nameEn'].toString().trim().isNotEmpty)
        'nameEn': apiMember['nameEn'].toString().trim(),
      if (apiMember['nameTa'] != null &&
          apiMember['nameTa'].toString().trim().isNotEmpty)
        'nameTa': apiMember['nameTa'].toString().trim(),
      'phone': formattedPhone,
      if (apiMember['kulam'] != null &&
          apiMember['kulam'].toString().trim().isNotEmpty)
        'kulam': apiMember['kulam'].toString().trim(),
      if (apiMember['kuladeivam'] != null &&
          apiMember['kuladeivam'].toString().trim().isNotEmpty)
        'kuladeivam': apiMember['kuladeivam'].toString().trim(),
      if (apiMember['district'] != null &&
          apiMember['district'].toString().trim().isNotEmpty)
        'district': apiMember['district'].toString().trim(),
      if (apiMember['constituency'] != null &&
          apiMember['constituency'].toString().trim().isNotEmpty)
        'constituency': apiMember['constituency'].toString().trim(),
      if (apiMember['bloodGroup'] != null &&
          apiMember['bloodGroup'].toString().trim().isNotEmpty)
        'bloodGroup': apiMember['bloodGroup'].toString().trim(),
      if (apiMember['dob'] != null &&
          apiMember['dob'].toString().trim().isNotEmpty)
        'dob': apiMember['dob'].toString().trim(),
      'avatarUrl': resolveCommunityImagePath(
        apiMember['photoUrl']?.toString(),
        fallbackAsset: 'assets/images/member_avatar.png',
      ),
      'address': combinedAddress,
      'isVerified': true,
    };
    _isAuthenticated = true;
    notifyListeners();
  }

  void logout() {
    _isAuthenticated = false;
    notifyListeners();
  }

  void registerMember(Map<String, dynamic> data) {
    _member = {..._member, ...data, 'isVerified': true};
    _isAuthenticated = true;
    notifyListeners();
  }
}
