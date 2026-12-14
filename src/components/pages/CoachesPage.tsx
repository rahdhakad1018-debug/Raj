import { useState, type FormEvent } from 'react';
import { COACHES } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import { SmartImage } from '../common/SmartImage';
import type { PillarId } from '../../types/sorea';

interface CoachesPageProps {
  navigate: (path: string) => void;
}

export function CoachesPage({ navigate }: CoachesPageProps) {
  const setBookingFilters = useSoreaStore((s) => s.setBookingFilters);
  const submitCoachApplication = useSoreaStore((s) => s.submitCoachApplication);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [certifications, setCertifications] = useState('');
  const [pillars, setPillars] = useState<PillarId[]>(['BUILD']);
  const [demoClipUrl, setDemoClipUrl] = useState('');
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const togglePillar = (p: PillarId) => {
    setPillars((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    const res = await submitCoachApplication({
      name,
      email,
      phone,
      certifications,
      pillars,
      demoClipUrl,
      dpdpConsent,
    });
    if (!res.ok) {
      setStatus({ ok: false, msg: res.error ?? 'Please review the form fields.' });
      return;
    }
    setStatus({
      ok: true,
      msg: 'Application received! Our Mumbai studio lead reviews 60-second demo clips every Friday.',
    });
    setName('');
    setEmail('');
    setPhone('');
    setCertifications('');
    setDemoClipUrl('');
    setDpdpConsent(false);
  };

  return (
    <div className="min-h-screen bg-[#1B1816]/90 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-16">
        <div className="space-y-3 max-w-3xl">
          <p className="font-data text-xs text-[#F4A236]">Verified Teaching Faculty</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FAF6F0]">
            Coaches who read the room and the screen.
          </h1>
          <p className="text-base text-[#FAF6F0]/75 leading-relaxed">
            Every Soréa coach holds verified teaching credentials, anatomical safety training, and a signature music philosophy across both our Bandra West loft and Online Live classrooms.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {COACHES.map((coach) => (
            <article
              key={coach.id}
              className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] overflow-hidden grid grid-cols-1 sm:grid-cols-12"
            >
              <div className="sm:col-span-5 bg-[#2A2522] flex items-center justify-center min-h-[220px]">
                {coach.portraitUrl ? (
                  <SmartImage
                    src={coach.portraitUrl}
                    alt={`${coach.name}, ${coach.role}`}
                    className="w-full h-full object-cover min-h-[240px]"
                  />
                ) : (
                  <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#2F2925] to-[#1D1A18]">
                    <span className="font-display text-4xl font-extrabold text-[#F4A236]">
                      {coach.initials}
                    </span>
                    <span className="font-data text-xs text-[#FAF6F0]/60 mt-2">
                      {coach.verifiedCredentialId}
                    </span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <p className="font-data text-xs text-[#8CC9A7]">
                    {coach.specialties.join(' · ')} · Verified {coach.verifiedCredentialId}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#FAF6F0]">{coach.name}</h2>
                  <p className="text-xs font-medium text-[#FAF6F0]/65">{coach.role} · {coach.location}</p>
                  <p className="text-sm text-[#FAF6F0]/80 leading-relaxed">{coach.bio}</p>
                  <p className="text-xs text-[#FAF6F0]/65">
                    <span className="text-[#FAF6F0] font-medium">Certifications: </span>
                    {coach.certifications.join(' · ')}
                  </p>
                  <p className="text-xs text-[#FAF6F0]/65">
                    <span className="text-[#FAF6F0] font-medium">Music Vibe: </span>
                    {coach.musicVibe}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBookingFilters({
                      delivery: 'ALL',
                      pillar: 'ALL',
                      format: 'ALL',
                      coach: coach.id,
                    });
                    navigate('/book');
                  }}
                  className="self-start px-4 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] cursor-pointer"
                >
                  View {coach.name.split(' ')[0]}’s Live Slots
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Coach with Soréa Hiring Form */}
        <section className="rounded-2xl bg-[#FAF6F0] text-[#221F1D] p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-3">
            <p className="font-data text-xs text-[#E85D3F]">Hiring Mumbai &amp; Online Faculty</p>
            <h2 className="font-display text-3xl font-bold">Coach with Soréa</h2>
            <p className="text-sm text-[#221F1D]/75 leading-relaxed">
              We look for certified instructors with clear verbal cueing, strong musicality, and genuine warmth—for both Bandra West studio batches and HD online rooms. Share a 60-second demo clip link below.
            </p>
          </div>

          <form onSubmit={handleApply} className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="coach-name" className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  id="coach-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rhea Fernandes"
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="coach-email" className="block text-xs font-semibold mb-1">Email</label>
                <input
                  id="coach-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rhea@example.in"
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="coach-phone" className="block text-xs font-semibold mb-1">Phone / WhatsApp</label>
                <input
                  id="coach-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 00000"
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="coach-clip" className="block text-xs font-semibold mb-1">60-Second Demo Clip URL</label>
                <input
                  id="coach-clip"
                  type="url"
                  value={demoClipUrl}
                  onChange={(e) => setDemoClipUrl(e.target.value)}
                  placeholder="https://vimeo.com/your-demo"
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="coach-certs" className="block text-xs font-semibold mb-1">Certifications &amp; Experience</label>
              <input
                id="coach-certs"
                required
                value={certifications}
                onChange={(e) => setCertifications(e.target.value)}
                placeholder="RYT 500, FRC Mobility, 4 years teaching in Mumbai"
                className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold">Pillars You Teach</span>
              <div className="flex flex-wrap gap-2">
                {(['HEAL', 'BUILD', 'PLAY'] as PillarId[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePillar(p)}
                    aria-pressed={pillars.includes(p)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      pillars.includes(p)
                        ? 'bg-[#221F1D] text-[#FAF6F0] border-[#221F1D]'
                        : 'bg-white text-[#221F1D] border-[#221F1D]/20'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#221F1D]/80 cursor-pointer">
              <input
                type="checkbox"
                checked={dpdpConsent}
                onChange={(e) => setDpdpConsent(e.target.checked)}
                className="mt-0.5 accent-[#E85D3F]"
              />
              <span>
                I consent under the India DPDP Act to Soréa processing my coaching credentials and demo link for hiring evaluation.
              </span>
            </label>

            {status && (
              <p
                role="status"
                className={`text-xs rounded-lg p-3 ${
                  status.ok
                    ? 'bg-[#3D6B52]/15 text-[#244634]'
                    : 'bg-[#E85D3F]/15 text-[#9a2e19]'
                }`}
              >
                {status.msg}
              </p>
            )}

            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] cursor-pointer"
            >
              Submit Coach Application
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
