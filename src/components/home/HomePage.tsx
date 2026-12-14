import { useState, type FormEvent } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, ShieldCheck, Video, MapPin, MessageCircle } from 'lucide-react';
import {
  COACHES,
  FORMAT_MATRIX,
  MEDIA_ASSETS,
  STUDIO_MODE_LIST,
  STUDIO_MODES,
  TOP_FAQS,
  YOGA_TRACKS,
} from '../../data/soreaCatalog';
import { MUMBAI_NEIGHBOURHOODS } from '../../utils/bookingEngine';
import { useSoreaStore } from '../../store/useSoreaStore';
import { StudioPortal3D } from '../three/StudioPortal3D';
import { SmartImage } from '../common/SmartImage';
import type { MumbaiNeighbourhood, PillarId, StudioModeId } from '../../types/sorea';

interface HomePageProps {
  navigate: (path: string) => void;
}

const PILLAR_CARDS: {
  id: PillarId;
  number: string;
  mode: StudioModeId;
  headline: string;
  copy: string;
  accentHex: string;
  tracksCount: string;
}[] = [
  {
    id: 'HEAL',
    number: '01. HEAL',
    mode: 'CALM',
    headline: 'Restore mobility & quiet the nervous system.',
    copy: 'Amber light shafts, Trailing Sage bounce, and injury-aware adapted movement for deep recovery and everyday longevity.',
    accentHex: '#3D6B52',
    tracksCount: '3 Tracks · MODE 01 CALM',
  },
  {
    id: 'BUILD',
    number: '02. BUILD',
    mode: 'POWER',
    headline: 'Athletic strength, rhythm & conditioning.',
    copy: 'From balanced FLOW strength with light weights to high-output Solar Coral POWER and cardio HIIT vinyasa.',
    accentHex: '#E85D3F',
    tracksCount: '3 Tracks · MODE 02 FLOW & MODE 03 POWER',
  },
  {
    id: 'PLAY',
    number: '03. PLAY',
    mode: 'PLAY',
    headline: 'Social balance drills & joyful movement.',
    copy: 'Multi-tone warm washes, upbeat Mumbai sunset playlists, rhythm workouts, and playful group challenges.',
    accentHex: '#F4A236',
    tracksCount: '1 Track · MODE 04 PLAY',
  },
];

export function HomePage({ navigate }: HomePageProps) {
  const activeMode = useSoreaStore((s) => s.activeMode);
  const setActiveMode = useSoreaStore((s) => s.setActiveMode);
  const activeDeliveryHero = useSoreaStore((s) => s.activeDeliveryHero);
  const setActiveDeliveryHero = useSoreaStore((s) => s.setActiveDeliveryHero);
  const setBookingFilters = useSoreaStore((s) => s.setBookingFilters);
  const submitExpressWaitlist = useSoreaStore((s) => s.submitExpressWaitlist);

  const [expandedTrackId, setExpandedTrackId] = useState<string>(YOGA_TRACKS[0].id);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  // Mumbai 10-Minute Express Waitlist form state
  const [wlName, setWlName] = useState('');
  const [wlContact, setWlContact] = useState('');
  const [wlNeighbourhood, setWlNeighbourhood] = useState<MumbaiNeighbourhood>('Bandra');
  const [wlPinCode, setWlPinCode] = useState('');
  const [wlPreferredTime, setWlPreferredTime] = useState('07:00 – 09:00 AM');
  const [wlConsent, setWlConsent] = useState(false);
  const [wlStatus, setWlStatus] = useState<{ type: 'error' | 'success'; msg: string } | null>(null);

  const activeModeSpec = STUDIO_MODES[activeMode];

  const handleWaitlistSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setWlStatus(null);
    const res = await submitExpressWaitlist({
      name: wlName,
      contact: wlContact,
      neighbourhood: wlNeighbourhood,
      pinCode: wlPinCode,
      preferredTime: wlPreferredTime,
      dpdpConsent: wlConsent,
    });
    if (!res.ok) {
      setWlStatus({ type: 'error', msg: res.error ?? 'Could not submit waitlist entry.' });
      return;
    }
    setWlStatus({
      type: 'success',
      msg: `Spot logged for ${wlNeighbourhood} (${wlPinCode}). You will be first to know when Soréa Express launches in your pin code.`,
    });
    setWlName('');
    setWlContact('');
    setWlPinCode('');
    setWlConsent(false);
  };

  const openTrackSlots = (pillar: PillarId) => {
    setBookingFilters({
      delivery: activeDeliveryHero,
      pillar,
      format: 'ALL',
      coach: 'ALL',
    });
    navigate('/book');
  };

  const atmosphereImage =
    activeMode === 'CALM'
      ? MEDIA_ASSETS.studioCalm
      : activeMode === 'POWER'
        ? MEDIA_ASSETS.studioPower
        : activeMode === 'PLAY'
          ? MEDIA_ASSETS.playSession
          : MEDIA_ASSETS.onlineLive;

  return (
    <div className="relative">
      {/* SECTION 1: 3D AMBIENT HERO */}
      <section className="relative pt-12 pb-20 lg:pt-20 lg:pb-28 px-4 sm:px-6 lg:px-8">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#171412]/72 via-[#171412]/48 to-[#171412]/25 lg:bg-gradient-to-r lg:from-[#171412]/82 lg:via-[#171412]/45 lg:to-[#171412]/15 pointer-events-none"
        />
        <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-7">
            <div className="space-y-3">
              <p className="font-data text-xs tracking-wide text-[#F4A236]">
                Bandra West, Mumbai · Live Online Across India · {activeModeSpec.code}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.06] text-[#FAF6F0]">
                Move with energy. Feel the Soréa vibe.
              </h1>
              <p className="text-base sm:text-lg text-[#FAF6F0]/80 leading-relaxed max-w-xl">
                In our Mumbai studio or live online from home. One brand, four moods, zero boring workouts.
              </p>
            </div>

            {/* Hero Hybrid Delivery Switcher (Equal first-class In-Studio & Online Live) */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#FAF6F0]/65">Choose how you want to practice today</p>
              <div
                role="group"
                aria-label="Practice delivery mode"
                className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#1A1715]/92 border border-[#FAF6F0]/15 w-full sm:w-auto"
              >
                <button
                  type="button"
                  onClick={() => setActiveDeliveryHero('OFFLINE_STUDIO')}
                  className={`px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                    activeDeliveryHero === 'OFFLINE_STUDIO'
                      ? 'bg-[#E85D3F] text-[#FAF6F0]'
                      : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>In-Studio</span>
                  <span className="hidden sm:inline">(Mumbai)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDeliveryHero('ONLINE_LIVE')}
                  className={`px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 ${
                    activeDeliveryHero === 'ONLINE_LIVE'
                      ? 'bg-[#3D6B52] text-[#FAF6F0]'
                      : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
                  }`}
                >
                  <Video className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span>Online Live</span>
                  <span className="hidden sm:inline">(Browser)</span>
                </button>
              </div>
              <p className="text-xs text-[#FAF6F0]/65">
                {activeDeliveryHero === 'OFFLINE_STUDIO'
                  ? 'Small-batch 8–15 cork mat rooms with adaptive lighting & studio acoustics in Bandra West.'
                  : 'Embedded HD live classroom with Instructor-Only Camera privacy mode & synced hold timers.'}
              </p>
            </div>

            {/* Hero CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => {
                  setBookingFilters({ delivery: activeDeliveryHero, pillar: 'ALL', format: 'ALL', coach: 'ALL' });
                  navigate('/book');
                }}
                className="px-6 py-3.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                Book Your First Class
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/experiences')}
                className="px-6 py-3.5 rounded-xl border border-[#FAF6F0]/25 bg-[#1D1A18]/85 text-[#FAF6F0] text-sm font-semibold hover:border-[#FAF6F0]/50 transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore Experiences
              </button>
            </div>
          </div>

          {/* Right Column: Interactive 3D Studio & Online Live Portal Card */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <StudioPortal3D />
          </div>
        </div>
      </section>

      {/* SECTION 2: DISCOVER YOUR EXPERIENCE (3D REACTIVE HEAL · BUILD · PLAY) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 border-t border-[#FAF6F0]/10 bg-[#1B1816]/82">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="font-data text-xs text-[#F4A236]">Interactive 3D Lighting Switcher</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF6F0]">
                How do you want to feel today?
              </h2>
              <p className="text-sm sm:text-base text-[#FAF6F0]/75">
                Select a pillar below to morph Soréa’s live 3D architectural lighting, fog tone, and ambient rhythm in real time.
              </p>
            </div>
            <p className="font-data text-xs text-[#FAF6F0]/70">
              Active Stage · {activeModeSpec.code} · {activeModeSpec.bpmRange}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILLAR_CARDS.map((card) => {
              const isSelected =
                (card.id === 'HEAL' && activeMode === 'CALM') ||
                (card.id === 'BUILD' && (activeMode === 'FLOW' || activeMode === 'POWER')) ||
                (card.id === 'PLAY' && activeMode === 'PLAY');

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveMode(card.mode)}
                  aria-pressed={isSelected}
                  className={`text-left rounded-2xl p-7 border transition-all cursor-pointer flex flex-col justify-between gap-6 ${
                    isSelected
                      ? 'bg-[#26221F] border-[#FAF6F0]/45'
                      : 'bg-[#1F1C1A]/90 border-[#FAF6F0]/12 hover:border-[#FAF6F0]/30'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="font-display text-xl font-bold tracking-tight"
                        style={{ color: card.accentHex }}
                      >
                        {card.number}
                      </span>
                      <span className="font-data text-xs text-[#FAF6F0]/60">
                        {isSelected ? 'Active' : 'Preview 3D'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#FAF6F0]">
                      {card.headline}
                    </h3>
                    <p className="text-sm text-[#FAF6F0]/75 leading-relaxed">{card.copy}</p>
                  </div>
                  <div className="pt-4 border-t border-[#FAF6F0]/10 flex items-center justify-between text-xs text-[#FAF6F0]/65 font-data">
                    <span>{card.tracksCount}</span>
                    <span>Online &amp; Mumbai</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: SEVEN YOGA TRACKS (LIGHT LOFT SURFACE FOR EDITORIAL RHYTHM) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#FAF6F0] text-[#221F1D]">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="font-data text-xs text-[#3D6B52]">Seven Goal-Based Tracks</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#221F1D]">
                Find Your Flow.
              </h2>
              <p className="text-sm sm:text-base text-[#221F1D]/75">
                Every track runs both in our Bandra West loft and inside Soréa’s live online browser classroom.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/experiences')}
              className="text-sm font-semibold text-[#E85D3F] hover:text-[#c7492e] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Compare all 7 tracks
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-[#221F1D]/12 border-t border-b border-[#221F1D]/12">
            {YOGA_TRACKS.map((track) => {
              const isExpanded = expandedTrackId === track.id;
              const modeSpec = STUDIO_MODES[track.ambientMode];

              return (
                <div key={track.id} className="py-5">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => {
                      setExpandedTrackId(isExpanded ? '' : track.id);
                      setActiveMode(track.ambientMode);
                    }}
                    className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-data text-[#221F1D]/65">
                        <span className="font-bold text-[#221F1D]">{track.pillarNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{modeSpec.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>Intensity {track.intensityLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#3D6B52] font-semibold">Online &amp; In-Studio</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#221F1D]">
                        {track.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-data text-xs text-[#221F1D]/60">
                        {track.durationMinutes} min
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-[#221F1D]/60" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-[#221F1D]/60" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-[#221F1D]/8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-8 space-y-3">
                        <p className="text-sm sm:text-base text-[#221F1D]/80 leading-relaxed">
                          {track.summary}
                        </p>
                        <p className="text-xs text-[#221F1D]/65">
                          Music Vibe: {track.musicVibe}
                        </p>
                        {track.isHealTrack && (
                          <div className="rounded-xl bg-[#3D6B52]/10 border border-[#3D6B52]/25 p-3.5 text-xs text-[#221F1D]/85 leading-relaxed">
                            <span className="font-semibold text-[#3D6B52]">Wellness &amp; Safety Notice: </span>
                            {track.safetyRule}
                          </div>
                        )}
                      </div>
                      <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end justify-end">
                        <button
                          type="button"
                          onClick={() => openTrackSlots(track.pillar)}
                          className="px-5 py-2.5 rounded-lg bg-[#221F1D] text-[#FAF6F0] text-sm font-semibold hover:bg-[#383330] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          View Live Slots
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: STUDIO & ONLINE ATMOSPHERE (4-MODE PREVIEW + REAL PHOTOGRAPHY) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#221F1D]/92 border-t border-[#FAF6F0]/10">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="font-data text-xs text-[#F4A236]">Four Adaptive Studio Modes</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF6F0]">
                Not just yoga. It’s an atmosphere.
              </h2>
              <p className="text-sm sm:text-base text-[#FAF6F0]/75">
                Every lighting preset, curated playlist, and live classroom border syncs to the workout intensity—never flashing or strobing.
              </p>
            </div>

            {/* Interactive 4-Mode Switcher */}
            <div
              role="tablist"
              aria-label="Studio ambient lighting modes"
              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#191614] border border-[#FAF6F0]/12"
            >
              {STUDIO_MODE_LIST.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={activeMode === m.id}
                  onClick={() => setActiveMode(m.id)}
                  className={`px-3.5 py-2 rounded-lg font-data text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeMode === m.id
                      ? 'bg-[#E85D3F] text-[#FAF6F0]'
                      : 'text-[#FAF6F0]/70 hover:text-[#FAF6F0]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#FAF6F0]/12 bg-[#181513] min-h-[340px]">
              <SmartImage
                src={atmosphereImage}
                alt={`Soréa ${activeModeSpec.label} mode atmosphere`}
                className="w-full h-full object-cover min-h-[340px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#161413]/90 via-[#161413]/25 to-transparent flex flex-col justify-end p-6 sm:p-8">
                <p className="font-data text-xs text-[#F4A236]">
                  {activeModeSpec.code} · {activeModeSpec.bpmRange}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#FAF6F0] mt-1">
                  {activeModeSpec.tagline}
                </h3>
                <p className="text-sm text-[#FAF6F0]/80 mt-2 max-w-xl">
                  {activeModeSpec.description}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#1A1715] p-6 space-y-4">
                <p className="font-data text-xs text-[#3D6B52]">Embedded Online Classroom</p>
                <h3 className="font-display text-xl font-bold text-[#FAF6F0]">
                  Instructor-Only Camera Privacy
                </h3>
                <p className="text-sm text-[#FAF6F0]/75 leading-relaxed">
                  Join any online group session directly in your browser. Turn on Incognito Camera to stay visible only to your coach for alignment feedback—completely hidden from other students.
                </p>
                <div className="pt-2 flex flex-wrap gap-4 text-xs font-data text-[#FAF6F0]/65">
                  <span>One-Tap Join · 10m Before Start</span>
                  <span>·</span>
                  <span>Synced Mode Border</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/online')}
                  className="text-sm font-semibold text-[#F4A236] hover:text-[#ffc067] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Tour Soréa Online Live
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#1A1715] p-6 space-y-3">
                <p className="font-data text-xs text-[#F4A236]">Verified Coaches &amp; Accessibility</p>
                <p className="text-sm text-[#FAF6F0]/80 leading-relaxed">
                  {COACHES.length} certified Mumbai &amp; Online coaches (E-RYT 500, FRC Mobility, CPR/AED). Every studio room enforces a zero-strobe lighting policy and instant instructor brightness override.
                </p>
                <div className="flex flex-wrap gap-5 pt-1 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => navigate('/coaches')}
                    className="text-[#FAF6F0] underline underline-offset-4 hover:text-[#E85D3F] cursor-pointer"
                  >
                    Meet the Coaches
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/studio')}
                    className="text-[#FAF6F0] underline underline-offset-4 hover:text-[#E85D3F] cursor-pointer"
                  >
                    Studio Gear &amp; Guide
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: CHOOSE YOUR FORMAT (ASYMMETRIC BENTO) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#FAF6F0] text-[#221F1D]">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="font-data text-xs text-[#E85D3F]">Unified Hybrid Format Matrix</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                Your space. Your schedule. Your style.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="text-sm font-semibold text-[#221F1D] underline underline-offset-4 hover:text-[#E85D3F] cursor-pointer"
            >
              See full Online vs. In-Studio matrix
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
            {FORMAT_MATRIX.map((fmt, index) => (
              <div
                key={fmt.id}
                className={`rounded-2xl border border-[#221F1D]/12 bg-white p-7 flex flex-col justify-between gap-6 ${
                  index < 2 ? 'md:col-span-3' : 'md:col-span-2'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-data text-[#221F1D]/60">
                    <span>0{index + 1}. Format</span>
                    <span>From ₹{fmt.startingPriceInr.toLocaleString('en-IN')}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#221F1D]">{fmt.name}</h3>
                  <p className="text-sm text-[#221F1D]/75">{fmt.tagline}</p>
                  <div className="pt-2 space-y-2 text-xs text-[#221F1D]/75 border-t border-[#221F1D]/8">
                    <p>
                      <span className="font-semibold text-[#221F1D]">In-Studio Mumbai: </span>
                      {fmt.inStudioSummary}
                    </p>
                    <p>
                      <span className="font-semibold text-[#3D6B52]">Online Live: </span>
                      {fmt.onlineLiveSummary}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBookingFilters({
                      delivery: 'ALL',
                      pillar: 'ALL',
                      format: fmt.id === 'CORPORATE' ? 'ALL' : fmt.id,
                      coach: 'ALL',
                    });
                    navigate(fmt.id === 'CORPORATE' ? '/book?tab=enquiry' : '/book');
                  }}
                  className="text-sm font-semibold text-[#E85D3F] hover:text-[#c7492e] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {fmt.id === 'CORPORATE' ? 'Request Corporate Proposal' : `Browse ${fmt.name} Slots`}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6: FIRST-TIME EXPERIENCE (TRANSPARENT TRIAL PRICING + TOP 5 FAQS, NO FAKE TESTIMONIALS) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#1E1B19]/94 border-t border-[#FAF6F0]/10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="font-data text-xs text-[#F4A236]">Transparent Trial Passes</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF6F0]">
                Your First Soréa Session.
              </h2>
              <p className="text-sm sm:text-base text-[#FAF6F0]/75 leading-relaxed">
                Start with a single discounted session in any Studio Mode. No hidden fees, no auto-renewing traps.
              </p>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#FAF6F0]/15 bg-[#25211E] p-6 space-y-2">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-lg font-bold text-[#FAF6F0]">Online Live Trial</h3>
                  <span className="font-data text-2xl font-bold text-[#F4A236]">₹299</span>
                </div>
                <p className="text-sm text-[#FAF6F0]/75">
                  Any 1 live browser session · Instructor-Only Camera enabled · Join from anywhere.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E85D3F]/45 bg-[#25211E] p-6 space-y-2">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-lg font-bold text-[#FAF6F0]">Mumbai Studio Trial</h3>
                  <span className="font-data text-2xl font-bold text-[#E85D3F]">₹499</span>
                </div>
                <p className="text-sm text-[#FAF6F0]/75">
                  Any 1 Bandra West loft session · Natural cork mat, props &amp; chilled towel included.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="px-5 py-3 rounded-xl bg-[#FAF6F0] text-[#221F1D] text-sm font-semibold hover:bg-[#ebe4da] transition-colors cursor-pointer"
            >
              View All Packs &amp; Hybrid Plans
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-xl font-bold text-[#FAF6F0]">
              Top 5 Questions Before You Step on the Mat
            </h3>
            <div className="divide-y divide-[#FAF6F0]/12 border-t border-b border-[#FAF6F0]/12">
              {TOP_FAQS.map((item, idx) => {
                const open = openFaqIndex === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaqIndex(open ? -1 : idx)}
                      className="w-full text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-medium text-[#FAF6F0]">
                        {item.q}
                      </span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 text-[#F4A236] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#FAF6F0]/60 shrink-0" />
                      )}
                    </button>
                    {open && (
                      <p className="mt-3 text-sm text-[#FAF6F0]/75 leading-relaxed pr-6">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: FUTURE OF SORÉA + MUMBAI 10-MINUTE EXPRESS WAITLIST */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#FAF6F0] text-[#221F1D]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="font-data text-xs text-[#3D6B52]">Phase 3 Mobile &amp; Neighbourhood Rollout</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                More Than a Studio.
              </h2>
              <p className="text-sm sm:text-base text-[#221F1D]/75 leading-relaxed">
                Soréa is expanding from Bandra West into a city-wide hybrid movement network—backed by the Soréa Mobile App and Mumbai 10-Minute Express micro-lofts.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div className="pb-4 border-b border-[#221F1D]/10">
                <h3 className="font-display text-lg font-bold">01. Native Live Online Classes</h3>
                <p className="text-sm text-[#221F1D]/75 mt-1">
                  One-tap mobile classroom with low-latency coach audio ducking, synced workout timers, and Incognito Camera mode.
                </p>
              </div>
              <div className="pb-4 border-b border-[#221F1D]/10">
                <h3 className="font-display text-lg font-bold">02. On-Device AI Camera Pose Coach</h3>
                <p className="text-sm text-[#221F1D]/75 mt-1">
                  Privacy-first, non-diagnostic posture alignment cues processed locally on your device—zero cloud video recording.
                </p>
              </div>
              <div>
                <h3 className="font-display text-lg font-bold">03. Solar Turf GPS Territory Game</h3>
                <p className="text-sm text-[#221F1D]/75 mt-1">
                  Claim Mumbai neighbourhood streaks by pairing studio classes, online flows, and outdoor recovery walks.
                </p>
              </div>
            </div>
          </div>

          {/* Mumbai 10-Minute Express Pin-Code Waitlist Form */}
          <div className="lg:col-span-6 rounded-2xl bg-[#221F1D] text-[#FAF6F0] p-7 sm:p-8 space-y-5">
            <div className="space-y-1.5">
              <p className="font-data text-xs text-[#F4A236]">Mumbai 10-Minute Express Waitlist</p>
              <h3 className="font-display text-2xl font-bold">Vote for your neighbourhood loft</h3>
              <p className="text-sm text-[#FAF6F0]/75">
                We open our next micro-studio in the highest-density Mumbai pin code.
              </p>
            </div>

            <form onSubmit={handleWaitlistSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wl-name" className="block text-xs font-medium text-[#FAF6F0]/80 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="wl-name"
                    type="text"
                    required
                    value={wlName}
                    onChange={(e) => setWlName(e.target.value)}
                    placeholder="Anjali Sharma"
                    className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-[#FAF6F0]/40"
                  />
                </div>
                <div>
                  <label htmlFor="wl-contact" className="block text-xs font-medium text-[#FAF6F0]/80 mb-1.5">
                    WhatsApp / Email
                  </label>
                  <input
                    id="wl-contact"
                    type="text"
                    required
                    value={wlContact}
                    onChange={(e) => setWlContact(e.target.value)}
                    placeholder="+91 98201 00000"
                    className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3.5 py-2.5 text-sm text-[#FAF6F0] placeholder:text-[#FAF6F0]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="wl-neighbourhood" className="block text-xs font-medium text-[#FAF6F0]/80 mb-1.5">
                    Neighbourhood
                  </label>
                  <select
                    id="wl-neighbourhood"
                    value={wlNeighbourhood}
                    onChange={(e) => setWlNeighbourhood(e.target.value as MumbaiNeighbourhood)}
                    className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2.5 text-sm text-[#FAF6F0]"
                  >
                    {MUMBAI_NEIGHBOURHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="wl-pincode" className="block text-xs font-medium text-[#FAF6F0]/80 mb-1.5">
                    6-Digit Pin Code
                  </label>
                  <input
                    id="wl-pincode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={wlPinCode}
                    onChange={(e) => setWlPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="400050"
                    className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3.5 py-2.5 text-sm font-data text-[#FAF6F0] placeholder:text-[#FAF6F0]/40"
                  />
                </div>
                <div>
                  <label htmlFor="wl-time" className="block text-xs font-medium text-[#FAF6F0]/80 mb-1.5">
                    Preferred Time
                  </label>
                  <select
                    id="wl-time"
                    value={wlPreferredTime}
                    onChange={(e) => setWlPreferredTime(e.target.value)}
                    className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2.5 text-sm text-[#FAF6F0]"
                  >
                    <option value="06:30 – 08:30 AM">06:30 – 08:30 AM</option>
                    <option value="07:00 – 09:00 AM">07:00 – 09:00 AM</option>
                    <option value="12:30 – 02:00 PM">12:30 – 02:00 PM</option>
                    <option value="06:30 – 08:30 PM">06:30 – 08:30 PM</option>
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#FAF6F0]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wlConsent}
                  onChange={(e) => setWlConsent(e.target.checked)}
                  className="mt-0.5 rounded accent-[#E85D3F]"
                />
                <span>
                  I explicitly consent under the India DPDP Act to Soréa storing my neighbourhood and contact details solely for Mumbai Express launch notifications.
                </span>
              </label>

              {wlStatus && (
                <p
                  role="status"
                  className={`text-xs rounded-lg p-3 ${
                    wlStatus.type === 'success'
                      ? 'bg-[#3D6B52]/25 text-[#bce3cd] border border-[#3D6B52]/40'
                      : 'bg-[#E85D3F]/20 text-[#ffb4a4] border border-[#E85D3F]/40'
                  }`}
                >
                  {wlStatus.msg}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] transition-colors cursor-pointer"
              >
                Join Mumbai Express Waitlist
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* SECTION 8: FINAL CONVERSION */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[#181513]/95 border-t border-[#FAF6F0]/10">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <p className="font-data text-xs text-[#F4A236]">Mumbai Loft · Live Online Everywhere</p>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#FAF6F0]">
            Your Flow Starts Here.
          </h2>
          <p className="text-base text-[#FAF6F0]/75 max-w-2xl mx-auto">
            Book your first Mumbai studio mat or live online browser seat in under 45 seconds—with atomic seat locking and instant confirmation.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-7 py-3.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              Book Online or Studio Slot
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/book?tab=enquiry')}
              className="px-7 py-3.5 rounded-xl border border-[#3D6B52] bg-[#3D6B52]/20 text-[#FAF6F0] text-sm font-semibold hover:bg-[#3D6B52]/35 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp / Enquiry
            </button>
          </div>
          <div className="pt-4 flex items-center justify-center gap-2 text-xs text-[#FAF6F0]/55">
            <ShieldCheck className="w-4 h-4 text-[#3D6B52]" />
            <span>Free 6-hour credit return · Instructor-Only Camera privacy · India DPDP data controls</span>
          </div>
        </div>
      </section>
    </div>
  );
}
