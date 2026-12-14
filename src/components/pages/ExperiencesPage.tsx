import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { STUDIO_MODES, YOGA_TRACKS } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import type { DeliveryMode, PillarId } from '../../types/sorea';

interface ExperiencesPageProps {
  navigate: (path: string) => void;
}

export function ExperiencesPage({ navigate }: ExperiencesPageProps) {
  const [pillarFilter, setPillarFilter] = useState<'ALL' | PillarId>('ALL');
  const [deliveryFilter, setDeliveryFilter] = useState<'ALL' | DeliveryMode>('ALL');
  const setActiveMode = useSoreaStore((s) => s.setActiveMode);
  const setBookingFilters = useSoreaStore((s) => s.setBookingFilters);

  const filteredTracks = YOGA_TRACKS.filter((t) => {
    if (pillarFilter !== 'ALL' && t.pillar !== pillarFilter) return false;
    if (deliveryFilter === 'ONLINE_LIVE' && !t.availableOnline) return false;
    if (deliveryFilter === 'OFFLINE_STUDIO' && !t.availableInStudio) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#1B1816]/90 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="space-y-3 max-w-3xl">
          <p className="font-data text-xs text-[#F4A236]">HEAL · BUILD · PLAY</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FAF6F0]">
            Seven goal-based movement tracks.
          </h1>
          <p className="text-base text-[#FAF6F0]/75 leading-relaxed">
            Every track adapts our lighting, playlist cadence, and coaching cues—available equally in our Bandra West loft and live online from home.
          </p>
        </div>

        {/* Interactive Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#FAF6F0]/12">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#25211E] border border-[#FAF6F0]/10">
            {(['ALL', 'HEAL', 'BUILD', 'PLAY'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPillarFilter(p);
                  if (p === 'HEAL') setActiveMode('CALM');
                  if (p === 'BUILD') setActiveMode('POWER');
                  if (p === 'PLAY') setActiveMode('PLAY');
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  pillarFilter === p
                    ? 'bg-[#E85D3F] text-[#FAF6F0]'
                    : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
                }`}
              >
                {p === 'ALL' ? 'All Pillars' : p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#25211E] border border-[#FAF6F0]/10">
            {([
              { id: 'ALL', label: 'Online + Studio' },
              { id: 'OFFLINE_STUDIO', label: 'In-Studio (Mumbai)' },
              { id: 'ONLINE_LIVE', label: 'Online Live' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDeliveryFilter(opt.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  deliveryFilter === opt.id
                    ? 'bg-[#3D6B52] text-[#FAF6F0]'
                    : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTracks.map((track) => {
            const mode = STUDIO_MODES[track.ambientMode];
            return (
              <article
                key={track.id}
                className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 font-data text-xs text-[#FAF6F0]/65">
                    <span className="text-[#F4A236] font-bold">{track.pillarNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mode.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>Intensity {track.intensityLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{track.durationMinutes} min</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#FAF6F0]">{track.name}</h2>
                  <p className="text-sm text-[#FAF6F0]/80 leading-relaxed">{track.summary}</p>
                  <p className="text-xs text-[#FAF6F0]/60">Soundtrack: {track.musicVibe}</p>

                  {track.isHealTrack && (
                    <div className="rounded-xl bg-[#3D6B52]/18 border border-[#3D6B52]/35 p-3.5 text-xs text-[#d6efe0] leading-relaxed">
                      <span className="font-semibold">Non-Medical Safety Rule: </span>
                      {track.safetyRule}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-[#FAF6F0]/10 flex flex-wrap items-center justify-between gap-4">
                  <span className="font-data text-xs text-[#8CC9A7]">
                    Available Online Live &amp; In-Studio Mumbai
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMode(track.ambientMode);
                      setBookingFilters({
                        delivery: deliveryFilter,
                        pillar: track.pillar,
                        format: 'ALL',
                        coach: 'ALL',
                      });
                      navigate('/book');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    View Live Slots
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
