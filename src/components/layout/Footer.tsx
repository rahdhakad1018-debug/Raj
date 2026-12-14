import { useSoreaStore } from '../../store/useSoreaStore';

interface FooterProps {
  navigate: (path: string) => void;
}

export function Footer({ navigate }: FooterProps) {
  const disable3D = useSoreaStore((s) => s.disable3D);
  const reducedMotion = useSoreaStore((s) => s.reducedMotion);
  const toggleDisable3D = useSoreaStore((s) => s.toggleDisable3D);
  const toggleReducedMotion = useSoreaStore((s) => s.toggleReducedMotion);

  const link = (label: string, path: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        navigate(path);
      }}
      className="text-sm text-[#FAF6F0]/70 hover:text-[#FAF6F0] transition-colors whitespace-nowrap"
    >
      {label}
    </a>
  );

  return (
    <footer className="bg-[#181513] border-t border-[#FAF6F0]/10 text-[#FAF6F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-3">
            <p className="font-display text-2xl font-extrabold tracking-tight">Soréa</p>
            <p className="text-sm text-[#FAF6F0]/70 leading-relaxed max-w-xs">
              Hybrid music-powered indoor yoga loft in Bandra West, Mumbai and live online classes across India.
            </p>
            <p className="font-data text-xs text-[#FAF6F0]/55">
              HEAL · BUILD · PLAY
            </p>
          </div>

          <div className="space-y-2.5 flex flex-col">
            <h2 className="font-display text-sm font-semibold text-[#FAF6F0]">Platform</h2>
            {link('Experiences & Tracks', '/experiences')}
            {link('Mumbai 3D Studio', '/studio')}
            {link('Soréa Online Live', '/online')}
            {link('All Formats & Services', '/services')}
            {link('Pricing & Packs', '/pricing')}
          </div>

          <div className="space-y-2.5 flex flex-col">
            <h2 className="font-display text-sm font-semibold text-[#FAF6F0]">Members & Team</h2>
            {link('Live Booking Calendar', '/book')}
            {link('Verified Coaches', '/coaches')}
            {link('Member Account Portal', '/account')}
            {link('FAQs & Safety Rules', '/faqs')}
            {link('Privacy (India DPDP) & Terms', '/legal')}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-sm font-semibold text-[#FAF6F0]">Accessibility & Ops</h2>
            <div className="space-y-2">
              <button
                type="button"
                onClick={toggleDisable3D}
                aria-pressed={disable3D}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#FAF6F0]/15 bg-[#221F1D] hover:border-[#FAF6F0]/35 text-xs font-medium text-[#FAF6F0] transition-colors cursor-pointer"
              >
                {disable3D ? 'Enable 3D Ambient Canvas' : 'Disable 3D Ambient Canvas'}
              </button>
              <button
                type="button"
                onClick={toggleReducedMotion}
                aria-pressed={reducedMotion}
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-[#FAF6F0]/15 bg-[#221F1D] hover:border-[#FAF6F0]/35 text-xs font-medium text-[#FAF6F0] transition-colors cursor-pointer"
              >
                {reducedMotion ? 'Motion Reduced (Restore Motion)' : 'Reduce Motion Mode'}
              </button>
            </div>
            <div className="pt-1">
              {link('Staff Operations (/host)', '/host')}
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-[#FAF6F0]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FAF6F0]/55">
          <p>
            © 2026 Soréa Movement Studio Pvt. Ltd. · Bandra West, Mumbai · India DPDP Compliant
          </p>
          <p>
            HEAL tracks provide general wellness & adapted movement only, never clinical diagnosis or cure.
          </p>
        </div>
      </div>
    </footer>
  );
}
