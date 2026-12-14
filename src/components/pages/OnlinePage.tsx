import { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Video, ShieldCheck } from 'lucide-react';
import { MEDIA_ASSETS } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import { SmartImage } from '../common/SmartImage';

interface OnlinePageProps {
  navigate: (path: string) => void;
}

export function OnlinePage({ navigate }: OnlinePageProps) {
  const [incognitoDemo, setIncognitoDemo] = useState(true);
  const setBookingFilters = useSoreaStore((s) => s.setBookingFilters);
  const bookings = useSoreaStore((s) => s.bookings);

  const demoLiveBooking = bookings.find(
    (b) => b.deliveryMode === 'ONLINE_LIVE' && b.status === 'CONFIRMED',
  );

  return (
    <div className="min-h-screen bg-[#1B1816]/90 py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="font-data text-xs text-[#8CC9A7]">Soréa Online Live · Native Browser Classroom</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FAF6F0]">
              Zero Zoom links. Built for live yoga.
            </h1>
            <p className="text-base text-[#FAF6F0]/75 leading-relaxed">
              Every Soréa online class runs inside our branded HD classroom with real-time Mumbai coaching, synced Studio Mode border glow, workout timers, and Instructor-Only Camera privacy.
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => {
                  setBookingFilters({ delivery: 'ONLINE_LIVE', pillar: 'ALL', format: 'ALL', coach: 'ALL' });
                  navigate('/book');
                }}
                className="px-6 py-3.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] inline-flex items-center gap-2 cursor-pointer"
              >
                Browse Live Online Slots
                <ArrowRight className="w-4 h-4" />
              </button>
              {demoLiveBooking && (
                <button
                  type="button"
                  onClick={() => navigate(`/live/${demoLiveBooking.id}`)}
                  className="px-6 py-3.5 rounded-xl border border-[#3D6B52] bg-[#3D6B52]/20 text-[#FAF6F0] text-sm font-semibold hover:bg-[#3D6B52]/35 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  Launch Demo Live Room
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#FAF6F0]/12 bg-[#221F1D]">
            <SmartImage
              src={MEDIA_ASSETS.onlineLive}
              alt="Practicing Soréa Online Live yoga at home on a laptop"
              className="w-full h-full object-cover min-h-[320px]"
            />
          </div>
        </section>

        {/* Interactive Instructor-Only Camera (Incognito) Privacy Demo */}
        <section className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-7 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="font-data text-xs text-[#8CC9A7]">Interactive Privacy Demo</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FAF6F0]">
                Instructor-Only Camera (Incognito Mode)
              </h2>
              <p className="text-sm text-[#FAF6F0]/75">
                Toggle the switch below to compare what your coach sees versus what other participants see in an online group room.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIncognitoDemo((v) => !v)}
              aria-pressed={incognitoDemo}
              className={`px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                incognitoDemo
                  ? 'bg-[#3D6B52] text-[#FAF6F0]'
                  : 'bg-[#2E2926] text-[#FAF6F0] border border-[#FAF6F0]/20'
              }`}
            >
              {incognitoDemo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {incognitoDemo ? 'Incognito Mode: ON' : 'Standard Group Video'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#3D6B52]/40 bg-[#191F1B] p-6 space-y-3">
              <p className="font-data text-xs text-[#8CC9A7]">What Your Coach Sees</p>
              <div className="h-40 rounded-lg bg-[#232A25] border border-[#3D6B52]/30 flex flex-col items-center justify-center p-4 text-center">
                <p className="font-display text-base font-bold text-[#FAF6F0]">
                  Clear HD Alignment Feed Active
                </p>
                <p className="text-xs text-[#FAF6F0]/70 mt-1">
                  Your coach watches your posture and gives real-time verbal cues safely.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#FAF6F0]/12 bg-[#1A1715] p-6 space-y-3">
              <p className="font-data text-xs text-[#F4A236]">What Other Students See</p>
              <div className="h-40 rounded-lg bg-[#24201E] border border-[#FAF6F0]/10 flex flex-col items-center justify-center p-4 text-center">
                {incognitoDemo ? (
                  <>
                    <ShieldCheck className="w-7 h-7 text-[#8CC9A7] mb-2" />
                    <p className="font-display text-base font-bold text-[#FAF6F0]">
                      Your Camera Is Hidden From Peers
                    </p>
                    <p className="text-xs text-[#FAF6F0]/70 mt-1">
                      Other students only see the Coach Spotlight and synced timer.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-base font-bold text-[#FAF6F0]">
                      Community Grid View Shared
                    </p>
                    <p className="text-xs text-[#FAF6F0]/70 mt-1">
                      You appear in the friendly social grid—great for PLAY &amp; partner challenges.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Online Formats & Home Setup Guide */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-[#FAF6F0] text-[#221F1D] p-7 space-y-3">
            <p className="font-data text-xs text-[#E85D3F]">01. Personal 1-on-1 HD</p>
            <h3 className="font-display text-xl font-bold">Split-Screen Coaching</h3>
            <p className="text-sm text-[#221F1D]/75 leading-relaxed">
              Dedicated split-screen layout with pinned coach video, private session notes bookmarking, and instant next-slot rebooking at the end of class.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF6F0] text-[#221F1D] p-7 space-y-3">
            <p className="font-data text-xs text-[#3D6B52]">02. Corporate Virtual Resets</p>
            <h3 className="font-display text-xl font-bold">Distributed India Teams</h3>
            <p className="text-sm text-[#221F1D]/75 leading-relaxed">
              45-minute desk-mobility CALM or energizing FLOW resets for hybrid startups and enterprises across Mumbai, Bengaluru, and Delhi.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF6F0] text-[#221F1D] p-7 space-y-3">
            <p className="font-data text-xs text-[#F4A236]">03. 2-Minute Home Setup</p>
            <h3 className="font-display text-xl font-bold">Mat, Laptop &amp; 6 Feet</h3>
            <p className="text-sm text-[#221F1D]/75 leading-relaxed">
              Place your laptop or tablet 6 feet from the long edge of your mat at knee height. Chrome, Safari, or Edge—no plugins required.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
