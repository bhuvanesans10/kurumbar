import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:kurumbar/backend/providers/app_locale_provider.dart';
import 'package:kurumbar/backend/api/protected_routes_api_service.dart';
import 'package:kurumbar/utils/design_system.dart';
import 'package:kurumbar/utils/image_resolver.dart';

class MarketplacePage extends StatefulWidget {
  const MarketplacePage({super.key});

  @override
  State<MarketplacePage> createState() => _MarketplacePageState();
}

class _MarketplacePageState extends State<MarketplacePage> {
  int _selectedTab = 0; // 0 = Santhai, 1 = Jobs

  List<Map<String, dynamic>> _products = [
    {
      'title': 'பாரம்பரிய கைத்தறி கம்பளி (Pure Wool Kambli)',
      'seller': 'எஸ். ராமர் (S. Ramar), சேலம்',
      'price': '₹2,800',
      'category': 'கைத்தறி (Handloom)',
      'rating': '4.9 ★',
      'image': 'assets/images/realistic/wool_kambli.jpg',
    },
    {
      'title': 'நாட்டு செம்மறி ஆடுகள் (Semmari Breeding Pair)',
      'seller': 'கே. முத்தையன் (K. Muthaiah), திண்டுக்கல்',
      'price': '₹18,500',
      'category': 'கால்நடை (Livestock)',
      'rating': '5.0 ★',
      'image': 'assets/images/realistic/sheep_kurumba.jpg',
    },
    {
      'title': 'ஆட்டு உரம் - இயற்கை உரம் (50kg)',
      'seller': 'எம். சண்முகம், தருமபுரி',
      'price': '₹450',
      'category': 'இயற்கை உரம் (Organic)',
      'rating': '4.8 ★',
      'image': 'assets/images/realistic/turmeric_spices.jpg',
    },
  ];

  List<Map<String, dynamic>> _jobs = [
    {
      'title': 'Accounts Executive & Tally',
      'company': 'Kurumbar Wool Cooperative Society',
      'location': 'சேலம் (Salem)',
      'salary': '₹20,000 - ₹25,000/மாதம்',
      'type': 'முழு நேரம் (Full-time)',
    },
    {
      'title': 'Handloom Weaving Supervisor',
      'company': 'Tamil Nadu Handloom Weaver Trust',
      'location': 'ஈரோடு (Erode)',
      'salary': '₹25,000 - ₹32,000/மாதம்',
      'type': 'முழு நேரம் (Full-time)',
    },
    {
      'title': 'Junior Mobile App Developer (Flutter)',
      'company': 'Tech Eesan Solutions',
      'location': 'Work From Home / Remote',
      'salary': '₹30,000 - ₹45,000/மாதம்',
      'type': 'ரிமோட் (Remote)',
    },
  ];

  @override
  void initState() {
    super.initState();
    _fetchLiveMarketAndJobs();
  }

  Future<void> _fetchLiveMarketAndJobs() async {
    final apiService = ProtectedRoutesApiService();
    try {
      // Fetch products
      final marketRes = await apiService.makeRequest(path: '/market?limit=50');
      if (marketRes.isSuccess && marketRes.data is Map<String, dynamic>) {
        final items = (marketRes.data as Map<String, dynamic>)['items'];
        if (items is List && items.isNotEmpty) {
          final mapped = items.map((m) {
            return {
              'title': m['titleTa'] ?? m['titleEn'] ?? '',
              'seller': '${m['sellerName']}, ${m['sellerDistrict']}',
              'price': '₹${m['price']}',
              'category': m['category'] == 'LIVESTOCK'
                  ? 'கால்நடை (Livestock)'
                  : m['category'] == 'WOOL_RUGS'
                      ? 'கைத்தறி (Handloom)'
                      : 'இயற்கை உணவு',
              'rating': '5.0 ★',
              'sellerPhone': (m['sellerPhone'] ?? '').toString(),
              'image': resolveCommunityImagePath(
                m['imageUrl']?.toString(),
                fallbackAsset: 'assets/images/realistic/wool_kambli.jpg',
              ),
            };
          }).toList();
          if (mounted) {
            setState(() {
              _products = mapped;
            });
          }
        }
      }

      // Fetch jobs
      final jobsRes = await apiService.makeRequest(path: '/jobs?limit=50');
      if (jobsRes.isSuccess && jobsRes.data is Map<String, dynamic>) {
        final jItems = (jobsRes.data as Map<String, dynamic>)['items'];
        if (jItems is List && jItems.isNotEmpty) {
          final mappedJobs = jItems.map((j) {
            return {
              'title': j['titleTa'] ?? j['titleEn'] ?? '',
              'company': j['company'] ?? '',
              'location': '${j['district']}, ${j['location']}',
              'salary': j['salaryRange'] ?? 'தகுதிக்கேற்ப',
              'type': j['jobType'] == 'FULL_TIME'
                  ? 'முழு நேரம் (Full-time)'
                  : 'பகுதி நேரம்',
            };
          }).toList();
          if (mounted) {
            setState(() {
              _jobs = mappedJobs;
            });
          }
        }
      }
    } catch (e) {
      debugPrint('Error fetching live market/jobs: $e');
    } finally {
      apiService.dispose();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isTa = context.watch<AppLocaleProvider>().locale.languageCode == 'ta';

    return Scaffold(
      backgroundColor: KurumbarDesignSystem.background,
      appBar: AppBar(
        title: Text(
          isTa ? 'குறும்பர் சந்தை & வேலைவாய்ப்பு' : 'Marketplace & Jobs',
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 18,
            color: KurumbarDesignSystem.primaryDark,
          ),
        ),
        actions: [
          IconButton(
            tooltip: isTa ? 'புதிய பதிவு' : 'Post Listing',
            icon: const Icon(Icons.add_circle_outline),
            onPressed: () => _showPostSheet(context, isTa),
          ),
        ],
      ),
      body: Column(
        children: [
          // Segmented Tabs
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
                            isTa ? '🛍️ சமுதாய சந்தை' : '🛍️ Marketplace',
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
                            isTa ? '💼 வேலைவாய்ப்பு' : '💼 Jobs Portal',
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

          // Content
          Expanded(
            child: _selectedTab == 0
                ? _buildMarketplaceList(isTa)
                : _buildJobsList(isTa),
          ),
        ],
      ),
    );
  }

  Widget _buildMarketplaceList(bool isTa) {
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _products.length,
      separatorBuilder: (context, index) => const SizedBox(height: 14),
      itemBuilder: (context, idx) {
        final p = _products[idx];
        return Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: KurumbarDesignSystem.border),
            boxShadow: KurumbarDesignSystem.cardShadow,
          ),
          child: Row(
            children: [
              Container(
                width: 90,
                height: 90,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  image: DecorationImage(
                    image: buildCommunityImageProvider(
                      p['image']?.toString(),
                      fallbackAsset: 'assets/images/realistic/wool_kambli.jpg',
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
                    Text(
                      p['title'],
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 13.5,
                        color: KurumbarDesignSystem.primaryDark,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Text(
                      p['seller'],
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: KurumbarDesignSystem.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          p['price'],
                          style: const TextStyle(
                            fontWeight: FontWeight.w900,
                            fontSize: 16,
                            color: KurumbarDesignSystem.primaryGreen,
                          ),
                        ),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: KurumbarDesignSystem.accentYellow,
                            foregroundColor: KurumbarDesignSystem.primaryDark,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 6,
                            ),
                            minimumSize: const Size(40, 32),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          onPressed: () {
                            final phone = (p['sellerPhone'] ?? '').toString().trim();
                            final displayPhone = phone.isNotEmpty
                                ? (phone.startsWith('+') ? phone : '+91 $phone')
                                : '+91 73053 47667';
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  isTa
                                      ? 'விற்பனையாளர் தொடர்பு எண்: $displayPhone'
                                      : 'Seller contact: $displayPhone',
                                ),
                                backgroundColor:
                                    KurumbarDesignSystem.primaryGreen,
                              ),
                            );
                          },
                          child: Text(
                            isTa ? 'வாங்க' : 'Buy Now',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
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
      },
    );
  }

  Widget _buildJobsList(bool isTa) {
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _jobs.length,
      separatorBuilder: (context, index) => const SizedBox(height: 14),
      itemBuilder: (context, idx) {
        final j = _jobs[idx];
        return Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: KurumbarDesignSystem.border),
            boxShadow: KurumbarDesignSystem.cardShadow,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      j['title'],
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                        color: KurumbarDesignSystem.primaryDark,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: KurumbarDesignSystem.primaryGreenLight,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      j['type'],
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: KurumbarDesignSystem.primaryGreen,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                j['company'],
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: KurumbarDesignSystem.textPrimary,
                ),
              ),
              Text(
                'இடம்: ${j['location']}',
                style: const TextStyle(
                  fontSize: 12,
                  color: KurumbarDesignSystem.textSecondary,
                ),
              ),
              const Divider(height: 18),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    j['salary'],
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.bold,
                      color: KurumbarDesignSystem.primaryGreen,
                    ),
                  ),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: KurumbarDesignSystem.primaryGreen,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 6,
                      ),
                      minimumSize: const Size(40, 32),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            isTa
                                ? 'விண்ணப்பம் பதிவு செய்யப்பட்டது'
                                : 'Application submitted',
                          ),
                          backgroundColor: KurumbarDesignSystem.primaryGreen,
                        ),
                      );
                    },
                    child: Text(
                      isTa ? 'விண்ணப்பிக்க' : 'Apply',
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
    );
  }

  void _showPostSheet(BuildContext context, bool isTa) {
    final isMarket = _selectedTab == 0;
    final titleCtrl = TextEditingController();
    final subCtrl = TextEditingController();
    final extraCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    bool submitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) => StatefulBuilder(
        builder: (ctx, setSheetState) => Padding(
          padding: EdgeInsets.only(
            left: 20,
            right: 20,
            top: 20,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  isMarket
                      ? (isTa ? 'புதிய பொருள் பதிவிடுக' : 'Post Market Product')
                      : (isTa ? 'புதிய வேலைவாய்ப்பு பதிவிடுக' : 'Post Job Vacancy'),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: titleCtrl,
                  decoration: InputDecoration(
                    labelText: isMarket
                        ? (isTa ? 'பொருளின் பெயர் *' : 'Product Title *')
                        : (isTa ? 'பணிப் பெயர் *' : 'Job Title *'),
                    border: const OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: subCtrl,
                  decoration: InputDecoration(
                    labelText: isMarket
                        ? (isTa ? 'விற்பனையாளர் பெயர் *' : 'Seller Name *')
                        : (isTa ? 'நிறுவனத்தின் பெயர் *' : 'Company Name *'),
                    border: const OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: extraCtrl,
                  keyboardType:
                      isMarket ? TextInputType.number : TextInputType.text,
                  decoration: InputDecoration(
                    labelText: isMarket
                        ? (isTa ? 'விலை (₹) *' : 'Price (INR) *')
                        : (isTa ? 'சம்பள விவரம்' : 'Salary Range'),
                    border: const OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(
                    labelText: isTa
                        ? '10 இலக்க கைபேசி எண் *'
                        : '10-digit Mobile *',
                    border: const OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: KurumbarDesignSystem.primaryGreen,
                      foregroundColor: Colors.white,
                    ),
                    onPressed: submitting
                        ? null
                        : () async {
                            final title = titleCtrl.text.trim();
                            final sub = subCtrl.text.trim();
                            final phone = phoneCtrl.text.trim();
                            if (title.length < 2 ||
                                sub.length < 2 ||
                                !RegExp(r'^[6-9]\d{9}$').hasMatch(phone)) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    isTa
                                        ? 'அனைத்து கட்டாய விவரங்களையும் சரியாக உள்ளிடவும்.'
                                        : 'Please fill all required fields accurately.',
                                  ),
                                ),
                              );
                              return;
                            }
                            setSheetState(() => submitting = true);
                            final api = ProtectedRoutesApiService();
                            try {
                              final res = isMarket
                                  ? await api.makeRequest(
                                      path: '/market',
                                      method: 'POST',
                                      body: {
                                        'titleTa': title,
                                        'titleEn': title,
                                        'category': 'OTHER',
                                        'price':
                                            double.tryParse(extraCtrl.text.trim()) ??
                                                0,
                                        'sellerName': sub,
                                        'sellerPhone': phone,
                                        'sellerDistrict': 'Salem (சேலம்)',
                                      },
                                    )
                                  : await api.makeRequest(
                                      path: '/jobs',
                                      method: 'POST',
                                      body: {
                                        'titleTa': title,
                                        'titleEn': title,
                                        'company': sub,
                                        'district': 'Salem (சேலம்)',
                                        'location': 'Tamil Nadu',
                                        'salaryRange': extraCtrl.text.trim().isEmpty
                                            ? null
                                            : extraCtrl.text.trim(),
                                        'contactPhone': phone,
                                      },
                                    );
                              if (ctx.mounted && res.isSuccess) {
                                Navigator.of(ctx).pop();
                                _fetchLiveMarketAndJobs();
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      isTa
                                          ? 'பதிவு வெற்றிகரமாகச் சேர்க்கப்பட்டது!'
                                          : 'Listing posted successfully!',
                                    ),
                                    backgroundColor:
                                        KurumbarDesignSystem.primaryGreen,
                                  ),
                                );
                              } else {
                                setSheetState(() => submitting = false);
                              }
                            } finally {
                              api.dispose();
                            }
                          },
                    child: Text(
                      submitting
                          ? (isTa ? 'சேமிக்கிறது...' : 'Posting...')
                          : (isTa ? 'பதிவிடு (Post)' : 'Post'),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
