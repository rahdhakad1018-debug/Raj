import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface TopNavProps {
  currentPath: string;
  navigate: (path: string) => void;
}

const NAV_ITEMS = [
  { label: 'Experiences', path: '/experiences' },
  { label: 'Studio', path: '/studio' },
  { label: 'Online', path: '/online' },
  { label: 'Pricing', path: '/pricing' },
  { label: 'Account', path: '/account' },
];

export function TopNav({ currentPath, navigate }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#1B1816]/95 border-b border-[#FAF6F0]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav('/');
          }}
          className="font-display text-2xl font-extrabold tracking-tight text-[#FAF6F0] whitespace-nowrap shrink-0"
        >
          Soréa
        </a>

        {/* Zone 2: 5 clean single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active =
              currentPath === item.path ||
              (item.path !== '/' && currentPath.startsWith(item.path));
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.path);
                }}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  active
                    ? 'text-[#FAF6F0] border-[#E85D3F]'
                    : 'text-[#FAF6F0]/75 border-transparent hover:text-[#FAF6F0] hover:border-[#FAF6F0]/35'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('/book')}
            className="px-4 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book a Class
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#FAF6F0] hover:bg-[#FAF6F0]/10 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#FAF6F0]/10 bg-[#1A1715] px-4 py-4 space-y-1"
        >
          {[
            ...NAV_ITEMS,
            { label: 'Services', path: '/services' },
            { label: 'Coaches', path: '/coaches' },
            { label: 'FAQs & Legal', path: '/faqs' },
            { label: 'Host Ops', path: '/host' },
          ].map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                handleNav(item.path);
              }}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPath === item.path
                  ? 'bg-[#2B2522] text-[#FAF6F0]'
                  : 'text-[#FAF6F0]/80 hover:bg-[#2B2522]/60'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
