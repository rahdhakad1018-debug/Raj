import { useState } from 'react';
import { Check } from 'lucide-react';
import { MEMBERSHIP_PACKS } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import type { MembershipPack } from '../../types/sorea';

interface PricingPageProps {
  navigate: (path: string) => void;
}

const TABS: { id: MembershipPack['tab']; label: string }[] = [
  { id: 'TRIAL', label: 'Trial Passes' },
  { id: 'IN_STUDIO', label: 'In-Studio Packs' },
  { id: 'ONLINE', label: 'Online Packs' },
  { id: 'HYBRID', label: 'Hybrid All-Access' },
  { id: 'PERSONAL', label: 'Personal 1-on-1' },
];

export function PricingPage({ navigate }: PricingPageProps) {
  const [activeTab, setActiveTab] = useState<MembershipPack['tab']>('TRIAL');
  const [feedback, setFeedback] = useState<string | null>(null);
  const purchasePack = useSoreaStore((s) => s.purchasePack);
  const account = useSoreaStore((s) => s.account);

  const visiblePacks = MEMBERSHIP_PACKS.filter((p) => p.tab === activeTab && p.active);

  const handleActivate = async (packId: string) => {
    const res = await purchasePack(packId);
    setFeedback(res.message);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#221F1D] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-data text-xs text-[#E85D3F]">Razorpay UPI · Cards · Netbanking</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              Clear packs for Studio, Online, or Both.
            </h1>
            <p className="text-base text-[#221F1D]/75">
              Separate pack scopes keep your entitlements clean—switch between Mumbai sessions and home flows anytime with Hybrid All-Access.
            </p>
          </div>
          <div className="rounded-xl border border-[#221F1D]/12 bg-white px-5 py-3.5 text-xs space-y-1">
            <p className="font-data text-[#221F1D]/60">Current Member Balance</p>
            <p className="font-semibold text-[#221F1D]">
              {account.activePackName} · <span className="font-data text-[#3D6B52]">{account.remainingCredits} credits</span>
            </p>
          </div>
        </div>

        {/* 5 Pricing Tabs */}
        <div
          role="tablist"
          aria-label="Membership pack categories"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#221F1D] w-fit"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setFeedback(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#E85D3F] text-[#FAF6F0]'
                  : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-[#3D6B52]/35 bg-[#3D6B52]/10 p-4 flex flex-wrap items-center justify-between gap-4 text-sm text-[#221F1D]"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-4 py-2 rounded-lg bg-[#221F1D] text-[#FAF6F0] text-xs font-semibold cursor-pointer"
            >
              Book a Slot Now
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visiblePacks.map((pack) => (
            <article
              key={pack.id}
              className="rounded-2xl border border-[#221F1D]/12 bg-white p-8 flex flex-col justify-between gap-8"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 text-xs font-data text-[#221F1D]/60">
                  <span>{pack.highlight ?? 'Soréa Pack'}</span>
                  <span>Valid {pack.validityDays} days</span>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold text-[#221F1D]">{pack.name}</h2>
                  <span className="font-data text-3xl font-bold text-[#221F1D] whitespace-nowrap">
                    ₹{pack.priceInr.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="font-data text-xs text-[#3D6B52]">
                  {pack.totalCredits ? `${pack.totalCredits} session credit${pack.totalCredits > 1 ? 's' : ''}` : 'Unlimited 30-day access'} · Scope: {pack.accessScope.replace(/_/g, ' ')}
                </p>

                <ul className="space-y-2.5 pt-3 border-t border-[#221F1D]/10 text-sm text-[#221F1D]/80">
                  {pack.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#3D6B52] shrink-0 mt-0.5" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleActivate(pack.id)}
                className="w-full py-3 rounded-xl bg-[#221F1D] text-[#FAF6F0] text-sm font-semibold hover:bg-[#E85D3F] transition-colors cursor-pointer"
              >
                Activate with Razorpay UPI / Card
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
