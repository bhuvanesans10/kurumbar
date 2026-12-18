import 'dart:convert';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kurumbar/backend/api/protected_routes_api_service.dart';
import 'package:kurumbar/data/kulam_data.dart';
import 'package:kurumbar/utils/design_system.dart';
import 'package:kurumbar/utils/dob_utils.dart';
import 'package:kurumbar/widgets/dob_picker.dart';

class UploadedJathagamFile {
  const UploadedJathagamFile({
    required this.fileName,
    required this.dataUrl,
    required this.isPdf,
  });

  final String fileName;
  final String dataUrl;
  final bool isPdf;
}

const List<String> kRaasiOptions = [
  'மேஷம் (Mesham)',
  'ரிஷபம் (Rishabam)',
  'மிதுனம் (Mithunam)',
  'கடகம் (Kadagam)',
  'சிம்மம் (Simmam)',
  'கன்னி (Kanni)',
  'துலாம் (Thulam)',
  'விருச்சிகம் (Viruchigam)',
  'தனுசு (Dhanusu)',
  'மகரம் (Makaram)',
  'கும்பம் (Kumbam)',
  'மீனம் (Meenam)',
];

const List<String> kNakshatramOptions = [
  'அஸ்வினி (Ashwini)',
  'பரணி (Bharani)',
  'கார்த்திகை (Krithigai)',
  'ரோகிணி (Rohini)',
  'மிருகசீரிடம் (Mrigashira)',
  'திருவாதிரை (Thiruvathirai)',
  'புனர்பூசம் (Punarpoosam)',
  'பூசம் (Poosam)',
  'ஆயில்யம் (Ayilyam)',
  'மகம் (Magam)',
  'பூரம் (Pooram)',
  'உத்திரம் (Uthiram)',
  'ஹஸ்தம் (Hastham)',
  'சித்திரை (Chithirai)',
  'சுவாதி (Swathi)',
  'விசாகம் (Visakam)',
  'அனுஷம் (Anusham)',
  'கேட்டை (Kettai)',
  'மூலம் (Moolam)',
  'பூராடம் (Pooradam)',
  'உத்திராடம் (Uthiradam)',
  'திருவோணம் (Thiruvonam)',
  'அவிட்டம் (Avittam)',
  'சதயம் (Sathayam)',
  'பூரட்டாதி (Poorattathi)',
  'உத்திரட்டாதி (Uthirattathi)',
  'ரேவதி (Revathi)',
];

const List<String> kDoshamOptions = [
  'தோஷம் இல்லை (No Dosham)',
  'செவ்வாய் தோஷம் (Sevvai Dosham)',
  'ராகு-கேது தோஷம் (Rahu-Ketu Dosham)',
  'சுத்த ஜாதகம் (Sutha Jathagam)',
];

class MatrimonyRegistrationSheet extends StatefulWidget {
  const MatrimonyRegistrationSheet({
    super.key,
    required this.isTa,
    this.apiService,
    this.onPickJathagam,
    this.onRegistered,
    this.referenceDate,
  });

  final bool isTa;
  final ProtectedRoutesApiService? apiService;
  final Future<UploadedJathagamFile?> Function()? onPickJathagam;
  final ValueChanged<Map<String, dynamic>>? onRegistered;
  final DateTime? referenceDate;

  @override
  State<MatrimonyRegistrationSheet> createState() =>
      _MatrimonyRegistrationSheetState();
}

class _MatrimonyRegistrationSheetState
    extends State<MatrimonyRegistrationSheet> {
  int _step = 0; // 0 = Profile & Contact, 1 = Astrology & Jathagam
  bool _isSubmitting = false;
  String? _errorText;

  final _nameCtrl = TextEditingController();
  final _birthTimeCtrl = TextEditingController();
  final _educationCtrl = TextEditingController();
  final _professionCtrl = TextEditingController();
  final _placeCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();

  String _gender = 'MALE';
  String _dob = '';
  String _birthPeriod = 'AM';
  String _kulam = kAllKurumbarKulamOptions.first;
  String _district = 'கோயம்புத்தூர் (Coimbatore)';
  String _height = "5'7\"";

  String _raasi = '';
  String _nakshatram = '';
  String _dosham = kDoshamOptions.first;
  String _horoscopeDate = '';
  UploadedJathagamFile? _jathagamFile;

  late final ProtectedRoutesApiService _apiService;
  late final bool _ownsApiService;

  static const List<String> _districts = [
    'கோயம்புத்தூர் (Coimbatore)',
    'ஈரோடு (Erode)',
    'திருப்பூர் (Tiruppur)',
    'சேலம் (Salem)',
    'நாமக்கல் (Namakkal)',
    'கரூர் (Karur)',
    'திண்டுக்கல் (Dindigul)',
    'தருமபுரி (Dharmapuri)',
    'கிருஷ்ணகிரி (Krishnagiri)',
    'சென்னை (Chennai)',
    'மதுரை (Madurai)',
    'இதர மாவட்டம் (Other)',
  ];

  @override
  void initState() {
    super.initState();
    _ownsApiService = widget.apiService == null;
    _apiService = widget.apiService ?? ProtectedRoutesApiService();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _birthTimeCtrl.dispose();
    _educationCtrl.dispose();
    _professionCtrl.dispose();
    _placeCtrl.dispose();
    _phoneCtrl.dispose();
    if (_ownsApiService) {
      _apiService.dispose();
    }
    super.dispose();
  }

  int get _minAgeForGender => _gender == 'MALE' ? 21 : 18;

  bool _validateStep1() {
    final isTa = widget.isTa;
    if (_nameCtrl.text.trim().length < 2) {
      setState(() {
        _errorText = isTa
            ? 'வரனின் பெயரை சரியாக உள்ளிடவும் (தமிழ் அல்லது ஆங்கிலம்)'
            : 'Please enter the profile name in Tamil or English (min 2 chars)';
      });
      return false;
    }
    if (_dob.isEmpty) {
      setState(() {
        _errorText = isTa
            ? 'பிறந்த ஆண்டு, மாதம் மற்றும் நாளை முழுமையாகத் தேர்ந்தெடுக்கவும்'
            : 'Please select complete Date of Birth (Year, Month, and Day)';
      });
      return false;
    }
    final age = calculateAgeFromIso(_dob, referenceDate: widget.referenceDate);
    if (age == null || age < _minAgeForGender) {
      setState(() {
        _errorText = isTa
            ? (_gender == 'MALE'
                  ? 'ஆண்களுக்கு குறைந்தது 21 வயது நிரம்பியிருக்க வேண்டும்'
                  : 'பெண்களுக்கு குறைந்தது 18 வயது நிரம்பியிருக்க வேண்டும்')
            : (_gender == 'MALE'
                  ? 'Men must be at least 21 years old'
                  : 'Women must be at least 18 years old');
      });
      return false;
    }
    if (_educationCtrl.text.trim().length < 2) {
      setState(() {
        _errorText = isTa
            ? 'கல்வித் தகுதியை உள்ளிடவும்'
            : 'Please enter education qualification';
      });
      return false;
    }
    if (_placeCtrl.text.trim().length < 2) {
      setState(() {
        _errorText = isTa
            ? 'ஊர் / இடத்தை உள்ளிடவும்'
            : 'Please enter place / city';
      });
      return false;
    }
    if (_birthTimeCtrl.text.trim().isNotEmpty &&
        !isValidBirthTime12h(_birthTimeCtrl.text)) {
      setState(() {
        _errorText = isTa
            ? 'சரியான 4 இலக்க பிறந்த நேரத்தை உள்ளிடவும் (எ.கா: 01:35)'
            : 'Enter a valid 4-digit birth time (HH:MM, 01:00-12:59)';
      });
      return false;
    }
    if (!isValidIndianMobile(_phoneCtrl.text)) {
      setState(() {
        _errorText = isTa
            ? 'சரியான 10 இலக்க இந்திய கைபேசி எண்ணை உள்ளிடவும் (6, 7, 8, 9 இல் துவங்க வேண்டும்)'
            : 'Please enter a valid 10-digit Indian mobile number (starting with 6-9)';
      });
      return false;
    }
    setState(() => _errorText = null);
    return true;
  }

  bool _validateStep2() {
    final isTa = widget.isTa;
    if (_raasi.isEmpty) {
      setState(() {
        _errorText = isTa
            ? 'ராசியை தேர்ந்தெடுக்கவும் (கட்டாயம்)'
            : 'Please select Raasi (Mandatory)';
      });
      return false;
    }
    if (_nakshatram.isEmpty) {
      setState(() {
        _errorText = isTa
            ? 'நட்சத்திரத்தை தேர்ந்தெடுக்கவும் (கட்டாயம்)'
            : 'Please select Nakshatram (Mandatory)';
      });
      return false;
    }
    if (_horoscopeDate.isEmpty) {
      setState(() {
        _errorText = isTa
            ? 'ஜாதகத் தேதியை தேர்ந்தெடுக்கவும்'
            : 'Please select Horoscope Date (Year, Month, Day)';
      });
      return false;
    }
    if (_jathagamFile == null) {
      setState(() {
        _errorText = isTa
            ? 'உங்கள் ஜாதகக் கோப்பை (JPG/PNG/PDF) பதிவேற்றம் செய்வது கட்டாயம்'
            : 'Please upload your Jathagam file (JPG/PNG/PDF)';
      });
      return false;
    }
    setState(() => _errorText = null);
    return true;
  }

  Future<void> _pickJathagam() async {
    final isTa = widget.isTa;
    if (widget.onPickJathagam != null) {
      final picked = await widget.onPickJathagam!();
      if (picked != null && mounted) {
        setState(() {
          _jathagamFile = picked;
          _errorText = null;
        });
      }
      return;
    }

    try {
      final files = await FilePicker.pickFiles(
        type: FileType.custom,
        allowedExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
      );
      if (files.isEmpty) return;
      final file = files.first;
      final bytes = await file.readAsBytes();
      if (bytes.isEmpty) {
        setState(() {
          _errorText = isTa
              ? 'கோப்பைப் படிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
              : 'Unable to read selected file. Please try again.';
        });
        return;
      }
      if (bytes.length > 2 * 1024 * 1024) {
        setState(() {
          _errorText = isTa
              ? 'ஜாதகக் கோப்பு 2MB க்குள் இருக்க வேண்டும்.'
              : 'Jathagam file size must be under 2 MB.';
        });
        return;
      }

      final ext = (file.extension ?? 'jpg').toLowerCase();
      final isPdf = ext == 'pdf';
      final mime = isPdf
          ? 'application/pdf'
          : (ext == 'png' ? 'image/png' : 'image/jpeg');
      final dataUrl = 'data:$mime;base64,${base64Encode(bytes)}';

      if (!mounted) return;
      setState(() {
        _jathagamFile = UploadedJathagamFile(
          fileName: file.name,
          dataUrl: dataUrl,
          isPdf: isPdf,
        );
        _errorText = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _errorText = isTa
            ? 'ஜாதகம் தேர்ந்தெடுப்பதில் பிழை: $e'
            : 'Failed to pick Jathagam file: $e';
      });
    }
  }

  Future<void> _submit() async {
    if (_isSubmitting || !_validateStep2()) return;

    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });

    final cleanName = _nameCtrl.text.trim();
    final phone = _phoneCtrl.text.trim();
    final computedAge =
        calculateAgeFromIso(_dob, referenceDate: widget.referenceDate) ??
        _minAgeForGender;

    final payload = {
      'nameTa': cleanName,
      'nameEn': cleanName,
      'gender': _gender,
      'dob': _dob,
      if (_birthTimeCtrl.text.trim().isNotEmpty)
        'birthTime': '${_birthTimeCtrl.text.trim()} $_birthPeriod',
      'age': computedAge,
      'height': _height,
      'kulam': _kulam.split('(')[0].trim(),
      'education': _educationCtrl.text.trim(),
      'profession': _professionCtrl.text.trim().isEmpty
          ? _educationCtrl.text.trim()
          : _professionCtrl.text.trim(),
      'district': _district.split('(')[0].trim(),
      'place': _placeCtrl.text.trim(),
      'contactPhone': phone,
      'raasi': _raasi,
      'nakshatram': _nakshatram,
      'dosham': _dosham,
      'horoscopeDate': _horoscopeDate,
      'horoscopeUrl': _jathagamFile!.dataUrl,
    };

    String profileId =
        'KMP-M-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}';
    try {
      final res = await _apiService.makeRequest(
        path: '/matrimony',
        method: 'POST',
        body: payload,
      );
      if (res.isSuccess && res.data is Map) {
        final data = Map<String, dynamic>.from(res.data as Map);
        profileId = (data['profileId'] ?? data['id'] ?? profileId).toString();
      }
    } catch (_) {
      // Allow graceful local preview even when API is offline.
    }

    if (!mounted) return;
    setState(() => _isSubmitting = false);

    final createdProfile = {
      'id': profileId,
      'name': cleanName,
      'age': computedAge,
      'height': _height,
      'education': _educationCtrl.text.trim(),
      'profession': _professionCtrl.text.trim().isEmpty
          ? _educationCtrl.text.trim()
          : _professionCtrl.text.trim(),
      'kulam': _kulam,
      'district': _district,
      'raasi': _raasi,
      'nakshatram': _nakshatram,
      'maskedPhone': maskPhoneNumber(phone),
      'hasHoroscope': true,
      'horoscopeFileName': _jathagamFile!.fileName,
      'status': 'PENDING',
      'image': _gender == 'FEMALE'
          ? 'assets/images/realistic/bride_priyadarshini.jpg'
          : 'assets/images/realistic/groom_karthikeyan.jpg',
    };

    widget.onRegistered?.call(createdProfile);
    Navigator.of(context).pop(createdProfile);
  }

  InputDecoration _decor(String hint) {
    return InputDecoration(
      hintText: hint,
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: KurumbarDesignSystem.border),
      ),
      enabledBorder: OutlineInputBorder(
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

  @override
  Widget build(BuildContext context) {
    final isTa = widget.isTa;
    final phonePreview = _phoneCtrl.text.length >= 5
        ? maskPhoneNumber(_phoneCtrl.text)
        : '98765*****';

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom,
        ),
        child: Container(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.92,
          ),
          decoration: const BoxDecoration(
            color: KurumbarDesignSystem.background,
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Header
              Container(
                padding: const EdgeInsets.fromLTRB(20, 14, 12, 14),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                  border: Border(
                    bottom: BorderSide(color: KurumbarDesignSystem.border),
                  ),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            isTa
                                ? 'புதிய வரன் & ஜாதகம் பதிவு'
                                : 'Register Matrimony Profile',
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: KurumbarDesignSystem.primaryDark,
                            ),
                          ),
                          Text(
                            _step == 0
                                ? (isTa
                                      ? 'படி 1/2: வரன் & தொடர்பு விவரங்கள்'
                                      : 'Step 1/2: Profile & Contact')
                                : (isTa
                                      ? 'படி 2/2: ராசி, நட்சத்திரம் & ஜாதகம் பதிவேற்றம்'
                                      : 'Step 2/2: Astrology & Jathagam Upload'),
                            style: const TextStyle(
                              fontSize: 12,
                              color: KurumbarDesignSystem.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close),
                    ),
                  ],
                ),
              ),

              if (_errorText != null)
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.red.shade50,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.red.shade300),
                  ),
                  child: Text(
                    _errorText!,
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: Colors.red.shade800,
                    ),
                  ),
                ),

              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: _step == 0
                      ? _buildStep1(isTa, phonePreview)
                      : _buildStep2(isTa),
                ),
              ),

              // Footer buttons
              Container(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                decoration: const BoxDecoration(
                  color: Colors.white,
                  border: Border(
                    top: BorderSide(color: KurumbarDesignSystem.border),
                  ),
                ),
                child: Row(
                  children: [
                    if (_step == 1) ...[
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => setState(() {
                            _step = 0;
                            _errorText = null;
                          }),
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: Text(isTa ? 'பின்செல்' : 'Back'),
                        ),
                      ),
                      const SizedBox(width: 12),
                    ],
                    Expanded(
                      flex: 2,
                      child: ElevatedButton(
                        onPressed: _isSubmitting
                            ? null
                            : () {
                                if (_step == 0) {
                                  if (_validateStep1()) {
                                    setState(() => _step = 1);
                                  }
                                } else {
                                  _submit();
                                }
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: KurumbarDesignSystem.primaryGreen,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: Text(
                          _isSubmitting
                              ? (isTa ? 'சேமிக்கிறது...' : 'Submitting...')
                              : (_step == 0
                                    ? (isTa
                                          ? 'அடுத்தது: ஜாதகம் பதிவேற்றம்'
                                          : 'Next: Upload Jathagam')
                                    : (isTa
                                          ? 'பதிவு செய்க'
                                          : 'Submit Profile')),
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStep1(bool isTa, String phonePreview) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _fieldLabel(
          isTa
              ? 'வரனின் பெயர் (தமிழ் அல்லது ஆங்கிலம்) *'
              : 'Profile Name (Tamil or English) *',
        ),
        TextField(
          key: const Key('matrimony_name_field'),
          controller: _nameCtrl,
          decoration: _decor(
            isTa
                ? 'எ.கா: Dr. மனோஜ் V / K. Karthikeyan'
                : 'e.g: Dr. Manoj V / K. Karthikeyan',
          ),
        ),
        const SizedBox(height: 14),

        _fieldLabel(
          isTa ? 'பாலினம் & குறைந்தபட்ச வயது *' : 'Gender & Age Rule *',
        ),
        Row(
          children: [
            Expanded(
              child: ChoiceChip(
                key: const Key('matrimony_gender_male'),
                label: Text(isTa ? 'மணமகன் (21+)' : 'Groom (21+)'),
                selected: _gender == 'MALE',
                selectedColor: KurumbarDesignSystem.primaryGreenLight,
                onSelected: (_) => setState(() {
                  _gender = 'MALE';
                  _errorText = null;
                }),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ChoiceChip(
                key: const Key('matrimony_gender_female'),
                label: Text(isTa ? 'மணமகள் (18+)' : 'Bride (18+)'),
                selected: _gender == 'FEMALE',
                selectedColor: KurumbarDesignSystem.primaryGreenLight,
                onSelected: (_) => setState(() {
                  _gender = 'FEMALE';
                  _errorText = null;
                }),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),

        DateOfBirthPicker(
          value: _dob,
          isTa: isTa,
          minAge: _minAgeForGender,
          referenceDate: widget.referenceDate,
          labelTa: _gender == 'MALE'
              ? 'பிறந்த தேதி (ஆண்கள் 21+ வயது) *'
              : 'பிறந்த தேதி (பெண்கள் 18+ வயது) *',
          labelEn: _gender == 'MALE'
              ? 'Date of Birth (Men 21+ yrs) *'
              : 'Date of Birth (Women 18+ yrs) *',
          onChanged: (iso) => setState(() => _dob = iso),
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'பிறந்த நேரம் (Birth Time)' : 'Birth Time (HH:MM)'),
        Row(
          children: [
            Expanded(
              flex: 2,
              child: TextField(
                key: const Key('matrimony_birth_time_field'),
                controller: _birthTimeCtrl,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  TextInputFormatter.withFunction((oldValue, newValue) {
                    final formatted = formatBirthTimeDigits(newValue.text);
                    return TextEditingValue(
                      text: formatted,
                      selection: TextSelection.collapsed(
                        offset: formatted.length,
                      ),
                    );
                  }),
                ],
                decoration: _decor('01:35'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: DropdownButtonFormField<String>(
                initialValue: _birthPeriod,
                decoration: _decor(''),
                items: const ['AM', 'PM']
                    .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                    .toList(),
                onChanged: (val) => setState(() => _birthPeriod = val ?? 'AM'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'குலம் *' : 'Kulam *'),
        DropdownButtonFormField<String>(
          initialValue: _kulam,
          isExpanded: true,
          decoration: _decor(''),
          items: kAllKurumbarKulamOptions
              .map(
                (k) => DropdownMenuItem(
                  value: k,
                  child: Text(k, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (val) => setState(() => _kulam = val!),
        ),
        const SizedBox(height: 14),

        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _fieldLabel(isTa ? 'மாவட்டம் *' : 'District *'),
                  DropdownButtonFormField<String>(
                    initialValue: _district,
                    isExpanded: true,
                    decoration: _decor(''),
                    items: _districts
                        .map(
                          (d) => DropdownMenuItem(
                            value: d,
                            child: Text(d, overflow: TextOverflow.ellipsis),
                          ),
                        )
                        .toList(),
                    onChanged: (val) => setState(() => _district = val!),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _fieldLabel(isTa ? 'உயரம்' : 'Height'),
                  DropdownButtonFormField<String>(
                    initialValue: _height,
                    isExpanded: true,
                    decoration: _decor(''),
                    items:
                        const [
                              "5'0\"",
                              "5'2\"",
                              "5'4\"",
                              "5'6\"",
                              "5'7\"",
                              "5'9\"",
                              "5'11\"",
                              "6'1\"",
                            ]
                            .map(
                              (h) => DropdownMenuItem(value: h, child: Text(h)),
                            )
                            .toList(),
                    onChanged: (val) => setState(() => _height = val!),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'கல்வித் தகுதி *' : 'Education *'),
        TextField(
          key: const Key('matrimony_education_field'),
          controller: _educationCtrl,
          decoration: _decor(isTa ? 'எ.கா: B.E., MBA' : 'e.g: B.E., MBA'),
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'தொழில் / பணி' : 'Occupation / Profession'),
        TextField(
          controller: _professionCtrl,
          decoration: _decor(
            isTa ? 'எ.கா: Software Engineer' : 'e.g: Software Engineer',
          ),
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'ஊர் / இடம் *' : 'Place / City *'),
        TextField(
          key: const Key('matrimony_place_field'),
          controller: _placeCtrl,
          decoration: _decor(isTa ? 'எ.கா: கோயம்புத்தூர்' : 'e.g: Coimbatore'),
        ),
        const SizedBox(height: 14),

        _fieldLabel(
          isTa
              ? 'கைபேசி எண் (10 இலக்கம் - நிர்வாகி அனுமதிக்குப் பிறகே தெரியும்) *'
              : 'Mobile Number (10 digits - Shown after Admin approval) *',
        ),
        TextField(
          key: const Key('matrimony_phone_field'),
          controller: _phoneCtrl,
          keyboardType: TextInputType.phone,
          maxLength: 10,
          inputFormatters: [FilteringTextInputFormatter.digitsOnly],
          onChanged: (_) => setState(() {}),
          decoration: _decor('9876543210')
              .copyWith(counterText: '', prefixText: '+91 '),
        ),
        const SizedBox(height: 4),
        Text(
          isTa
              ? 'அங்கீகாரத்திற்கு முன் காட்சி: $phonePreview'
              : 'Preview before approval: $phonePreview',
          style: const TextStyle(
            fontSize: 11.5,
            fontWeight: FontWeight.w600,
            color: KurumbarDesignSystem.primaryDark,
          ),
        ),
      ],
    );
  }

  Widget _buildStep2(bool isTa) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _fieldLabel(isTa ? 'ராசி (Raasi) *' : 'Raasi *'),
        DropdownButtonFormField<String>(
          key: const Key('matrimony_raasi_dropdown'),
          initialValue: _raasi.isEmpty ? null : _raasi,
          isExpanded: true,
          hint: Text(isTa ? 'ராசியை தேர்ந்தெடுக்கவும்' : 'Select Raasi'),
          decoration: _decor(''),
          items: kRaasiOptions
              .map(
                (r) => DropdownMenuItem(
                  value: r,
                  child: Text(r, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (val) => setState(() => _raasi = val ?? ''),
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'நட்சத்திரம் (Nakshatram) *' : 'Nakshatram *'),
        DropdownButtonFormField<String>(
          key: const Key('matrimony_nakshatram_dropdown'),
          initialValue: _nakshatram.isEmpty ? null : _nakshatram,
          isExpanded: true,
          hint: Text(
            isTa ? 'நட்சத்திரத்தை தேர்ந்தெடுக்கவும்' : 'Select Nakshatram',
          ),
          decoration: _decor(''),
          items: kNakshatramOptions
              .map(
                (n) => DropdownMenuItem(
                  value: n,
                  child: Text(n, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (val) => setState(() => _nakshatram = val ?? ''),
        ),
        const SizedBox(height: 14),

        _fieldLabel(isTa ? 'தோஷம் (Dosham)' : 'Dosham'),
        DropdownButtonFormField<String>(
          initialValue: _dosham,
          isExpanded: true,
          decoration: _decor(''),
          items: kDoshamOptions
              .map(
                (d) => DropdownMenuItem(
                  value: d,
                  child: Text(d, overflow: TextOverflow.ellipsis),
                ),
              )
              .toList(),
          onChanged: (val) => setState(() => _dosham = val!),
        ),
        const SizedBox(height: 14),

        DateOfBirthPicker(
          value: _horoscopeDate,
          isTa: isTa,
          minAge: 0,
          maxAge: 30,
          showAgeBadge: false,
          referenceDate: widget.referenceDate,
          labelTa: 'ஜாதகத் தேதி (Horoscope Date) *',
          labelEn: 'Horoscope Date *',
          onChanged: (iso) => setState(() => _horoscopeDate = iso),
        ),
        const SizedBox(height: 16),

        // 3-step How to Upload Jathagam Guide
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: KurumbarDesignSystem.primaryGreenLight,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: KurumbarDesignSystem.primaryGreen.withValues(alpha: 0.3),
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                isTa
                    ? 'ஜாதகம் பதிவேற்றுவது எப்படி? (How to Upload Jathagam)'
                    : 'How to Upload Jathagam (3 Easy Steps)',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: KurumbarDesignSystem.primaryDark,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                isTa
                    ? '1. உங்கள் ஜாதகக் கட்டம் தெளிவாகத் தெரியுமாறு புகைப்படம் (JPG/PNG) அல்லது PDF ஆக சேமிக்கவும்.\n'
                          '2. கீழே உள்ள "ஜாதகக் கோப்பைத் தேர்ந்தெடு" பொத்தானை அழுத்தி உங்கள் கோப்பை இணைக்கவும் (அதிகபட்சம் 2MB).\n'
                          '3. தனியாகக் கட்டம் நிரப்பத் தேவையில்லை — நீங்கள் பதிவேற்றும் ஜாதகம் மட்டுமே பயோடேட்டாவில் இணைக்கப்படும்.'
                    : '1. Take a clear photo (JPG/PNG) or PDF scan of your written/printed Jathagam.\n'
                          '2. Tap "Select Jathagam File" below to attach it (max 2 MB).\n'
                          '3. No manual kattam grid entry needed — only your uploaded Jathagam is used.',
                style: const TextStyle(
                  fontSize: 11.5,
                  height: 1.45,
                  color: KurumbarDesignSystem.textPrimary,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        OutlinedButton.icon(
          key: const Key('matrimony_upload_jathagam_btn'),
          onPressed: _pickJathagam,
          icon: const Icon(Icons.upload_file),
          label: Text(
            _jathagamFile == null
                ? (isTa
                      ? 'ஜாதகக் கோப்பைத் தேர்ந்தெடு (JPG/PNG/PDF) *'
                      : 'Select Jathagam File (JPG/PNG/PDF) *')
                : (isTa
                      ? '✓ ${_jathagamFile!.fileName} — மாற்றவும்'
                      : '✓ ${_jathagamFile!.fileName} — Change File'),
          ),
          style: OutlinedButton.styleFrom(
            minimumSize: const Size(double.infinity, 50),
            foregroundColor: KurumbarDesignSystem.primaryDark,
            side: BorderSide(
              color: _jathagamFile != null
                  ? KurumbarDesignSystem.primaryGreen
                  : KurumbarDesignSystem.border,
              width: _jathagamFile != null ? 2 : 1,
            ),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
        ),
      ],
    );
  }

  Widget _fieldLabel(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Text(
        text,
        style: const TextStyle(
          fontWeight: FontWeight.bold,
          fontSize: 12.5,
          color: KurumbarDesignSystem.textPrimary,
        ),
      ),
    );
  }
}
