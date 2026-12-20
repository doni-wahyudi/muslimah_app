export type TimeOfDayPeriod = 'pagi' | 'siang' | 'senja' | 'malam';

export interface TimeOfDayMood {
  period: TimeOfDayPeriod;
  greetingLabel: string;
  washClass: string;
}

/**
 * Computes a gentle time-of-day ambient wash class for the Beranda Mihrab card.
 */
export function getTimeOfDayMood(date: Date = new Date()): TimeOfDayMood {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) {
    return {
      period: 'pagi',
      greetingLabel: 'Pagi yang tenang',
      washClass: 'safa-tod-pagi'
    };
  }
  if (hour >= 11 && hour < 15) {
    return {
      period: 'siang',
      greetingLabel: 'Siang penuh berkah',
      washClass: 'safa-tod-siang'
    };
  }
  if (hour >= 15 && hour < 19) {
    return {
      period: 'senja',
      greetingLabel: 'Petang yang teduh',
      washClass: 'safa-tod-senja'
    };
  }
  return {
    period: 'malam',
    greetingLabel: 'Malam penuh syukur',
    washClass: 'safa-tod-malam'
  };
}
