import type { ModuleId } from '@/db/types';

export type ModuleCategory = 'inti' | 'ibadah' | 'keuangan' | 'rumah_tangga' | 'komunitas';
export type PricingModel = 'free_core' | 'one_time_unlock';
export type ModuleAvailability = 'ready' | 'coming_soon';
export type ModuleIconKey =
  | 'rencana'
  | 'keuangan'
  | 'dapur'
  | 'tantangan'
  | 'jurnal'
  | 'kajian_eo'
  | 'lingkar'
  | 'parenting'
  | 'umrah_haji';

export type SubMenuIconKey =
  | 'rutinitas'
  | 'mingguan'
  | 'fokus'
  | 'ringkasan'
  | 'transaksi'
  | 'dompet'
  | 'utang'
  | 'zakat'
  | 'laporan'
  | 'dapur_semua'
  | 'dapur_kulkas'
  | 'dapur_freezer'
  | 'dapur_lemari'
  | 'tantangan'
  | 'qadha'
  | 'kesejahteraan'
  | 'bacaan'
  | 'tahunan';

export interface ModuleSubMenuItem {
  id: string;
  label: string;
  shortLabel: string;
  route: string;
  iconKey: SubMenuIconKey;
  showInMobileBar?: boolean;
}

export interface SafaModuleDefinition {
  id: ModuleId;
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  category: ModuleCategory;
  route: string;
  iconKey: ModuleIconKey;
  tileTone: 'sage' | 'accent' | 'warm' | 'neutral';
  pricingModel: PricingModel;
  plannedPriceIdr: number | null;
  availability: ModuleAvailability;
  isCore: boolean;
  defaultPinned: boolean;
  illustrationPath: string | null;
  illustrationDims?: { width: number; height: number };
  subMenus: ModuleSubMenuItem[];
  highlights: string[];
}

export const MODULE_CATEGORY_LABELS: Record<ModuleCategory, string> = {
  inti: 'Inti Harian',
  ibadah: 'Ibadah & Ilmu',
  keuangan: 'Keuangan Syariah',
  rumah_tangga: 'Rumah Tangga & Diri',
  komunitas: 'Komunitas Muslimah'
};

export const SAFA_MODULES: SafaModuleDefinition[] = [
  {
    id: 'rencana',
    name: 'Rencana & Ibadah',
    shortLabel: 'Rencana',
    tagline: 'Rutinitas waktu sholat, Mode Haid, pekanan & fokus',
    description:
      'Susun rutinitas harian mengikuti 5 waktu sholat dengan jeda tenang saat Mode Haid, agenda pekanan, dan sesi Timer Fokus.',
    category: 'inti',
    route: '/rencana',
    iconKey: 'rencana',
    tileTone: 'sage',
    pricingModel: 'free_core',
    plannedPriceIdr: null,
    availability: 'ready',
    isCore: true,
    defaultPinned: true,
    illustrationPath: '/illustrations/rencana-ibadah.webp',
    illustrationDims: { width: 680, height: 454 },
    subMenus: [
      {
        id: 'rutinitas',
        label: 'Rutinitas Sholat',
        shortLabel: 'Rutinitas',
        route: '/rencana',
        iconKey: 'rutinitas',
        showInMobileBar: true
      },
      {
        id: 'mingguan',
        label: 'Pekan Ini',
        shortLabel: 'Pekan Ini',
        route: '/rencana?tab=mingguan',
        iconKey: 'mingguan',
        showInMobileBar: true
      },
      {
        id: 'fokus',
        label: 'Timer Fokus',
        shortLabel: 'Fokus',
        route: '/rencana?tab=fokus',
        iconKey: 'fokus',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Rutinitas dikelompokkan per blok waktu sholat (Subuh s.d. Isya)',
      'Mode Haid menjeda kewajiban tanpa memutus konsistensi harian',
      'Agenda pekanan dengan penanda prioritas dan Timer Fokus melingkar'
    ]
  },
  {
    id: 'keuangan',
    name: 'Keuangan Syariah',
    shortLabel: 'Keuangan',
    tagline: 'Dompet, anggaran gajian, utang Qardh, zakat & laporan',
    description:
      'Kelola keuangan pribadi dan rumah tangga dengan siklus tanggal gajian, buku utang-piutang Qardh, kalkulator Zakat Maal & Fitrah, serta laporan arus kas.',
    category: 'keuangan',
    route: '/keuangan',
    iconKey: 'keuangan',
    tileTone: 'accent',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 39000,
    availability: 'ready',
    isCore: false,
    defaultPinned: true,
    illustrationPath: '/illustrations/keuangan-amanah.webp',
    illustrationDims: { width: 680, height: 528 },
    subMenus: [
      {
        id: 'ringkasan',
        label: 'Ringkasan',
        shortLabel: 'Ringkasan',
        route: '/keuangan',
        iconKey: 'ringkasan',
        showInMobileBar: true
      },
      {
        id: 'transaksi',
        label: 'Transaksi',
        shortLabel: 'Transaksi',
        route: '/keuangan?tab=transaksi',
        iconKey: 'transaksi',
        showInMobileBar: true
      },
      {
        id: 'dompet',
        label: 'Dompet & Tagihan',
        shortLabel: 'Dompet',
        route: '/keuangan?tab=dompet',
        iconKey: 'dompet',
        showInMobileBar: true
      },
      {
        id: 'utang',
        label: 'Utang (Qardh)',
        shortLabel: 'Utang',
        route: '/keuangan?tab=utang',
        iconKey: 'utang',
        showInMobileBar: true
      },
      {
        id: 'zakat',
        label: 'Zakat & Sedekah',
        shortLabel: 'Zakat',
        route: '/keuangan?tab=zakat',
        iconKey: 'zakat',
        showInMobileBar: true
      },
      {
        id: 'laporan',
        label: 'Laporan & Ekspor',
        shortLabel: 'Laporan',
        route: '/keuangan?tab=laporan',
        iconKey: 'laporan',
        showInMobileBar: false
      }
    ],
    highlights: [
      'Multi-dompet (Tunai, Bank Syariah, E-Wallet) dan transfer antar-dompet',
      'Pos anggaran mengikuti tanggal gajian, transaksi split, dan pengingat tagihan',
      'Kalkulator Zakat Maal (nisab 85 gr emas) & Fitrah, plus ekspor CSV/JSON'
    ]
  },
  {
    id: 'dapur',
    name: 'Stok Dapur & Kulkas',
    shortLabel: 'Dapur',
    tagline: 'Pantau kesegaran bahan dan sambungkan ke belanja',
    description:
      'Catat bahan di kulkas, freezer, dan lemari dapur lengkap dengan peringatan hampir kedaluwarsa agar tidak mubazir dan terhubung ke pos Belanja Dapur.',
    category: 'rumah_tangga',
    route: '/dapur',
    iconKey: 'dapur',
    tileTone: 'sage',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 25000,
    availability: 'ready',
    isCore: false,
    defaultPinned: false,
    illustrationPath: '/illustrations/dapur-pantry.webp',
    illustrationDims: { width: 680, height: 507 },
    subMenus: [
      {
        id: 'semua',
        label: 'Semua Stok',
        shortLabel: 'Semua',
        route: '/dapur',
        iconKey: 'dapur_semua',
        showInMobileBar: true
      },
      {
        id: 'kulkas',
        label: 'Kulkas',
        shortLabel: 'Kulkas',
        route: '/dapur?loc=kulkas',
        iconKey: 'dapur_kulkas',
        showInMobileBar: true
      },
      {
        id: 'freezer',
        label: 'Freezer',
        shortLabel: 'Freezer',
        route: '/dapur?loc=freezer',
        iconKey: 'dapur_freezer',
        showInMobileBar: true
      },
      {
        id: 'lemari',
        label: 'Lemari & Meja',
        shortLabel: 'Lemari',
        route: '/dapur?loc=lemari',
        iconKey: 'dapur_lemari',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Pengelompokan lokasi simpan khas dapur rumah tangga Indonesia',
      'Peringatan otomatis di Beranda saat bahan tersisa 2 hari atau kurang',
      'Tombol Catat Belanja langsung membuka form transaksi Belanja Dapur'
    ]
  },
  {
    id: 'tantangan',
    name: 'Tantangan & Qadha',
    shortLabel: 'Tantangan',
    tagline: 'Tantangan 30 hari Ramadan/hemat & pelunas Qadha puasa',
    description:
      'Jalankan tantangan kebiasaan 14 sampai 30 hari bersama pencatat tanggungan dan pelunasan puasa ganti Ramadan yang terhubung ke Mode Haid.',
    category: 'ibadah',
    route: '/tantangan',
    iconKey: 'tantangan',
    tileTone: 'warm',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 25000,
    availability: 'ready',
    isCore: false,
    defaultPinned: false,
    illustrationPath: '/illustrations/rencana-ibadah.webp',
    illustrationDims: { width: 680, height: 454 },
    subMenus: [
      {
        id: 'tantangan',
        label: 'Tantangan Berjangka',
        shortLabel: 'Tantangan',
        route: '/tantangan',
        iconKey: 'tantangan',
        showInMobileBar: true
      },
      {
        id: 'qadha',
        label: 'Catatan Qadha Puasa',
        shortLabel: 'Qadha',
        route: '/tantangan?tab=qadha',
        iconKey: 'qadha',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Template siap pakai: Persiapan Ramadan, 21 Hari Hemat Dapur, dan Tahajud',
      'Tarik otomatis jumlah hari udzur Ramadan dari riwayat Mode Haid',
      'Catat progres pelunasan puasa ganti sepanjang tahun'
    ]
  },
  {
    id: 'jurnal',
    name: 'Kesejahteraan & Bacaan',
    shortLabel: 'Jurnal',
    tagline: 'Air minum, tidur, syukur harian, daftar kitab & target tahunan',
    description:
      'Ruang merawat kesehatan tubuh dan ketenangan hati: catatan minum air, jam tidur, suasana hati, rasa syukur, daftar bacaan, dan target tahunan.',
    category: 'rumah_tangga',
    route: '/jurnal',
    iconKey: 'jurnal',
    tileTone: 'accent',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 25000,
    availability: 'ready',
    isCore: false,
    defaultPinned: false,
    illustrationPath: '/illustrations/beranda-morning.webp',
    illustrationDims: { width: 599, height: 799 },
    subMenus: [
      {
        id: 'kesejahteraan',
        label: 'Kesejahteraan',
        shortLabel: 'Sehat',
        route: '/jurnal',
        iconKey: 'kesejahteraan',
        showInMobileBar: true
      },
      {
        id: 'bacaan',
        label: 'Daftar Bacaan',
        shortLabel: 'Bacaan',
        route: '/jurnal?tab=bacaan',
        iconKey: 'bacaan',
        showInMobileBar: true
      },
      {
        id: 'tahunan',
        label: 'Target Tahunan',
        shortLabel: 'Target',
        route: '/jurnal?tab=tahunan',
        iconKey: 'tahunan',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Pencatat gelas air, durasi tidur, suasana hati, dan satu hal yang disyukuri',
      'Pelacak progres halaman buku dan kitab yang sedang dibaca',
      'Peta target tahunan lintas bidang (Ibadah, Keluarga, Keuangan, Ilmu)'
    ]
  },
  {
    id: 'kajian_eo',
    name: 'Acara & Kajian',
    shortLabel: 'Kajian',
    tagline: 'Rundown majelis taklim, panitia, logistik & anggaran acara',
    description:
      'Alat bantu panitia pengajian, seminar Muslimah, bakti sosial, dan walimah untuk menyusun rundown, pembagian PIC, perlengkapan, dan vendor konsumsi.',
    category: 'komunitas',
    route: '/modul',
    iconKey: 'kajian_eo',
    tileTone: 'neutral',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 49000,
    availability: 'coming_soon',
    isCore: false,
    defaultPinned: false,
    illustrationPath: null,
    subMenus: [],
    highlights: [
      'Susunan rundown per menit dengan penanggung jawab tiap sesi',
      'Daftar panitia per divisi, logistik perlengkapan, dan vendor konsumsi',
      'Rencana anggaran khusus acara terpisah dari keuangan pribadi'
    ]
  },
  {
    id: 'lingkar',
    name: 'Lingkar Kebaikan',
    shortLabel: 'Lingkar',
    tagline: 'Grup kecil terundangan untuk saling menyemangati tilawah',
    description:
      'Ruang kebersamaan Muslimah berbasis kode undangan untuk berbagi capaian tilawah atau tantangan kebaikan tanpa pernah membuka data keuangan pribadi.',
    category: 'komunitas',
    route: '/modul',
    iconKey: 'lingkar',
    tileTone: 'neutral',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 29000,
    availability: 'coming_soon',
    isCore: false,
    defaultPinned: false,
    illustrationPath: null,
    subMenus: [],
    highlights: [
      'Grup tertutup 5 sampai 20 anggota dengan kode undangan pribadi',
      'Saling mengingatkan target tilawah dan khatam bersama',
      'Privasi keuangan dan siklus haid tetap 100% terpisah'
    ]
  },
  {
    id: 'parenting',
    name: 'Tumbuh Kembang Anak',
    shortLabel: 'Anak',
    tagline: 'Jadwal imunisasi, hafalan surat pendek & catatan sekolah',
    description:
      'Catat jadwal kesehatan anak, perkembangan hafalan juz amma, kegiatan belajar, dan kebutuhan perlengkapan sekolah dalam satu tempat.',
    category: 'rumah_tangga',
    route: '/modul',
    iconKey: 'parenting',
    tileTone: 'neutral',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 35000,
    availability: 'coming_soon',
    isCore: false,
    defaultPinned: false,
    illustrationPath: null,
    subMenus: [],
    highlights: [
      'Profil terpisah untuk setiap buah hati',
      'Pelacak hafalan surat pendek dan doa harian anak',
      'Pengingat jadwal posyandu, imunisasi, dan agenda sekolah'
    ]
  },
  {
    id: 'umrah_haji',
    name: 'Perencana Umrah & Haji',
    shortLabel: 'Umrah',
    tagline: 'Checklist perlengkapan, doa manasik & tabungan khusus',
    description:
      'Persiapkan perjalanan ibadah ke Tanah Suci mulai dari daftar barang bawaan, doa thawaf dan sa-i offline, hingga pantauan target tabungan.',
    category: 'ibadah',
    route: '/modul',
    iconKey: 'umrah_haji',
    tileTone: 'neutral',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 35000,
    availability: 'coming_soon',
    isCore: false,
    defaultPinned: false,
    illustrationPath: null,
    subMenus: [],
    highlights: [
      'Daftar perlengkapan khusus Muslimah sebelum keberangkatan',
      'Panduan ringkas urutan manasik dan doa yang bisa dibaca offline',
      'Terhubung ke pos target tabungan Umrah/Haji di modul Keuangan'
    ]
  }
];

export function getModuleById(id: ModuleId): SafaModuleDefinition {
  const found = SAFA_MODULES.find((m) => m.id === id);
  return found ?? SAFA_MODULES[0];
}

export function getModuleByPathname(pathname: string): SafaModuleDefinition | null {
  return (
    SAFA_MODULES.find(
      (m) => m.availability === 'ready' && pathname.startsWith(m.route)
    ) ?? null
  );
}

/**
 * Determine whether a module sub-menu route matches the current pathname + search.
 */
export function isSubMenuActive(
  subMenuRoute: string,
  pathname: string,
  search: string
): boolean {
  const [targetPath, targetQuery] = subMenuRoute.split('?');
  if (pathname !== targetPath) return false;
  const currentParams = new URLSearchParams(search);
  const currentTab = currentParams.get('tab');
  const currentLoc = currentParams.get('loc');

  if (!targetQuery) {
    return !currentTab && !currentLoc;
  }

  const targetParams = new URLSearchParams(targetQuery);
  for (const [key, val] of targetParams.entries()) {
    if (currentParams.get(key) !== val) return false;
  }
  return true;
}
