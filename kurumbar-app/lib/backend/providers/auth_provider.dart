import 'package:flutter/material.dart';

/// Manages member authentication and profile state.
class AuthProvider extends ChangeNotifier {
  bool _isAuthenticated;

  AuthProvider({bool initialAuth = false}) : _isAuthenticated = initialAuth;

  Map<String, dynamic> _member = {
    'id': 'KB-2026-8942',
    'nameEn': 'S. Bhuvanesan',
    'nameTa': 'சு. புவனேசன்',
    'phone': '+91 94432 12345',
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
