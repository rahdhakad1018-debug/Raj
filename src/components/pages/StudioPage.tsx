import { STUDIO_MODE_LIST, STUDIO_MODES, MEDIA_ASSETS } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import { StudioPortal3D } from '../three/StudioPortal3D';
import { SmartImage } from '../common/SmartImage';

interface StudioPageProps {
  navigate: (path: string) => void;
}

export function StudioPage({ navigate }: StudioPageProps) {
  const activeMode = useSoreaStore((s) => s.activeMode);
  const setActiveMode = useSoreaStore((s) => s.setActiveMode);
  const disable3D = useSoreaStore((s) => s.disable3D);
  const reducedMotion = useSoreaStore((s) => s.reducedMotion);
  const toggleDisable3D = useSoreaStore((s) => s.toggleDisable3D);
  const toggleReducedMotion = useSoreaStore((s) => s.toggleReducedMotion);

  const spec = STUDIO_MODES[activeMode];

  return (
    <div className="min-h-screen bg-[#1B1816]/86 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-14">
        {/* Header + Mode Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="font-data text-xs text-[#F4A236]">Bandra West, Mumbai · 3D Ambient Loft</p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FAF6F0]">
                Four moods. One architectural space.
              </h1>
              <p className="text-base text-[#FAF6F0]/75 leading-relaxed">
                Preview our indoor lighting zones and 12-mat acoustic grid in real time. Tap any Studio Mode below to shift the lighting rig and ambient stage.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {STUDIO_MODE_LIST.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMode(m.id)}
                  aria-pressed={activeMode === m.id}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    activeMode === m.id
                      ? 'bg-[#2A2522] border-[#FAF6F0]/50'
                      : 'bg-[#1F1C1A] border-[#FAF6F0]/12 hover:border-[#FAF6F0]/30'
                  }`}
                >
                  <p className="font-data text-xs" style={{ color: m.primaryHex }}>
                    {m.code}
                  </p>
                  <p className="font-display text-base font-bold text-[#FAF6F0] mt-1">{m.label}</p>
                  <p className="font-data text-xs text-[#FAF6F0]/60 mt-1">{m.bpmRange}</p>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5 space-y-2 text-xs text-[#FAF6F0]/80">
              <p className="font-data text-[#F4A236]">Active Rig Specification</p>
              <p>{spec.lightingRigNote}</p>
              <p>Curated Playlist: {spec.playlistName}</p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-6 py-3 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] transition-colors cursor-pointer"
            >
              Book a Bandra West Mat
            </button>
          </div>

          <div className="lg:col-span-7">
            <StudioPortal3D />
          </div>
        </div>

        {/* Mumbai Studio Gallery */}
        <section className="space-y-6">
          <div className="space-y-1">
            <p className="font-data text-xs text-[#F4A236]">Bandra West Loft Photography</p>
            <h2 className="font-display text-3xl font-bold text-[#FAF6F0]">Inside Soréa Mumbai</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <figure className="rounded-2xl overflow-hidden border border-[#FAF6F0]/12 bg-[#221F1D]">
              <SmartImage
                src={MEDIA_ASSETS.studioCalm}
                alt="Soréa Bandra West loft in CALM amber lighting mode"
                className="w-full h-56 object-cover"
              />
              <figcaption className="p-5 space-y-1">
                <p className="font-data text-xs text-[#F4A236]">MODE 01 — CALM</p>
                <p className="text-sm font-semibold text-[#FAF6F0]">Warm Amber Shafts &amp; Cork Floor</p>
              </figcaption>
            </figure>

            <figure className="rounded-2xl overflow-hidden border border-[#FAF6F0]/12 bg-[#221F1D]">
              <SmartImage
                src={MEDIA_ASSETS.studioPower}
                alt="Soréa loft in POWER mode with Solar Coral directional beams"
                className="w-full h-56 object-cover"
              />
              <figcaption className="p-5 space-y-1">
                <p className="font-data text-xs text-[#E85D3F]">MODE 03 — POWER</p>
                <p className="text-sm font-semibold text-[#FAF6F0]">Solar Coral Beams &amp; Acoustic Timber</p>
              </figcaption>
            </figure>

            <figure className="rounded-2xl overflow-hidden border border-[#FAF6F0]/12 bg-[#221F1D]">
              <SmartImage
                src={MEDIA_ASSETS.playSession}
                alt="Small group Fun Yoga for Fitness in PLAY lighting mode"
                className="w-full h-56 object-cover"
              />
              <figcaption className="p-5 space-y-1">
                <p className="font-data text-xs text-[#8CC9A7]">MODE 04 — PLAY</p>
                <p className="text-sm font-semibold text-[#FAF6F0]">Small-Batch 8–15 Mat Social Energy</p>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Gear & Accessibility Guide */}
        <section className="rounded-2xl bg-[#FAF6F0] text-[#221F1D] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <p className="font-data text-xs text-[#3D6B52]">Gear, Hygiene &amp; Sensory Comfort</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Everything waiting on your mat.
            </h2>
            <ul className="space-y-2.5 text-sm text-[#221F1D]/80 list-disc pl-5">
              <li>Natural anti-microbial cork yoga mats, cork blocks, straps, and 1–2 kg toning weights included free.</li>
              <li>Mandatory 15-minute reset buffer between every studio session for HEPA air cycling and mat sanitization.</li>
              <li>Zero-strobe architectural lighting policy: smooth dimmable beams with instant instructor manual override for light-sensitive guests.</li>
              <li>Ground-floor step-free loft entrance on Pali Hill Link, Bandra West with shower cubicles and lockers.</li>
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#221F1D] text-[#FAF6F0] p-6 space-y-4">
            <p className="font-data text-xs text-[#F4A236]">Web Accessibility Controls</p>
            <h3 className="font-display text-lg font-bold">Reduce Motion / Disable 3D</h3>
            <p className="text-xs text-[#FAF6F0]/75 leading-relaxed">
              Prefer a completely static experience or saving battery on mobile? Toggle 3D rendering or ambient motion anytime.
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={toggleDisable3D}
                aria-pressed={disable3D}
                className="w-full py-2.5 px-4 rounded-lg border border-[#FAF6F0]/20 bg-[#181513] text-xs font-semibold text-[#FAF6F0] hover:border-[#E85D3F] cursor-pointer"
              >
                {disable3D ? '3D Canvas Disabled · Tap to Enable' : 'Disable 3D Ambient Canvas'}
              </button>
              <button
                type="button"
                onClick={toggleReducedMotion}
                aria-pressed={reducedMotion}
                className="w-full py-2.5 px-4 rounded-lg border border-[#FAF6F0]/20 bg-[#181513] text-xs font-semibold text-[#FAF6F0] hover:border-[#E85D3F] cursor-pointer"
              >
                {reducedMotion ? 'Reduced Motion Active · Restore' : 'Enable Reduce Motion Mode'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
