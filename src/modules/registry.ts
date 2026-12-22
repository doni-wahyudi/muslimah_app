import type { ModuleId } from '@/db/types';

export type ModuleCategory = 'inti' | 'ibadah' | 'keuangan' | 'rumah_tangga' | 'komunitas';
export type PricingModel = 'free_core' | 'one_time_unlock';
export type ModuleAvailability = 'ready' | 'coming_soon';
export type ModuleIconKey =
  | 'rencana'
  | 'ibadah'
  | 'keuangan'
  | 'dapur'
  | 'usaha'
  | 'tantangan'
  | 'jurnal'
  | 'kajian_eo'
  | 'lingkar'
  | 'parenting'
  | 'umrah_haji';

export type SubMenuIconKey =
  | 'rutinitas'
  | 'mingguan'
  | 'kalender'
  | 'fokus'
  | 'dzikir'
  | 'doa'
  | 'tasbih'
  | 'khatam'
  | 'ringkasan'
  | 'transaksi'
  | 'dompet'
  | 'utang'
  | 'zakat'
  | 'laporan'
  | 'dapur_semua'
  | 'dapur_meal'
  | 'dapur_belanja'
  | 'usaha_kas'
  | 'usaha_arisan'
  | 'tantangan'
  | 'qadha'
  | 'kesejahteraan'
  | 'kajian'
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
  keuangan: 'Keuangan & Usaha',
  rumah_tangga: 'Rumah Tangga & Diri',
  komunitas: 'Komunitas Muslimah'
};

export const SAFA_MODULES: SafaModuleDefinition[] = [
  {
    id: 'rencana',
    name: 'Rencana & Ibadah',
    shortLabel: 'Rencana',
    tagline: 'Rutinitas waktu sholat, kalender hijriah, pekanan & fokus',
    description:
      'Susun rutinitas harian mengikuti 5 waktu sholat dengan pendamping fiqih Mode Haid, kalender Hijriah puasa sunnah & Ramadan, mode Hari Berat, agenda pekanan, dan sesi Timer Fokus.',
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
        id: 'kalender',
        label: 'Kalender Hijriah',
        shortLabel: 'Kalender',
        route: '/rencana?tab=kalender',
        iconKey: 'kalender',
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
      'Rutinitas per blok waktu sholat dan pengingat puasa sunnah peka Mode Haid',
      'Kalender Hijriah dengan penanda puasa sunnah, Ramadan, dan hitung mundur Ramadan',
      'Pendamping fiqih batas haid 15 hari, panduan mandi wajib, dan Mode Hari Berat'
    ]
  },
  {
    id: 'ibadah',
    name: "Dzikir & Qur'an",
    shortLabel: 'Dzikir',
    tagline: 'Dzikir pagi/petang, doa Muslimah, tasbih ketuk & khatam',
    description:
      "Baca dzikir pagi-petang dan doa khusus Muslimah lengkap dengan teks Arab, arti, rujukan hadis, tasbih ketuk, kalkulator khatam Al-Qur'an, dan muraja'ah hafalan.",
    category: 'ibadah',
    route: '/ibadah',
    iconKey: 'ibadah',
    tileTone: 'sage',
    pricingModel: 'free_core',
    plannedPriceIdr: null,
    availability: 'ready',
    isCore: true,
    defaultPinned: false,
    illustrationPath: '/illustrations/kajian-quran.webp',
    illustrationDims: { width: 630, height: 530 },
    subMenus: [
      {
        id: 'dzikir',
        label: 'Dzikir Pagi & Petang',
        shortLabel: 'Dzikir',
        route: '/ibadah',
        iconKey: 'dzikir',
        showInMobileBar: true
      },
      {
        id: 'doa',
        label: 'Doa Muslimah',
        shortLabel: 'Doa',
        route: '/ibadah?tab=doa',
        iconKey: 'doa',
        showInMobileBar: true
      },
      {
        id: 'tasbih',
        label: 'Tasbih Ketuk',
        shortLabel: 'Tasbih',
        route: '/ibadah?tab=tasbih',
        iconKey: 'tasbih',
        showInMobileBar: true
      },
      {
        id: 'khatam',
        label: 'Khatam & Hafalan',
        shortLabel: 'Khatam',
        route: '/ibadah?tab=khatam',
        iconKey: 'khatam',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Dzikir pagi & petang dengan teks Arab jelas, latin opsional, arti, dan rujukan',
      'Koleksi doa harian Muslimah (saat nyeri haid, hamil, dapur, safar, ketenangan)',
      "Tasbih ketuk offline, kalkulator target khatam 604 halaman, dan pelacak muraja'ah"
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
    name: 'Dapur & Menu',
    shortLabel: 'Dapur',
    tagline: 'Stok kulkas, menu masakan sepekan & daftar belanja otomatis',
    description:
      'Pantau kesegaran bahan kulkas, susun rencana menu masakan 7 hari, dan hasilkan daftar belanja otomatis yang terhubung langsung ke pos Belanja Dapur.',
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
        id: 'stok',
        label: 'Stok Kulkas',
        shortLabel: 'Stok',
        route: '/dapur',
        iconKey: 'dapur_semua',
        showInMobileBar: true
      },
      {
        id: 'menu',
        label: 'Menu Sepekan',
        shortLabel: 'Menu',
        route: '/dapur?tab=menu',
        iconKey: 'dapur_meal',
        showInMobileBar: true
      },
      {
        id: 'belanja',
        label: 'Daftar Belanja',
        shortLabel: 'Belanja',
        route: '/dapur?tab=belanja',
        iconKey: 'dapur_belanja',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Pantau kesegaran bahan kulkas, freezer, dan lemari dapur agar anti-mubazir',
      'Perencana menu Pagi/Siang/Malam/Bekal yang menyorot bahan hampir kedaluwarsa',
      'Tarik bahan otomatis ke Daftar Belanja dan catat totalnya ke Keuangan'
    ]
  },
  {
    id: 'usaha',
    name: 'Usaha & Arisan',
    shortLabel: 'Usaha',
    tagline: 'Kas usaha rumahan, pesanan pelanggan & buku arisan/patungan',
    description:
      'Pisahkan pembukuan jualan rumahan (modal, penjualan, status pesanan DP/Lunas, zakat perdagangan) sekaligus kelola setoran arisan dan patungan keluarga.',
    category: 'keuangan',
    route: '/usaha',
    iconKey: 'usaha',
    tileTone: 'warm',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 35000,
    availability: 'ready',
    isCore: false,
    defaultPinned: false,
    illustrationPath: '/illustrations/usaha-rumahan.webp',
    illustrationDims: { width: 635, height: 546 },
    subMenus: [
      {
        id: 'kas',
        label: 'Kas Usaha Rumahan',
        shortLabel: 'Kas Usaha',
        route: '/usaha',
        iconKey: 'usaha_kas',
        showInMobileBar: true
      },
      {
        id: 'arisan',
        label: 'Arisan & Patungan',
        shortLabel: 'Arisan',
        route: '/usaha?tab=arisan',
        iconKey: 'usaha_arisan',
        showInMobileBar: true
      }
    ],
    highlights: [
      'Kas usaha terpisah dari uang belanja rumah tangga, lengkap dengan laba bersih',
      'Daftar pesanan pelanggan (Belum Bayar / DP / Lunas) dan estimasi zakat niaga',
      'Buku Arisan & Patungan: ceklis setoran anggota, total kas, dan catatan giliran'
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
    name: 'Jurnal & Kajian',
    shortLabel: 'Jurnal',
    tagline: 'Muhasabah malam, catatan kajian, daftar bacaan & target tahunan',
    description:
      'Catat materi kajian yang poin aksinya bisa langsung dikirim ke Rencana, ditambah muhasabah malam, kesehatan harian, daftar kitab, dan target tahunan.',
    category: 'rumah_tangga',
    route: '/jurnal',
    iconKey: 'jurnal',
    tileTone: 'accent',
    pricingModel: 'one_time_unlock',
    plannedPriceIdr: 25000,
    availability: 'ready',
    isCore: false,
    defaultPinned: false,
    illustrationPath: '/illustrations/kajian-quran.webp',
    illustrationDims: { width: 630, height: 530 },
    subMenus: [
      {
        id: 'kesejahteraan',
        label: 'Muhasabah & Sehat',
        shortLabel: 'Muhasabah',
        route: '/jurnal',
        iconKey: 'kesejahteraan',
        showInMobileBar: true
      },
      {
        id: 'kajian',
        label: 'Catatan Kajian',
        shortLabel: 'Kajian',
        route: '/jurnal?tab=kajian',
        iconKey: 'kajian',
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
      'Catatan kajian per tema & pemateri dengan tombol 1-ketuk Jadikan Tugas/Rutinitas',
      'Muhasabah malam 3 menit (syukur, yang melelahkan, doa esok) + air & tidur',
      'Pelacak progres bacaan buku/kitab dan target tahunan lintas bidang'
    ]
  },
  {
    id: 'kajian_eo',
    name: 'Acara & Kajian',
    shortLabel: 'Acara',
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

  if (!targetQuery) {
    return !currentTab;
  }

  const targetParams = new URLSearchParams(targetQuery);
  for (const [key, val] of targetParams.entries()) {
    if (currentParams.get(key) !== val) return false;
  }
  return true;
}
