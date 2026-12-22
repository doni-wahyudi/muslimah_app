import {
  CalendarStar,
  UsersThree,
  Baby,
  Compass,
  CalendarBlank,
  Timer,
  ChartPieSlice,
  Receipt,
  Wallet,
  HandCoins,
  ChartBar,
  ForkKnife,
  ShoppingCart,
  Trophy,
  Heart,
  BookOpenText,
  Target,
  Notebook,
  HandsPraying,
  MoonStars,
  SunHorizon
} from '@phosphor-icons/react';
import {
  JournalQuillIcon,
  MizanScaleIcon,
  PantryJarIcon,
  QadhaMoonIcon,
  QuranRehalIcon,
  TasbihIcon,
  UsahaShopIcon
} from '@/components/icons/SafaIcons';
import type { ModuleIconKey, SubMenuIconKey } from './registry';

interface ModuleIconProps {
  iconKey: ModuleIconKey;
  size?: number;
  className?: string;
}

export function ModuleIcon({ iconKey, size = 20, className = '' }: ModuleIconProps) {
  switch (iconKey) {
    case 'rencana':
      return <TasbihIcon size={size} className={className} />;
    case 'ibadah':
      return <QuranRehalIcon size={size} className={className} />;
    case 'keuangan':
      return <MizanScaleIcon size={size} className={className} />;
    case 'dapur':
      return <PantryJarIcon size={size} className={className} />;
    case 'usaha':
      return <UsahaShopIcon size={size} className={className} />;
    case 'tantangan':
      return <QadhaMoonIcon size={size} className={className} />;
    case 'jurnal':
      return <JournalQuillIcon size={size} className={className} />;
    case 'kajian_eo':
      return <CalendarStar size={size} className={className} aria-hidden="true" />;
    case 'lingkar':
      return <UsersThree size={size} className={className} aria-hidden="true" />;
    case 'parenting':
      return <Baby size={size} className={className} aria-hidden="true" />;
    case 'umrah_haji':
      return <Compass size={size} className={className} aria-hidden="true" />;
  }
}

interface SubMenuIconProps {
  iconKey: SubMenuIconKey;
  size?: number;
  active?: boolean;
  className?: string;
}

export function SubMenuIcon({
  iconKey,
  size = 20,
  active = false,
  className = ''
}: SubMenuIconProps) {
  const weight = active ? 'duotone' : 'regular';
  switch (iconKey) {
    case 'rutinitas':
      return <TasbihIcon size={size} className={className} />;
    case 'mingguan':
      return <CalendarBlank size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'kalender':
      return <MoonStars size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'fokus':
      return <Timer size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'dzikir':
      return <SunHorizon size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'doa':
      return <HandsPraying size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'tasbih':
      return <TasbihIcon size={size} className={className} />;
    case 'khatam':
      return <QuranRehalIcon size={size} className={className} />;
    case 'ringkasan':
      return <ChartPieSlice size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'transaksi':
      return <Receipt size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'dompet':
      return <Wallet size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'utang':
      return <HandCoins size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'zakat':
      return <MizanScaleIcon size={size} className={className} />;
    case 'laporan':
      return <ChartBar size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'dapur_semua':
      return <PantryJarIcon size={size} className={className} />;
    case 'dapur_meal':
      return <ForkKnife size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'dapur_belanja':
      return <ShoppingCart size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'usaha_kas':
      return <UsahaShopIcon size={size} className={className} />;
    case 'usaha_arisan':
      return <UsersThree size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'tantangan':
      return <Trophy size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'qadha':
      return <QadhaMoonIcon size={size} className={className} />;
    case 'kesejahteraan':
      return <Heart size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'kajian':
      return <Notebook size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'bacaan':
      return <BookOpenText size={size} weight={weight} className={className} aria-hidden="true" />;
    case 'tahunan':
      return <Target size={size} weight={weight} className={className} aria-hidden="true" />;
  }
}
