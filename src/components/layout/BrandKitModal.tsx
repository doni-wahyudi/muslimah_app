import { ModalSheet } from '@/components/ui/ModalSheet';
import { useUiStore } from '@/stores/useUiStore';
import { assetUrl } from '@/utils/asset';

const SWATCHES = [
  { name: 'Kertas Pasir', hex: '#F7F3EC', meta: 'Kanvas utama' },
  { name: 'Tinta Espresso', hex: '#2A241E', meta: '15.09:1 (AA)' },
  { name: 'Terakota', hex: '#B04A2F', meta: '5.35:1 (Aksen)' },
  { name: 'Hijau Sage', hex: '#3F634F', meta: '6.65:1 (Ibadah)' }
];

export function BrandKitModal() {
  const open = useUiStore((s) => s.brandKitOpen);
  const close = useUiStore((s) => s.closeBrandKit);

  return (
    <ModalSheet
      open={open}
      onClose={close}
      title="Kit Merek & Identitas Visual Safa"
      maxWidthClass="max-w-[620px]"
    >
      <p className="mt-0 text-sm text-[var(--ink-muted)]">
        <strong>Safa</strong> bermakna jernih, tenang, dan lapang. Logo memadukan lengkung mihrab, halaman jurnal terbuka, bulan sabit, dan dua daun zaitun sage.
      </p>

      <div className="my-4 grid gap-2.5">
        <div className="flex items-center justify-between gap-3 rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[#F7F3EC] p-4 text-[#2A241E]">
          <img
            src={assetUrl('safa-logo.svg')}
            alt="Logo penuh Safa pada latar Kertas Hangat"
            width={210}
            height={56}
          />
          <img
            src={assetUrl('icons/safa-icon.svg')}
            alt="Ikon PWA Safa"
            width={48}
            height={48}
          />
        </div>
        <div className="flex items-center gap-3 rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[#181512] p-4 text-[#F2ECE3]">
          <img
            src={assetUrl('icons/safa-icon.svg')}
            alt="Ikon Safa pada latar Malam Teduh"
            width={44}
            height={44}
          />
          <div>
            <span className="font-display block text-2xl font-semibold leading-none">Safa</span>
            <span className="text-xs text-[#B8ADA0]">Varian Malam Teduh (Mode Gelap)</span>
          </div>
        </div>
      </div>

      <h3 className="mb-2 mt-4 text-sm font-bold">Palet Warna Terverifikasi WCAG AA</h3>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {SWATCHES.map((s) => (
          <div
            key={s.hex}
            className="overflow-hidden rounded-[var(--r-input)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
          >
            <div className="h-11" style={{ backgroundColor: s.hex }} />
            <div className="p-2 text-xs">
              <strong className="block">{s.name}</strong>
              <span className="text-[var(--ink-muted)]">
                {s.hex} &middot; {s.meta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <h3 className="mb-2 mt-4 text-sm font-bold">Tipografi</h3>
      <div className="rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
        <p className="font-display mb-1 mt-0 text-lg font-semibold">
          Fraunces Serif: Salam hangat setiap pagi
        </p>
        <p className="tabular m-0 text-sm text-[var(--ink-muted)]">
          Plus Jakarta Sans: Catatan harian, rutinitas, dan angka tabular Rp 14.850.000.
        </p>
      </div>
    </ModalSheet>
  );
}
