import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:kurumbar/backend/providers/app_locale_provider.dart';
import 'package:kurumbar/data/kulam_data.dart';
import 'package:kurumbar/utils/design_system.dart';

class KulamDirectoryPage extends StatefulWidget {
  const KulamDirectoryPage({super.key});

  @override
  State<KulamDirectoryPage> createState() => _KulamDirectoryPageState();
}

class _KulamDirectoryPageState extends State<KulamDirectoryPage>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  final TextEditingController _searchCtrl = TextEditingController();
  final TextEditingController _kulam84SearchCtrl = TextEditingController();

  String _searchQuery = '';
  String _kulam84Query = '';
  String _selectedDistrict = 'ALL';
  String _selectedKulam = 'ALL';

  late final List<String> _districts;
  late final List<String> _kulamNames;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _districts = getUniqueKulamDistricts();
    _kulamNames = getUniqueKulamNames();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchCtrl.dispose();
    _kulam84SearchCtrl.dispose();
    super.dispose();
  }

  List<KulamDeityRecord> get _filteredRecords {
    final q = _searchQuery.trim().toLowerCase();
    return kKulamKuladeivamRecords.where((r) {
      if (_selectedDistrict != 'ALL' && r.districtTa != _selectedDistrict) {
        return false;
      }
      if (_selectedKulam != 'ALL' && r.kulamTa != _selectedKulam) {
        return false;
      }
      if (q.isEmpty) return true;
      return r.kulamTa.toLowerCase().contains(q) ||
          r.kulamFamilyTa.toLowerCase().contains(q) ||
          r.kuladeivamTa.toLowerCase().contains(q) ||
          r.oorTa.toLowerCase().contains(q) ||
          r.districtTa.toLowerCase().contains(q) ||
          r.districtEn.toLowerCase().contains(q) ||
          r.slNo.toLowerCase().contains(q);
    }).toList();
  }

  List<KulamTypeItem> get _filtered84Kulams {
    final q = _kulam84Query.trim().toLowerCase();
    if (q.isEmpty) return kKurumbar84Kulams;
    return kKurumbar84Kulams
        .where(
          (k) =>
              k.nameTa.toLowerCase().contains(q) ||
              k.nameEn.toLowerCase().contains(q) ||
              k.id.toString() == q,
        )
        .toList();
  }

  int _countMatchesForKulam84(KulamTypeItem item) {
    return kKulamKuladeivamRecords
        .where(
          (r) =>
              r.kulamTa.contains(item.searchKey) ||
              item.searchKey.contains(r.kulamTa) ||
              r.kulamFamilyTa.contains(item.searchKey),
        )
        .length;
  }

  bool get _hasActiveFilters =>
      _searchQuery.trim().isNotEmpty ||
      _selectedDistrict != 'ALL' ||
      _selectedKulam != 'ALL';

  void _resetFilters() {
    setState(() {
      _searchCtrl.clear();
      _searchQuery = '';
      _selectedDistrict = 'ALL';
      _selectedKulam = 'ALL';
    });
  }

  void _jumpToDirectoryWithSearch(String searchKey) {
    setState(() {
      _selectedDistrict = 'ALL';
      _selectedKulam = 'ALL';
      _searchQuery = searchKey;
      _searchCtrl.text = searchKey;
    });
    _tabController.animateTo(0);
  }

  void _openKulamFilterSheet(bool isTa) {
    String modalSearch = '';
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
            final filtered = _kulamNames
                .where(
                  (k) =>
                      modalSearch.trim().isEmpty ||
                      k.toLowerCase().contains(modalSearch.trim().toLowerCase()),
                )
                .toList();
            return DraggableScrollableSheet(
              initialChildSize: 0.7,
              minChildSize: 0.45,
              maxChildSize: 0.9,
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
                        isTa ? 'குலத்தைத் தேர்வு செய்க' : 'Select Kulam (Clan)',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 16,
                          color: KurumbarDesignSystem.primaryDark,
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        onChanged: (v) => setModalState(() => modalSearch = v),
                        decoration: InputDecoration(
                          hintText: isTa
                              ? 'குலம் தேடுக...'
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
                      const SizedBox(height: 10),
                      Expanded(
                        child: ListView(
                          controller: scrollController,
                          children: [
                            ListTile(
                              leading: const Icon(
                                Icons.apps,
                                color: KurumbarDesignSystem.primaryGreen,
                              ),
                              title: Text(
                                isTa
                                    ? 'அனைத்து குலங்களும் (${kKulamKuladeivamRecords.length})'
                                    : 'All Kulams (${kKulamKuladeivamRecords.length})',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              selected: _selectedKulam == 'ALL',
                              onTap: () {
                                setState(() => _selectedKulam = 'ALL');
                                Navigator.pop(ctx);
                              },
                            ),
                            const Divider(height: 1),
                            ...filtered.map((kulam) {
                              final count = kKulamKuladeivamRecords
                                  .where((r) => r.kulamTa == kulam)
                                  .length;
                              return ListTile(
                                title: Text(
                                  '$kulam குலம்',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    color: KurumbarDesignSystem.primaryDark,
                                  ),
                                ),
                                trailing: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color:
                                        KurumbarDesignSystem.primaryGreenLight,
                                    borderRadius: BorderRadius.circular(20),
                                  ),
                                  child: Text(
                                    '$count',
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.bold,
                                      color: KurumbarDesignSystem.primaryGreen,
                                    ),
                                  ),
                                ),
                                selected: _selectedKulam == kulam,
                                onTap: () {
                                  setState(() => _selectedKulam = kulam);
                                  Navigator.pop(ctx);
                                },
                              );
                            }),
                          ],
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

  void _showRecordDetailSheet(KulamDeityRecord rec, bool isTa) {
    final related = kKulamKuladeivamRecords
        .where((r) => r.kulamFamilyTa == rec.kulamFamilyTa && r.id != rec.id)
        .toList();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return DraggableScrollableSheet(
          initialChildSize: 0.65,
          minChildSize: 0.45,
          maxChildSize: 0.9,
          expand: false,
          builder: (_, scrollController) {
            return ListView(
              controller: scrollController,
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: Colors.grey.shade300,
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: KurumbarDesignSystem.primaryDark,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        '#${rec.slNo}',
                        style: const TextStyle(
                          color: KurumbarDesignSystem.accentYellow,
                          fontWeight: FontWeight.w900,
                          fontSize: 12,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '${rec.kulamTa} குலம்',
                        style: const TextStyle(
                          fontSize: 19,
                          fontWeight: FontWeight.w900,
                          color: KurumbarDesignSystem.primaryDark,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFFBEB),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFFDE68A)),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        isTa
                            ? 'குலதெய்வம் சாமி பெயர்'
                            : 'Kuladeivam (Clan Deity)',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF92400E),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        rec.kuladeivamTa,
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w900,
                          color: KurumbarDesignSystem.primaryDark,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                _detailRow(
                  Icons.location_city_outlined,
                  isTa ? 'குலதெய்வ ஊர் (Oor)' : 'Kuladeivam Oor (Village)',
                  rec.oorTa,
                ),
                const SizedBox(height: 8),
                _detailRow(
                  Icons.map_outlined,
                  isTa ? 'மாவட்டம் (District)' : 'District',
                  '${rec.districtTa} (${rec.districtEn})',
                ),
                const SizedBox(height: 8),
                _detailRow(
                  Icons.groups_outlined,
                  isTa ? 'குலத் தொகுதி' : 'Kulam Group',
                  rec.kulamFamilyTa,
                ),
                if (related.isNotEmpty) ...[
                  const SizedBox(height: 20),
                  Text(
                    isTa
                        ? '${rec.kulamTa} குலத்தின் பிற குலதெய்வ ஊர்கள் (${related.length})'
                        : 'Other Temples for ${rec.kulamTa} Kulam (${related.length})',
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: KurumbarDesignSystem.primaryDark,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ...related.map(
                    (rel) => Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: KurumbarDesignSystem.background,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: KurumbarDesignSystem.border),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            rel.kuladeivamTa,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 13.5,
                              color: KurumbarDesignSystem.primaryDark,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${rel.oorTa} • ${rel.districtTa} (${rel.districtEn})',
                            style: const TextStyle(
                              fontSize: 12,
                              color: KurumbarDesignSystem.textSecondary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            );
          },
        );
      },
    );
  }

  Widget _detailRow(IconData icon, String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: KurumbarDesignSystem.cardBg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: KurumbarDesignSystem.border),
      ),
      child: Row(
        children: [
          Icon(icon, size: 20, color: KurumbarDesignSystem.primaryGreen),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.bold,
                    color: KurumbarDesignSystem.textSecondary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: KurumbarDesignSystem.textPrimary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isTa = context.watch<AppLocaleProvider>().locale.languageCode == 'ta';
    final records = _filteredRecords;
    final kulams84 = _filtered84Kulams;

    return Scaffold(
      backgroundColor: KurumbarDesignSystem.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              isTa ? 'குலமும் குலதெய்வமும்' : 'Kulam & Kuladeivam',
              style: const TextStyle(
                fontWeight: FontWeight.w900,
                fontSize: 17,
                color: KurumbarDesignSystem.primaryDark,
              ),
            ),
            Text(
              isTa
                  ? '84 குல வகைகள் • 166 குலதெய்வத் திருத்தலங்கள்'
                  : '84 Kulam Types • 166 Sacred Temple Records',
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: KurumbarDesignSystem.textSecondary,
              ),
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 10),
            child: ActionChip(
              label: Text(
                isTa ? 'EN' : 'தமிழ்',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.bold,
                  color: KurumbarDesignSystem.primaryDark,
                ),
              ),
              backgroundColor: KurumbarDesignSystem.primaryGreenLight,
              onPressed: () => context.read<AppLocaleProvider>().toggleLocale(),
            ),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          labelColor: KurumbarDesignSystem.primaryDark,
          unselectedLabelColor: KurumbarDesignSystem.textSecondary,
          indicatorColor: KurumbarDesignSystem.primaryGreen,
          indicatorWeight: 3,
          labelStyle: const TextStyle(
            fontWeight: FontWeight.w800,
            fontSize: 12.5,
          ),
          tabs: [
            Tab(
              text: isTa
                  ? 'குலதெய்வம் & ஊர் (166)'
                  : 'Deities & Oor (166)',
            ),
            Tab(
              text: isTa ? '84 குல வகைகள்' : '84 Kulam Types',
            ),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          // =================================================================
          // TAB 1: KULAM, KULADEIVAM & OOR DIRECTORY
          // =================================================================
          Column(
            children: [
              Container(
                color: Colors.white,
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 10),
                child: Column(
                  children: [
                    // Search Field
                    TextField(
                      controller: _searchCtrl,
                      onChanged: (v) => setState(() => _searchQuery = v),
                      decoration: InputDecoration(
                        hintText: isTa
                            ? 'குலம், குலதெய்வம், ஊர், மாவட்டம் தேடுக...'
                            : 'Search Kulam, Deity, Oor or District...',
                        hintStyle: const TextStyle(fontSize: 13),
                        prefixIcon: const Icon(
                          Icons.search,
                          color: KurumbarDesignSystem.primaryGreen,
                        ),
                        suffixIcon: _searchQuery.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear, size: 18),
                                onPressed: () {
                                  _searchCtrl.clear();
                                  setState(() => _searchQuery = '');
                                },
                              )
                            : null,
                        filled: true,
                        fillColor: KurumbarDesignSystem.background,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(
                            color: KurumbarDesignSystem.border,
                          ),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(
                            color: KurumbarDesignSystem.border,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),

                    // Kulam Filter Button + Result Counter
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => _openKulamFilterSheet(isTa),
                            icon: const Icon(Icons.filter_list, size: 16),
                            label: Text(
                              _selectedKulam == 'ALL'
                                  ? (isTa ? 'குலம் தேர்வு' : 'Filter Kulam')
                                  : '$_selectedKulam குலம்',
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size(0, 38),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                              ),
                              backgroundColor: _selectedKulam == 'ALL'
                                  ? Colors.white
                                  : KurumbarDesignSystem.primaryGreenLight,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: KurumbarDesignSystem.primaryGreenLight,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            isTa
                                ? '${records.length} பதிவுகள்'
                                : '${records.length} found',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: KurumbarDesignSystem.primaryDark,
                            ),
                          ),
                        ),
                        if (_hasActiveFilters) ...[
                          const SizedBox(width: 6),
                          IconButton(
                            onPressed: _resetFilters,
                            tooltip: isTa ? 'அழி' : 'Reset',
                            icon: const Icon(
                              Icons.refresh,
                              color: KurumbarDesignSystem.error,
                              size: 20,
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 8),

                    // Horizontal District Filter Chips
                    SizedBox(
                      height: 34,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: [
                          _districtChip(
                            label: isTa ? 'அனைத்து மாவட்டங்கள்' : 'All Districts',
                            selected: _selectedDistrict == 'ALL',
                            onTap: () =>
                                setState(() => _selectedDistrict = 'ALL'),
                          ),
                          ..._districts.map(
                            (d) => _districtChip(
                              label: d,
                              selected: _selectedDistrict == d,
                              onTap: () => setState(
                                () => _selectedDistrict =
                                    _selectedDistrict == d ? 'ALL' : d,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1),

              // Directory Cards List
              Expanded(
                child: records.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.temple_hindu_outlined,
                                size: 48,
                                color: KurumbarDesignSystem.textSecondary,
                              ),
                              const SizedBox(height: 12),
                              Text(
                                isTa
                                    ? 'பொருந்தும் குலதெய்வப் பதிவுகள் இல்லை'
                                    : 'No matching Kuladeivam records',
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 15,
                                  color: KurumbarDesignSystem.primaryDark,
                                ),
                              ),
                              const SizedBox(height: 12),
                              ElevatedButton(
                                onPressed: _resetFilters,
                                child: Text(
                                  isTa ? 'அனைத்தையும் காண்க' : 'Show All',
                                ),
                              ),
                            ],
                          ),
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(14),
                        itemCount: records.length,
                        itemBuilder: (context, idx) {
                          final rec = records[idx];
                          return _buildDirectoryCard(rec, isTa);
                        },
                      ),
              ),
            ],
          ),

          // =================================================================
          // TAB 2: ALL 84 TRADITIONAL KURUMBAR KULAM TYPES
          // =================================================================
          Column(
            children: [
              Container(
                color: Colors.white,
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      controller: _kulam84SearchCtrl,
                      onChanged: (v) => setState(() => _kulam84Query = v),
                      decoration: InputDecoration(
                        hintText: isTa
                            ? '84 குலங்களில் தேடுக (எ.கா: அரச, ஆரிய, சங்கு)...'
                            : 'Search among 84 Kulams...',
                        hintStyle: const TextStyle(fontSize: 13),
                        prefixIcon: const Icon(
                          Icons.search,
                          color: KurumbarDesignSystem.primaryGreen,
                        ),
                        suffixIcon: _kulam84Query.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear, size: 18),
                                onPressed: () {
                                  _kulam84SearchCtrl.clear();
                                  setState(() => _kulam84Query = '');
                                },
                              )
                            : null,
                        filled: true,
                        fillColor: KurumbarDesignSystem.background,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                          borderSide: const BorderSide(
                            color: KurumbarDesignSystem.border,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      isTa
                          ? 'குலதெய்வப் பதிவு உள்ள குலத்தைத் தொட்டு அதன் கோவில் & ஊர் விவரங்களைப் பார்க்கலாம்.'
                          : 'Tap any Kulam with linked deity records to view its temples and villages.',
                      style: const TextStyle(
                        fontSize: 11.5,
                        color: KurumbarDesignSystem.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1),
              Expanded(
                child: ListView.builder(
                  padding: const EdgeInsets.all(14),
                  itemCount: kulams84.length,
                  itemBuilder: (context, idx) {
                    final item = kulams84[idx];
                    final matchCount = _countMatchesForKulam84(item);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Material(
                        color: Colors.white,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: BorderSide(
                            color: matchCount > 0
                                ? KurumbarDesignSystem.primaryGreen.withValues(
                                    alpha: 0.35,
                                  )
                                : KurumbarDesignSystem.border,
                          ),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: ListTile(
                          onTap: matchCount > 0
                              ? () => _jumpToDirectoryWithSearch(item.searchKey)
                              : null,
                          leading: Container(
                            width: 36,
                            height: 36,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: KurumbarDesignSystem.primaryDark,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              '${item.id}',
                              style: const TextStyle(
                                color: KurumbarDesignSystem.accentYellow,
                                fontWeight: FontWeight.w900,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          title: Text(
                            item.nameTa,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 14.5,
                              color: KurumbarDesignSystem.primaryDark,
                            ),
                          ),
                          subtitle: Text(
                            item.nameEn,
                            style: const TextStyle(
                              fontSize: 12,
                              color: KurumbarDesignSystem.textSecondary,
                            ),
                          ),
                          trailing: matchCount > 0
                              ? Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 5,
                                  ),
                                  decoration: BoxDecoration(
                                    color:
                                        KurumbarDesignSystem.primaryGreenLight,
                                    borderRadius: BorderRadius.circular(20),
                                  ),
                                  child: Text(
                                    isTa
                                        ? '$matchCount கோவில் →'
                                        : '$matchCount →',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      color: KurumbarDesignSystem.primaryGreen,
                                    ),
                                  ),
                                )
                              : null,
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _districtChip({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: selected
                ? KurumbarDesignSystem.primaryGreen
                : KurumbarDesignSystem.background,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: selected
                  ? KurumbarDesignSystem.primaryGreen
                  : KurumbarDesignSystem.border,
            ),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
              color: selected ? Colors.white : KurumbarDesignSystem.textPrimary,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildDirectoryCard(KulamDeityRecord rec, bool isTa) {
    return GestureDetector(
      onTap: () => _showRecordDetailSheet(rec, isTa),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: KurumbarDesignSystem.border),
          boxShadow: KurumbarDesignSystem.cardShadow,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header: SlNo + Kulam + District badge
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: KurumbarDesignSystem.primaryDark,
                    borderRadius: BorderRadius.circular(7),
                  ),
                  child: Text(
                    '#${rec.slNo}',
                    style: const TextStyle(
                      color: KurumbarDesignSystem.accentYellow,
                      fontSize: 11,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '${rec.kulamTa} குலம்',
                    style: const TextStyle(
                      fontSize: 14.5,
                      fontWeight: FontWeight.w900,
                      color: KurumbarDesignSystem.primaryDark,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: KurumbarDesignSystem.primaryGreenLight,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.location_on,
                        size: 12,
                        color: KurumbarDesignSystem.primaryGreen,
                      ),
                      const SizedBox(width: 3),
                      Text(
                        rec.districtTa,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: KurumbarDesignSystem.primaryDark,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),

            // Kuladeivam Deity Highlight Box
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: const Color(0xFFFFFBEB),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFFFDE68A)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isTa ? 'குலதெய்வம் சாமி பெயர்' : 'Kuladeivam Deity',
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      color: Color(0xFF92400E),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    rec.kuladeivamTa,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w900,
                      color: KurumbarDesignSystem.primaryDark,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),

            // Oor (Village) + District Row
            Row(
              children: [
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: KurumbarDesignSystem.cardBg,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: KurumbarDesignSystem.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isTa ? 'குலதெய்வ ஊர்' : 'Kuladeivam Oor',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: KurumbarDesignSystem.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          rec.oorTa,
                          style: const TextStyle(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                            color: KurumbarDesignSystem.textPrimary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: KurumbarDesignSystem.cardBg,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: KurumbarDesignSystem.border),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isTa ? 'மாவட்டம்' : 'District',
                          style: const TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: KurumbarDesignSystem.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${rec.districtTa} (${rec.districtEn})',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: KurumbarDesignSystem.textPrimary,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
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
}
