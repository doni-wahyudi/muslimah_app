export interface DzikirItem {
  id: string;
  time: 'pagi' | 'petang' | 'keduanya';
  title: string;
  arabic: string;
  latin: string;
  translation: string;
  targetCount: number;
  source: string;
}

export interface DoaMuslimahItem {
  id: string;
  category: 'haid_sakit' | 'ketenangan' | 'rumah_dapur' | 'keluarga' | 'safar';
  categoryLabel: string;
  title: string;
  arabic: string;
  latin: string;
  translation: string;
  source: string;
}

export const DZIKIR_ITEMS: DzikirItem[] = [
  {
    id: 'dz-kursi',
    time: 'keduanya',
    title: 'Ayat Kursi',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    latin:
      'Allahu laa ilaaha illaa huwal hayyul qoyyuum, laa ta-khudzuhu sinatuw walaa naum...',
    translation:
      'Allah, tidak ada sesembahan yang berhak disembah selain Dia Yang Hidup kekal lagi terus menerus mengurus makhluk-Nya. Tidak mengantuk dan tidak tidur...',
    targetCount: 1,
    source: 'QS. Al-Baqarah: 255; HR. Al-Hakim'
  },
  {
    id: 'dz-ikhlas',
    time: 'keduanya',
    title: 'Surat Al-Ikhlas, Al-Falaq & An-Nas',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
    latin: 'Qul huwallahu ahad, Allahush shamad, lam yalid wa lam yuulad, wa lam yakul lahu kufuwan ahad.',
    translation:
      'Katakanlah: Dialah Allah Yang Maha Esa. Allah tempat bergantung segala sesuatu. Dia tidak beranak dan tidak diperanakkan, dan tidak ada sesuatu yang setara dengan Dia. (Lanjutkan dengan Al-Falaq dan An-Nas masing-masing 3 kali).',
    targetCount: 3,
    source: 'HR. Abu Dawud no. 5082, Tirmidzi no. 3575'
  },
  {
    id: 'dz-sayyid',
    time: 'keduanya',
    title: 'Sayyidul Istighfar',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    latin:
      "Allahumma anta rabbii laa ilaaha illaa anta, khalaqtanii wa anaa 'abduka, wa anaa 'alaa 'ahdika wa wa'dika mastatha'tu...",
    translation:
      'Ya Allah, Engkau adalah Rabbku, tidak ada sesembahan yang berhak disembah selain Engkau. Engkau menciptakanku dan aku adalah hamba-Mu. Aku berada di atas janji-Mu semampuku. Aku berlindung dari keburukan perbuatanku, mengakui nikmat-Mu dan dosaku, maka ampunilah aku.',
    targetCount: 1,
    source: 'HR. Bukhari no. 6306'
  },
  {
    id: 'dz-pagi-ilmu',
    time: 'pagi',
    title: 'Doa Ilmu, Rezeki Halal & Amal Diterima',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    latin: "Allahumma innii as-aluka 'ilman naafi'aa, wa rizqan thayyibaa, wa 'amalan mutaqabbalaa.",
    translation:
      'Ya Allah, sungguh aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik (halal), dan amal yang diterima.',
    targetCount: 1,
    source: 'HR. Ibnu Majah no. 925 (dibaca setelah Subuh)'
  },
  {
    id: 'dz-bismillah',
    time: 'keduanya',
    title: 'Perlindungan dari Segala Mudarat',
    arabic:
      'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    latin:
      "Bismillaahil ladzii laa yadhurru ma'asmihi syai-un fil ardhi wa laa fis samaa-i wa huwas samii'ul 'aliim.",
    translation:
      'Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun di bumi maupun di langit yang dapat membahayakan, dan Dia Maha Mendengar lagi Maha Mengetahui.',
    targetCount: 3,
    source: 'HR. Abu Dawud no. 5088, Tirmidzi no. 3388'
  },
  {
    id: 'dz-ridha',
    time: 'keduanya',
    title: 'Ridha kepada Allah, Islam & Nabi Muhammad',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    latin: 'Radhiitu billaahi rabbaa, wa bil islaami diinaa, wa bi Muhammadin shallallahu alaihi wa sallama nabiyyaa.',
    translation:
      'Aku ridha Allah sebagai Rabbku, Islam sebagai agamaku, dan Muhammad shallallahu alaihi wa sallam sebagai nabiku.',
    targetCount: 3,
    source: 'HR. Abu Dawud no. 5072, Ahmad 4/337'
  },
  {
    id: 'dz-petang-lindung',
    time: 'petang',
    title: 'Perlindungan di Waktu Petang',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    latin: "A'uudzu bi kalimaatillaahit taammaati min syarri maa khalaq.",
    translation:
      'Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari kejahatan makhluk yang Dia ciptakan.',
    targetCount: 3,
    source: 'HR. Muslim no. 2709 (dibaca waktu petang)'
  },
  {
    id: 'dz-tasbih',
    time: 'keduanya',
    title: 'Subhanallahi wa Bihamdih',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    latin: 'Subhaanallaahi wa bihamdih.',
    translation: 'Maha Suci Allah dan segala puji bagi-Nya.',
    targetCount: 33,
    source: 'HR. Muslim no. 2692 (dianjurkan hingga 100 kali)'
  }
];

export const DOA_MUSLIMAH_ITEMS: DoaMuslimahItem[] = [
  {
    id: 'doa-nyeri',
    category: 'haid_sakit',
    categoryLabel: 'Saat Nyeri Haid & Kurang Sehat',
    title: 'Doa Memegang Bagian Tubuh yang Nyeri',
    arabic: 'بِسْمِ اللَّهِ (٣×) أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ (٧×)',
    latin: "Bismillaah (3x). A'uudzu billaahi wa qudratihi min syarri maa ajidu wa uhaadzir (7x).",
    translation:
      'Dengan menyebut nama Allah (3x). Aku berlindung kepada Allah dan kekuasaan-Nya dari keburukan rasa sakit yang kurasakan dan yang kukhawatirkan (7x).',
    source: 'HR. Muslim no. 2202'
  },
  {
    id: 'doa-mudah',
    category: 'ketenangan',
    categoryLabel: 'Ketenangan Hati & Urusan',
    title: 'Doa Saat Merasa Berat dan Lelah',
    arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    latin: "Allahumma laa sahla illaa maa ja'altahu sahlaa, wa anta taj'alul hazna idzaa syi'ta sahlaa.",
    translation:
      'Ya Allah, tidak ada kemudahan kecuali yang Engkau buat mudah, dan Engkau menjadikan kesedihan atau kesulitan menjadi mudah apabila Engkau kehendaki.',
    source: 'HR. Ibnu Hibban no. 974'
  },
  {
    id: 'doa-gelisah',
    category: 'ketenangan',
    categoryLabel: 'Ketenangan Hati & Urusan',
    title: 'Doa Berlindung dari Gelisah, Sedih & Utang',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
    latin:
      "Allahumma innii a'uudzu bika minal hammi wal hazan, wal 'ajzi wal kasal, wal jubni wal bukhl, wa dhala'id daini wa ghalabatir rijaal.",
    translation:
      'Ya Allah, aku berlindung kepada-Mu dari rasa gelisah dan sedih, dari kelemahan dan kemalasan, dari sifat pengecut dan kikir, serta dari lilitan utang dan penindasan orang lain.',
    source: 'HR. Bukhari no. 6369'
  },
  {
    id: 'doa-rumah',
    category: 'rumah_dapur',
    categoryLabel: 'Rumah & Aktivitas Dapur',
    title: 'Doa Masuk Rumah (Keberkahan Keluarga)',
    arabic: 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا',
    latin: 'Bismillaahi walajnaa, wa bismillaahi kharajnaa, wa alallaahi rabbinaa tawakkalnaa.',
    translation:
      'Dengan nama Allah kami masuk, dengan nama Allah kami keluar, dan kepada Allah Rabb kami, kami bertawakal. (Lalu ucapkan salam kepada penghuni rumah).',
    source: 'HR. Abu Dawud no. 5096'
  },
  {
    id: 'doa-keluarga',
    category: 'keluarga',
    categoryLabel: 'Keluarga, Kehamilan & Anak',
    title: 'Doa Penyejuk Hati untuk Pasangan & Anak',
    arabic: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    latin: "Rabbanaa hab lanaa min azwaajinaa wa dzurriyyaatinaa qurrata a'yunin waj'alnaa lil muttaqiina imaamaa.",
    translation:
      'Ya Rabb kami, anugerahkanlah kepada kami pasangan dan keturunan kami sebagai penyejuk hati, dan jadikanlah kami pemimpin bagi orang-orang yang bertakwa.',
    source: 'QS. Al-Furqan: 74'
  },
  {
    id: 'doa-safar',
    category: 'safar',
    categoryLabel: 'Bepergian (Safar)',
    title: 'Doa Keluar Rumah & Perjalanan',
    arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    latin: 'Bismillaahi tawakkaltu alallaah, wa laa haula wa laa quwwata illaa billaah.',
    translation:
      'Dengan nama Allah, aku bertawakal kepada Allah; tidak ada daya dan upaya melainkan dengan pertolongan Allah.',
    source: 'HR. Abu Dawud no. 5095, Tirmidzi no. 3426'
  }
];

export const TASBIH_PHRASES = [
  { id: 'subhanallah', label: 'Subhanallah', arabic: 'سُبْحَانَ اللَّهِ' },
  { id: 'alhamdulillah', label: 'Alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ' },
  { id: 'allahuakbar', label: 'Allahu Akbar', arabic: 'اللَّهُ أَكْبَرُ' },
  { id: 'istighfar', label: 'Astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ' },
  { id: 'shalawat', label: 'Shalawat Nabi', arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ' }
];
