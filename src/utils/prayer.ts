import { CalculationMethod, Coordinates, Madhab, Prayer, PrayerTimes } from 'adhan';
import { formatClock } from './date';

export interface CityPreset {
  id: string;
  name: string;
  province: string;
  lat: number;
  lng: number;
}

export const INDONESIA_CITIES: CityPreset[] = [
  { id: 'jakarta', name: 'Jakarta', province: 'DKI Jakarta', lat: -6.2088, lng: 106.8456 },
  { id: 'bandung', name: 'Bandung', province: 'Jawa Barat', lat: -6.9175, lng: 107.6191 },
  { id: 'bekasi', name: 'Bekasi', province: 'Jawa Barat', lat: -6.2383, lng: 106.9756 },
  { id: 'bogor', name: 'Bogor', province: 'Jawa Barat', lat: -6.5971, lng: 106.806 },
  { id: 'depok', name: 'Depok', province: 'Jawa Barat', lat: -6.4025, lng: 106.7942 },
  { id: 'tangerang', name: 'Tangerang', province: 'Banten', lat: -6.1783, lng: 106.6319 },
  { id: 'serang', name: 'Serang', province: 'Banten', lat: -6.1104, lng: 106.164 },
  { id: 'semarang', name: 'Semarang', province: 'Jawa Tengah', lat: -6.9667, lng: 110.4167 },
  { id: 'solo', name: 'Surakarta (Solo)', province: 'Jawa Tengah', lat: -7.5755, lng: 110.8243 },
  { id: 'yogyakarta', name: 'Yogyakarta', province: 'DI Yogyakarta', lat: -7.7956, lng: 110.3695 },
  { id: 'surabaya', name: 'Surabaya', province: 'Jawa Timur', lat: -7.2575, lng: 112.7521 },
  { id: 'malang', name: 'Malang', province: 'Jawa Timur', lat: -7.9666, lng: 112.6326 },
  { id: 'denpasar', name: 'Denpasar', province: 'Bali', lat: -8.6705, lng: 115.2126 },
  { id: 'mataram', name: 'Mataram', province: 'NTB', lat: -8.5833, lng: 116.1167 },
  { id: 'kupang', name: 'Kupang', province: 'NTT', lat: -10.1772, lng: 123.607 },
  { id: 'banda-aceh', name: 'Banda Aceh', province: 'Aceh', lat: 5.5483, lng: 95.3238 },
  { id: 'medan', name: 'Medan', province: 'Sumatera Utara', lat: 3.5952, lng: 98.6722 },
  { id: 'padang', name: 'Padang', province: 'Sumatera Barat', lat: -0.9471, lng: 100.4172 },
  { id: 'pekanbaru', name: 'Pekanbaru', province: 'Riau', lat: 0.5071, lng: 101.4478 },
  { id: 'batam', name: 'Batam', province: 'Kepulauan Riau', lat: 1.0456, lng: 104.0305 },
  { id: 'jambi', name: 'Jambi', province: 'Jambi', lat: -1.6101, lng: 103.6131 },
  { id: 'palembang', name: 'Palembang', province: 'Sumatera Selatan', lat: -2.9761, lng: 104.7754 },
  { id: 'bengkulu', name: 'Bengkulu', province: 'Bengkulu', lat: -3.7928, lng: 102.2608 },
  { id: 'bandar-lampung', name: 'Bandar Lampung', province: 'Lampung', lat: -5.4292, lng: 105.261 },
  { id: 'pontianak', name: 'Pontianak', province: 'Kalimantan Barat', lat: -0.0263, lng: 109.3425 },
  { id: 'banjarmasin', name: 'Banjarmasin', province: 'Kalimantan Selatan', lat: -3.3194, lng: 114.5908 },
  { id: 'palangkaraya', name: 'Palangka Raya', province: 'Kalimantan Tengah', lat: -2.2136, lng: 113.9108 },
  { id: 'balikpapan', name: 'Balikpapan', province: 'Kalimantan Timur', lat: -1.2379, lng: 116.8529 },
  { id: 'samarinda', name: 'Samarinda', province: 'Kalimantan Timur', lat: -0.5022, lng: 117.1536 },
  { id: 'makassar', name: 'Makassar', province: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327 },
  { id: 'manado', name: 'Manado', province: 'Sulawesi Utara', lat: 1.4748, lng: 124.8421 },
  { id: 'palu', name: 'Palu', province: 'Sulawesi Tengah', lat: -0.8917, lng: 119.8707 },
  { id: 'kendari', name: 'Kendari', province: 'Sulawesi Tenggara', lat: -3.9985, lng: 122.5129 },
  { id: 'ambon', name: 'Ambon', province: 'Maluku', lat: -3.6954, lng: 128.1814 },
  { id: 'jayapura', name: 'Jayapura', province: 'Papua', lat: -2.5916, lng: 140.669 }
];

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerSlot {
  id: PrayerId;
  label: string;
  time: Date;
  formatted: string;
  isNext: boolean;
}

export interface DailyPrayerSchedule {
  slots: PrayerSlot[];
  nextPrayer: {
    id: PrayerId;
    label: string;
    time: Date;
    formatted: string;
    countdownText: string;
    isTomorrow: boolean;
  };
  sunriseFormatted: string;
}

/**
 * Kemenag RI / MABIMS parameters: Fajr 20 deg, Isha 18 deg, Shafi'i Asr, +2m ihtiyat.
 */
function buildKemenagParams() {
  const params = CalculationMethod.Singapore();
  params.fajrAngle = 20;
  params.ishaAngle = 18;
  params.madhab = Madhab.Shafi;
  params.adjustments.fajr = 2;
  params.adjustments.dhuhr = 2;
  params.adjustments.asr = 2;
  params.adjustments.maghrib = 2;
  params.adjustments.isha = 2;
  return params;
}

function formatCountdown(diffMs: number): string {
  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours} jam ${mins} menit lagi`;
  if (hours > 0) return `${hours} jam lagi`;
  return `${mins} menit lagi`;
}

/**
 * Calculate 5 daily prayer times completely offline using adhan.
 */
export function calculateDailyPrayers(
  lat: number,
  lng: number,
  now: Date = new Date()
): DailyPrayerSchedule {
  const coordinates = new Coordinates(lat, lng);
  const params = buildKemenagParams();
  const todayTimes = new PrayerTimes(coordinates, now, params);

  const rawNext = todayTimes.nextPrayer(now);
  let nextId: PrayerId = 'fajr';
  let nextTime: Date;
  let isTomorrow = false;

  if (rawNext === Prayer.Fajr) {
    nextId = 'fajr';
    nextTime = todayTimes.fajr;
  } else if (rawNext === Prayer.Sunrise || rawNext === Prayer.Dhuhr) {
    nextId = 'dhuhr';
    nextTime = todayTimes.dhuhr;
  } else if (rawNext === Prayer.Asr) {
    nextId = 'asr';
    nextTime = todayTimes.asr;
  } else if (rawNext === Prayer.Maghrib) {
    nextId = 'maghrib';
    nextTime = todayTimes.maghrib;
  } else if (rawNext === Prayer.Isha) {
    nextId = 'isha';
    nextTime = todayTimes.isha;
  } else {
    // After Isha: next prayer is tomorrow's Fajr
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowTimes = new PrayerTimes(coordinates, tomorrow, params);
    nextId = 'fajr';
    nextTime = tomorrowTimes.fajr;
    isTomorrow = true;
  }

  const labelMap: Record<PrayerId, string> = {
    fajr: 'Subuh',
    dhuhr: 'Dzuhur',
    asr: 'Ashar',
    maghrib: 'Maghrib',
    isha: 'Isya'
  };

  const slots: PrayerSlot[] = [
    {
      id: 'fajr',
      label: 'Subuh',
      time: todayTimes.fajr,
      formatted: formatClock(todayTimes.fajr),
      isNext: !isTomorrow && nextId === 'fajr'
    },
    {
      id: 'dhuhr',
      label: 'Dzuhur',
      time: todayTimes.dhuhr,
      formatted: formatClock(todayTimes.dhuhr),
      isNext: !isTomorrow && nextId === 'dhuhr'
    },
    {
      id: 'asr',
      label: 'Ashar',
      time: todayTimes.asr,
      formatted: formatClock(todayTimes.asr),
      isNext: !isTomorrow && nextId === 'asr'
    },
    {
      id: 'maghrib',
      label: 'Maghrib',
      time: todayTimes.maghrib,
      formatted: formatClock(todayTimes.maghrib),
      isNext: !isTomorrow && nextId === 'maghrib'
    },
    {
      id: 'isha',
      label: 'Isya',
      time: todayTimes.isha,
      formatted: formatClock(todayTimes.isha),
      isNext: !isTomorrow && nextId === 'isha'
    }
  ];

  return {
    slots,
    nextPrayer: {
      id: nextId,
      label: labelMap[nextId],
      time: nextTime,
      formatted: formatClock(nextTime),
      countdownText: formatCountdown(nextTime.getTime() - now.getTime()),
      isTomorrow
    },
    sunriseFormatted: formatClock(todayTimes.sunrise)
  };
}
