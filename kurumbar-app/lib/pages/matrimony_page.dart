import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:kurumbar/backend/providers/app_locale_provider.dart';
import 'package:kurumbar/backend/api/protected_routes_api_service.dart';
import 'package:kurumbar/utils/design_system.dart';
import 'package:kurumbar/utils/image_resolver.dart';
import 'package:kurumbar/widgets/matrimony_registration_sheet.dart';

class MatrimonyPage extends StatefulWidget {
  const MatrimonyPage({super.key});

  @override
  State<MatrimonyPage> createState() => _MatrimonyPageState();
}

class _MatrimonyPageState extends State<MatrimonyPage> {
  int _selectedTab = 0; // 0 = Grooms, 1 = Brides

  List<Map<String, dynamic>> _grooms = [
    {
      'id': 'KM-M-101',
      'name': 'கே. கார்த்திகேயன் (K. Karthikeyan)',
      'age': 28,
      'height': "5'9\"",
      'education': 'B.E (Computer Science)',
      'profession': 'Senior Software Engineer, Chennai',
      'kulam': 'செல்ல குலம் (Chella Kulam)',
      'district': 'ஈரோடு (Erode)',
      'salary': '₹18 LPA',
      'image': 'assets/images/realistic/groom_karthikeyan.jpg',
    },
    {
      'id': 'KM-M-102',
      'name': 'எஸ். பிரவீன் குமார் (S. Praveen Kumar)',
      'age': 30,
      'height': "5'11\"",
      'education': 'M.B.A (Finance)',
      'profession': 'Branch Manager, SBI Coimbatore',
      'kulam': 'மன்னாடியார் குலம் (Mannadiyar)',
      'district': 'கோயம்புத்தூர் (Coimbatore)',
      'salary': '₹14 LPA',
      'image': 'assets/images/realistic/groom_dinesh.jpg',
    },
  ];

  List<Map<String, dynamic>> _brides = [
    {
      'id': 'KM-F-201',
      'name': 'ஆர். பிரியதர்ஷினி (R. Priyadharshini)',
      'age': 25,
      'height': "5'4\"",
      'education': 'M.Sc., B.Ed (Mathematics)',
      'profession': 'Govt High School Teacher, Salem',
      'kulam': 'காடை குலம் (Kaadai Kulam)',
      'district': 'சேலம் (Salem)',
      'salary': 'Govt Scale',
      'image': 'assets/images/realistic/bride_priyadarshini.jpg',
    },
    {
      'id': 'KM-F-202',
      'name': 'எம். சௌந்தர்யா (M. Soundarya)',
      'age': 26,
      'height': "5'5\"",
      'education': 'B.Tech (IT)',
      'profession': 'Data Analyst, Bengaluru',
      'kulam': 'பெரியான குலம் (Periyana Kulam)',
      'district': 'தருமபுரி (Dharmapuri)',
      'salary': '₹12 LPA',
      'image': 'assets/images/realistic/bride_sowmiya.jpg',
    },
  ];

  @override
  void initState() {
    super.initState();
    _fetchLiveMatrimony();
  }

  Future<void> _fetchLiveMatrimony() async {
    final apiService = ProtectedRoutesApiService();
    try {
      final res = await apiService.makeRequest(path: '/matrimony?limit=50');
      if (res.isSuccess && res.data is Map<String, dynamic>) {
        final items = (res.data as Map<String, dynamic>)['items'];
        if (items is List && items.isNotEmpty) {
          final List<Map<String, dynamic>> liveGrooms = [];
          final List<Map<String, dynamic>> liveBrides = [];

          for (final item in items) {
            if (item is! Map<String, dynamic>) continue;
            final nameTa = (item['nameTa'] ?? '').toString().trim();
            final nameEn = (item['nameEn'] ?? '').toString().trim();
            final displayName = nameEn.isEmpty || nameTa == nameEn
                ? (nameTa.isNotEmpty ? nameTa : nameEn)
                : '$nameTa ($nameEn)';
            final mapped = {
              'id': item['profileId'] ?? item['id'] ?? '',
              'name': displayName,
              'age': item['age'] ?? 25,
              'height': item['height'] ?? "5'7\"",
              'education': item['education'] ?? '',
              'profession': item['profession'] ?? '',
              'kulam': item['kulam'] ?? '',
              'district': item['district'] ?? '',
              'salary': item['income'] ?? '',
              'raasi': item['raasi'] ?? '',
              'nakshatram': item['nakshatram'] ?? '',
              'hasHoroscope': item['hasHoroscope'] == true,
              'image': resolveCommunityImagePath(
                item['photoUrl']?.toString(),
                fallbackAsset: item['gender'] == 'FEMALE'
                    ? 'assets/images/realistic/bride_priyadarshini.jpg'
                    : 'assets/images/realistic/groom_karthikeyan.jpg',
              ),
            };
            if (item['gender'] == 'FEMALE') {
              liveBrides.add(mapped);
            } else {
              liveGrooms.add(mapped);
            }
          }

          if (mounted) {
            setState(() {
              if (liveGrooms.isNotEmpty) _grooms = liveGrooms;
              if (liveBrides.isNotEmpty) _brides = liveBrides;
            });
          }
        }
      }
    } catch (e) {
      debugPrint('Error fetching live matrimony: $e');
    } finally {
      apiService.dispose();
    }
  }

  Future<void> _openRegistrationSheet(bool isTa) async {
    final created = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => MatrimonyRegistrationSheet(isTa: isTa),
    );
    if (created == null || !mounted) return;
    setState(() {
      if (created['kulam'] != null &&
          created['image']?.toString().contains('bride') == true) {
        _brides = [created, ..._brides];
        _selectedTab = 1;
      } else {
        _grooms = [created, ..._grooms];
        _selectedTab = 0;
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          isTa
              ? 'வரன் & ஜாதகம் பதிவு செய்யப்பட்டது (சரிபார்ப்பில்)'
              : 'Matrimony profile & Jathagam submitted (Pending Approval)',
        ),
        backgroundColor: KurumbarDesignSystem.primaryGreen,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isTa = context.watch<AppLocaleProvider>().locale.languageCode == 'ta';
    final currentList = _selectedTab == 0 ? _grooms : _brides;

    return Scaffold(
      backgroundColor: KurumbarDesignSystem.background,
      appBar: AppBar(
        title: Text(
          isTa ? 'குறும்பர் வரன் தேடல்' : 'Kurumbar Matrimony',
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 18,
            color: KurumbarDesignSystem.primaryDark,
          ),
        ),
        actions: [
          TextButton.icon(
            key: const Key('matrimony_register_appbar_btn'),
            onPressed: () => _openRegistrationSheet(isTa),
            icon: const Icon(Icons.add_circle_outline, size: 18),
            label: Text(
              isTa ? 'பதிவு செய்க' : 'Register',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        key: const Key('matrimony_register_fab'),
        onPressed: () => _openRegistrationSheet(isTa),
        backgroundColor: KurumbarDesignSystem.primaryGreen,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person_add_alt_1),
        label: Text(isTa ? 'வரன் & ஜாதகம் பதிவு' : 'Register Profile'),
      ),
      body: Column(
        children: [
          // Segmented Tab
          Container(
            color: Colors.white,
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
            child: Container(
              decoration: BoxDecoration(
                color: KurumbarDesignSystem.background,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: KurumbarDesignSystem.border),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _selectedTab = 0),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        decoration: BoxDecoration(
                          color: _selectedTab == 0
                              ? KurumbarDesignSystem.primaryGreen
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Center(
                          child: Text(
                            isTa ? '👨 மணமகன் (Grooms)' : '👨 Grooms',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 13,
                              color: _selectedTab == 0
                                  ? Colors.white
                                  : KurumbarDesignSystem.textPrimary,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: GestureDetector(
                      onTap: () => setState(() => _selectedTab = 1),
                      child: Container(
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        decoration: BoxDecoration(
                          color: _selectedTab == 1
                              ? KurumbarDesignSystem.primaryGreen
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Center(
                          child: Text(
                            isTa ? '👩 மணமகள் (Brides)' : '👩 Brides',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 13,
                              color: _selectedTab == 1
                                  ? Colors.white
                                  : KurumbarDesignSystem.textPrimary,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Profiles List
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: currentList.length,
              separatorBuilder: (context, index) => const SizedBox(height: 16),
              itemBuilder: (context, idx) {
                final p = currentList[idx];
                return Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: KurumbarDesignSystem.border),
                    boxShadow: KurumbarDesignSystem.cardShadow,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 80,
                            height: 95,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(12),
                              image: DecorationImage(
                                image: buildCommunityImageProvider(
                                  p['image']?.toString(),
                                  fallbackAsset: _selectedTab == 1
                                      ? 'assets/images/realistic/bride_priyadarshini.jpg'
                                      : 'assets/images/realistic/groom_karthikeyan.jpg',
                                ),
                                fit: BoxFit.cover,
                              ),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        p['name'],
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                          fontSize: 14,
                                          color:
                                              KurumbarDesignSystem.primaryDark,
                                        ),
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.green.shade50,
                                        borderRadius: BorderRadius.circular(4),
                                      ),
                                      child: const Text(
                                        'சரிபார்க்கப்பட்டது',
                                        style: TextStyle(
                                          fontSize: 9,
                                          fontWeight: FontWeight.bold,
                                          color: Colors.green,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${p['age']} வயது • ${p['height']}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: KurumbarDesignSystem.textSecondary,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  p['education'],
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: KurumbarDesignSystem.textPrimary,
                                  ),
                                ),
                                Text(
                                  p['profession'],
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: KurumbarDesignSystem.primaryGreen,
                                  ),
                                ),
                                if ((p['raasi'] ?? '').toString().isNotEmpty ||
                                    (p['nakshatram'] ?? '')
                                        .toString()
                                        .isNotEmpty) ...[
                                  const SizedBox(height: 3),
                                  Text(
                                    '${p['raasi'] ?? ''} • ${p['nakshatram'] ?? ''}',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      color: KurumbarDesignSystem.textSecondary,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                      const Divider(height: 20),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'குலம்: ${p['kulam']}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: KurumbarDesignSystem.textPrimary,
                                ),
                              ),
                              Text(
                                'மாவட்டம்: ${p['district']}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: KurumbarDesignSystem.textSecondary,
                                ),
                              ),
                            ],
                          ),
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor:
                                  KurumbarDesignSystem.primaryGreen,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(
                                horizontal: 14,
                                vertical: 8,
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                            ),
                            onPressed: () {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    isTa
                                        ? 'வரன் விபரம் அனுப்பப்பட்டது'
                                        : 'Interest expressed successfully',
                                  ),
                                  backgroundColor:
                                      KurumbarDesignSystem.primaryGreen,
                                ),
                              );
                            },
                            child: Text(
                              isTa ? 'தொடர்பு கொள்ள' : 'Contact Profile',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
