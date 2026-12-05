import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:kurumbar/backend/providers/app_locale_provider.dart';
import 'package:kurumbar/backend/providers/auth_provider.dart';
import 'package:kurumbar/backend/api/protected_routes_api_service.dart';
import 'package:kurumbar/data/kulam_data.dart';
import 'package:kurumbar/utils/design_system.dart';

class RegistrationPage extends StatefulWidget {
  const RegistrationPage({super.key});

  @override
  State<RegistrationPage> createState() => _RegistrationPageState();
}

class _RegistrationPageState extends State<RegistrationPage> {
  int _step = 0; // 0 = Personal, 1 = Roots, 2 = Contact
  final _nameTaCtrl = TextEditingController();
  final _nameEnCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _pincodeCtrl = TextEditingController();
  final _kuladeivamCtrl = TextEditingController();
  String _selectedDistrict = 'ஈரோடு (Erode)';
  String _selectedKulam = kAllKurumbarKulamOptions.first;
  String _selectedBlood = 'O+';

  final List<String> _districts = [
    'அரியலூர் (Ariyalur)',
    'செங்கல்பட்டு (Chengalpattu)',
    'சென்னை (Chennai)',
    'கோயம்புத்தூர் (Coimbatore)',
    'கடலூர் (Cuddalore)',
    'தருமபுரி (Dharmapuri)',
    'திண்டுக்கல் (Dindigul)',
    'ஈரோடு (Erode)',
    'கள்ளக்குறிச்சி (Kallakurichi)',
    'காஞ்சிபுரம் (Kanchipuram)',
    'கன்னியாகுமரி (Kanyakumari)',
    'கரூர் (Karur)',
    'கிருஷ்ணகிரி (Krishnagiri)',
    'மதுரை (Madurai)',
    'மயிலாடுதுறை (Mayiladuthurai)',
    'நாகப்பட்டினம் (Nagapattinam)',
    'நாமக்கல் (Namakkal)',
    'நீலகிரி (Nilgiris)',
    'பெரம்பலூர் (Perambalur)',
    'புதுக்கோட்டை (Pudukkottai)',
    'இராமநாதபுரம் (Ramanathapuram)',
    'ராணிப்பேட்டை (Ranipet)',
    'சேலம் (Salem)',
    'சிவகங்கை (Sivaganga)',
    'தென்காசி (Tenkasi)',
    'தஞ்சாவூர் (Thanjavur)',
    'தேனி (Theni)',
    'தூத்துக்குடி (Thoothukudi)',
    'திருச்சிராப்பள்ளி (Tiruchirappalli)',
    'திருநெல்வேலி (Tirunelveli)',
    'திருப்பத்தூர் (Tirupathur)',
    'திருப்பூர் (Tiruppur)',
    'திருவள்ளூர் (Tiruvallur)',
    'திருவண்ணாமலை (Tiruvannamalai)',
    'திருவாரூர் (Tiruvarur)',
    'வேலூர் (Vellore)',
    'விழுப்புரம் (Viluppuram)',
    'விருதுநகர் (Virudhunagar)',
    'இதர மாவட்டம் / வெளிநாடு (Other / Diaspora)',
  ];

  @override
  void dispose() {
    _nameTaCtrl.dispose();
    _nameEnCtrl.dispose();
    _phoneCtrl.dispose();
    _addressCtrl.dispose();
    _pincodeCtrl.dispose();
    _kuladeivamCtrl.dispose();
    super.dispose();
  }

  bool _validateStep(int step, bool isTa) {
    if (step == 0) {
      if (_nameTaCtrl.text.trim().length < 2) {
        _showError(
          isTa
              ? 'உங்கள் பெயரை தமிழில் சரியாக உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்)'
              : 'Please enter your Tamil name (minimum 2 characters)',
        );
        return false;
      }
      if (_nameEnCtrl.text.trim().length < 2) {
        _showError(
          isTa
              ? 'உங்கள் பெயரை ஆங்கிலத்தில் உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்)'
              : 'Please enter your English name (minimum 2 characters)',
        );
        return false;
      }
      final phone = _phoneCtrl.text.trim();
      if (!RegExp(r'^[6-9]\d{9}$').hasMatch(phone)) {
        _showError(
          isTa
              ? 'சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (எ.கா: 9443212345)'
              : 'Please enter a valid 10-digit Indian mobile number',
        );
        return false;
      }
    } else if (step == 1) {
      if (_selectedKulam.isEmpty || _selectedDistrict.isEmpty) {
        _showError(
          isTa
              ? 'தயவுசெய்து உங்கள் குலம் மற்றும் சொந்த மாவட்டத்தை தேர்வு செய்யவும்'
              : 'Please select your Kulam and Native District',
        );
        return false;
      }
    } else if (step == 2) {
      if (_addressCtrl.text.trim().length < 8) {
        _showError(
          isTa
              ? 'முழுமையான குடியிருப்பு முகவரியை உள்ளிடவும் (குறைந்தது 8 எழுத்துகள்)'
              : 'Please enter your complete address (minimum 8 characters)',
        );
        return false;
      }
      final pin = _pincodeCtrl.text.trim();
      if (!RegExp(r'^\d{6}$').hasMatch(pin)) {
        _showError(
          isTa
              ? 'சரியான 6 இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும் (எ.கா: 638501)'
              : 'Please enter a valid 6-digit postal PIN code (e.g. 638501)',
        );
        return false;
      }
    }
    return true;
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: Colors.red.shade700,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _finishRegistration(bool isTa) async {
    if (!_validateStep(2, isTa)) return;

    String membershipId = 'TN04M${100000 + DateTime.now().millisecond}';
    try {
      final apiService = ProtectedRoutesApiService();
      final res = await apiService.makeRequest(
        path: '/members',
        method: 'POST',
        body: {
          'nameTa': _nameTaCtrl.text.trim(),
          'nameEn': _nameEnCtrl.text.trim(),
          'mobile': _phoneCtrl.text.trim(),
          'gender': 'MALE',
          'district': _selectedDistrict.split(' ')[0],
          'address': _addressCtrl.text.trim(),
          'pincode': _pincodeCtrl.text.trim(),
          'kulam': _selectedKulam.split('(')[0].trim(),
          if (_kuladeivamCtrl.text.trim().isNotEmpty)
            'kuladeivam': _kuladeivamCtrl.text.trim(),
          'bloodGroup': _selectedBlood,
        },
      );
      if (res.isSuccess && res.data is Map<String, dynamic>) {
        final data = res.data as Map<String, dynamic>;
        if (data['membershipId'] != null) {
          membershipId = data['membershipId'].toString();
        }
      }
    } catch (_) {
      // Graceful offline fallback
    }

    if (!mounted) return;

    context.read<AuthProvider>().registerMember({
      'nameTa': _nameTaCtrl.text.trim(),
      'nameEn': _nameEnCtrl.text.trim(),
      'phone': '+91 ${_phoneCtrl.text.trim()}',
      'district': _selectedDistrict,
      'kulam': _selectedKulam,
      if (_kuladeivamCtrl.text.trim().isNotEmpty)
        'kuladeivam': _kuladeivamCtrl.text.trim(),
      'bloodGroup': _selectedBlood,
      'address': '${_addressCtrl.text.trim()} - ${_pincodeCtrl.text.trim()}',
      'id': membershipId,
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          isTa
              ? 'உறுப்பினர் பதிவு வெற்றிகரமாக முடிந்தது! டிஜிட்டல் அட்டை உருவாக்கப்பட்டது.'
              : 'Registration completed! Digital ID Card generated.',
        ),
        backgroundColor: KurumbarDesignSystem.primaryGreen,
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final isTa = context.watch<AppLocaleProvider>().locale.languageCode == 'ta';

    return Scaffold(
      backgroundColor: KurumbarDesignSystem.background,
      appBar: AppBar(
        title: Text(
          isTa ? 'உறுப்பினர் புதிய பதிவு' : 'New Member Registration',
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 17,
            color: KurumbarDesignSystem.primaryDark,
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Progress Indicator
            Row(
              children: [
                _stepPill('1', isTa ? 'தனிநபர்' : 'Personal', 0),
                _stepDivider(),
                _stepPill('2', isTa ? 'சமூகம்' : 'Roots', 1),
                _stepDivider(),
                _stepPill('3', isTa ? 'முகவரி' : 'Contact', 2),
              ],
            ),
            const SizedBox(height: 24),

            // Form Content based on Step
            if (_step == 0) ...[
              _buildField('பெயர் (தமிழ்)', _nameTaCtrl, 'எ.கா: சு. புவனேசன்'),
              _buildField('Name (English)', _nameEnCtrl, 'e.g: S. Bhuvanesan'),
              _buildField(
                'தொலைபேசி எண்',
                _phoneCtrl,
                '9443212345',
                keyboardType: TextInputType.phone,
              ),
              const SizedBox(height: 12),
              const Text(
                'இரத்த வகை (Blood Group)',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: KurumbarDesignSystem.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _selectedBlood,
                decoration: _inputDecor(),
                items: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']
                    .map((b) => DropdownMenuItem(value: b, child: Text(b)))
                    .toList(),
                onChanged: (val) => setState(() => _selectedBlood = val!),
              ),
            ] else if (_step == 1) ...[
              Text(
                isTa
                    ? 'குலம் (Kulam / 84+ குறும்பர் குலங்கள்)'
                    : 'Kulam / Clan (All 84+ Kurumbar Kulams)',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: KurumbarDesignSystem.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              InkWell(
                onTap: () => _openKulamPicker(isTa),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 14,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: KurumbarDesignSystem.border),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          _selectedKulam,
                          style: const TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: KurumbarDesignSystem.primaryDark,
                          ),
                        ),
                      ),
                      const Icon(
                        Icons.search,
                        size: 18,
                        color: KurumbarDesignSystem.primaryGreen,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              _buildField(
                isTa
                    ? 'குலதெய்வம் & ஊர் (Kuladeivam Temple & Oor)'
                    : 'Kuladeivam Temple & Village (Oor)',
                _kuladeivamCtrl,
                'எ.கா: வீரபத்திரசாமி தொட்டம்மாள் — பூச்சியூர் (கோவை)',
              ),
              Builder(
                builder: (context) {
                  final suggestions = findKuladeivamSuggestions(_selectedKulam);
                  if (suggestions.isEmpty) return const SizedBox.shrink();
                  return Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: KurumbarDesignSystem.primaryGreenLight,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: KurumbarDesignSystem.primaryGreen.withValues(
                          alpha: 0.25,
                        ),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isTa
                              ? 'உங்கள் குலத்திற்கான குலதெய்வம் & ஊர் பரிந்துரைகள் (தொட்டுத் தேர்ந்தெடுக்கவும்):'
                              : 'Suggested Kuladeivam & Oor (tap to auto-fill):',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            color: KurumbarDesignSystem.primaryDark,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 6,
                          runSpacing: 6,
                          children: suggestions.take(8).map((s) {
                            final formatted =
                                '${s.kuladeivamTa} — ${s.oorTa} (${s.districtTa})';
                            return ActionChip(
                              label: Text(
                                '${s.kuladeivamTa} • ${s.oorTa}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: KurumbarDesignSystem.primaryDark,
                                ),
                              ),
                              backgroundColor: Colors.white,
                              side: BorderSide(
                                color: KurumbarDesignSystem.primaryGreen
                                    .withValues(alpha: 0.3),
                              ),
                              onPressed: () {
                                setState(() {
                                  _kuladeivamCtrl.text = formatted;
                                });
                              },
                            );
                          }).toList(),
                        ),
                      ],
                    ),
                  );
                },
              ),
              const SizedBox(height: 4),
              const Text(
                'சொந்த மாவட்டம் (Native District)',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                  color: KurumbarDesignSystem.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              DropdownButtonFormField<String>(
                initialValue: _selectedDistrict,
                decoration: _inputDecor(),
                items: _districts
                    .map(
                      (d) => DropdownMenuItem(
                        value: d,
                        child: Text(d, style: const TextStyle(fontSize: 13)),
                      ),
                    )
                    .toList(),
                onChanged: (val) => setState(() => _selectedDistrict = val!),
              ),
            ] else ...[
              _buildField(
                'முழு முகவரி (Residential Address)',
                _addressCtrl,
                'கதவு எண், தெரு, கிராமம், வட்டம்',
                maxLines: 2,
              ),
              _buildField(
                'அஞ்சல் குறியீட்டு எண் (Postal PIN Code)',
                _pincodeCtrl,
                '638501',
                keyboardType: TextInputType.number,
              ),
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: KurumbarDesignSystem.primaryGreenLight,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: KurumbarDesignSystem.primaryGreen.withValues(
                      alpha: 0.3,
                    ),
                  ),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.check_circle,
                      color: KurumbarDesignSystem.primaryGreen,
                      size: 24,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        isTa
                            ? 'அனைத்து விவரங்களும் தமிழ்நாடு குறும்பர் சங்க விதிமுறைகளின்படி சரிபார்க்கப்படும்.'
                            : 'Details verified per TN Kurumbar Community bylaws.',
                        style: const TextStyle(
                          fontSize: 12,
                          color: KurumbarDesignSystem.primaryDark,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],

            const SizedBox(height: 32),

            // Stepper Navigation
            Row(
              children: [
                if (_step > 0)
                  Expanded(
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      onPressed: () => setState(() => _step--),
                      child: Text(isTa ? 'முந்தைய படி' : 'Previous'),
                    ),
                  ),
                if (_step > 0) const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: KurumbarDesignSystem.primaryGreen,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    onPressed: () {
                      if (!_validateStep(_step, isTa)) return;
                      if (_step < 2) {
                        setState(() => _step++);
                      } else {
                        _finishRegistration(isTa);
                      }
                    },
                    child: Text(
                      _step == 2
                          ? (isTa ? 'பதிவை முடிக்க' : 'Complete & Generate ID')
                          : (isTa ? 'அடுத்த படி' : 'Next Step'),
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 14,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _stepPill(String num, String title, int s) {
    final active = _step == s;
    final done = _step > s;
    return Row(
      children: [
        CircleAvatar(
          radius: 14,
          backgroundColor: done
              ? KurumbarDesignSystem.primaryGreen
              : (active
                    ? KurumbarDesignSystem.accentYellow
                    : Colors.grey.shade300),
          child: Text(
            done ? '✓' : num,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.bold,
              color: done ? Colors.white : KurumbarDesignSystem.primaryDark,
            ),
          ),
        ),
        const SizedBox(width: 6),
        Text(
          title,
          style: TextStyle(
            fontSize: 11,
            fontWeight: active ? FontWeight.bold : FontWeight.w500,
            color: KurumbarDesignSystem.textPrimary,
          ),
        ),
      ],
    );
  }

  Widget _stepDivider() {
    return Expanded(
      child: Container(
        height: 2,
        margin: const EdgeInsets.symmetric(horizontal: 6),
        color: Colors.grey.shade300,
      ),
    );
  }

  Widget _buildField(
    String label,
    TextEditingController ctrl,
    String hint, {
    TextInputType? keyboardType,
    int maxLines = 1,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 13,
              color: KurumbarDesignSystem.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          TextField(
            controller: ctrl,
            keyboardType: keyboardType,
            maxLines: maxLines,
            decoration: _inputDecor(hint: hint),
          ),
        ],
      ),
    );
  }

  void _openKulamPicker(bool isTa) {
    String modalQuery = '';
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final filtered = kAllKurumbarKulamOptions
                .where(
                  (k) =>
                      modalQuery.trim().isEmpty ||
                      k.toLowerCase().contains(modalQuery.trim().toLowerCase()),
                )
                .toList();
            return DraggableScrollableSheet(
              initialChildSize: 0.72,
              minChildSize: 0.45,
              maxChildSize: 0.92,
              expand: false,
              builder: (_, scrollController) {
                return Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                  child: Column(
                    children: [
                      Container(
                        width: 40,
                        height: 4,
                        decoration: BoxDecoration(
                          color: Colors.grey.shade300,
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        isTa
                            ? 'உங்கள் குலத்தைத் தேர்வு செய்க (84+ குலங்கள்)'
                            : 'Select Your Kulam (84+ Clans)',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 15.5,
                          color: KurumbarDesignSystem.primaryDark,
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        onChanged: (v) => setModalState(() => modalQuery = v),
                        decoration: InputDecoration(
                          hintText: isTa
                              ? 'குலம் தேடுக (எ.கா: வெள்ளி, அரச, ஆரிய)...'
                              : 'Search Kulam...',
                          prefixIcon: const Icon(Icons.search, size: 20),
                          filled: true,
                          fillColor: KurumbarDesignSystem.background,
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 10,
                          ),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                            borderSide: const BorderSide(
                              color: KurumbarDesignSystem.border,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Expanded(
                        child: ListView.separated(
                          controller: scrollController,
                          itemCount: filtered.length,
                          separatorBuilder: (_, _) => const Divider(height: 1),
                          itemBuilder: (_, idx) {
                            final opt = filtered[idx];
                            final selected = opt == _selectedKulam;
                            return ListTile(
                              title: Text(
                                opt,
                                style: TextStyle(
                                  fontSize: 13.5,
                                  fontWeight: selected
                                      ? FontWeight.w900
                                      : FontWeight.w600,
                                  color: selected
                                      ? KurumbarDesignSystem.primaryGreen
                                      : KurumbarDesignSystem.textPrimary,
                                ),
                              ),
                              trailing: selected
                                  ? const Icon(
                                      Icons.check_circle,
                                      color: KurumbarDesignSystem.primaryGreen,
                                    )
                                  : null,
                              onTap: () {
                                setState(() => _selectedKulam = opt);
                                Navigator.pop(ctx);
                              },
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                );
              },
            );
          },
        );
      },
    );
  }

  InputDecoration _inputDecor({String? hint}) {
    return InputDecoration(
      hintText: hint,
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: KurumbarDesignSystem.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(
          color: KurumbarDesignSystem.primaryGreen,
          width: 2,
        ),
      ),
    );
  }
}
