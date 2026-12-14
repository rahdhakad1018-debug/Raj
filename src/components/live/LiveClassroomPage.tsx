import { useEffect, useState } from 'react';
import {
  Bookmark,
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Volume2,
  ArrowLeft,
} from 'lucide-react';
import { MEDIA_ASSETS, STUDIO_MODES } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import { canAccessLiveClassroom } from '../../utils/bookingEngine';
import { SmartImage } from '../common/SmartImage';

interface LiveClassroomPageProps {
  bookingId: string;
  navigate: (path: string) => void;
}

const WORKOUT_INTERVALS = [
  { name: 'Warrior II Isometric Hold', seconds: 45 },
  { name: 'Slow Nasal Breath Reset', seconds: 30 },
  { name: 'Chair Twist Conditioning', seconds: 50 },
  { name: 'Single-Leg Balance Flow', seconds: 40 },
];

export function LiveClassroomPage({ bookingId, navigate }: LiveClassroomPageProps) {
  const bookings = useSoreaStore((s) => s.bookings);
  const account = useSoreaStore((s) => s.account);
  const setActiveMode = useSoreaStore((s) => s.setActiveMode);

  const booking = bookings.find((b) => b.id === bookingId);
  const gate = canAccessLiveClassroom(booking, account.uid, account.role);

  const [incognito, setIncognito] = useState(booking?.incognitoDefault ?? true);
  const [micMuted, setMicMuted] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [audioDucking, setAudioDucking] = useState(true);
  const [timerRunning, setTimerRunning] = useState(true);
  const [intervalIdx, setIntervalIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(WORKOUT_INTERVALS[0].seconds);
  const [noteInput, setNoteInput] = useState('');
  const [bookmarks, setBookmarks] = useState<string[]>([
    '08:15 — Soften front ribcage during Warrior II reach',
  ]);
  const [classEnded, setClassEnded] = useState(false);

  useEffect(() => {
    if (booking) {
      setActiveMode(booking.ambientPreset);
    }
  }, [booking, setActiveMode]);

  useEffect(() => {
    if (!timerRunning || !gate.allowed || classEnded) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const next = (intervalIdx + 1) % WORKOUT_INTERVALS.length;
          setIntervalIdx(next);
          return WORKOUT_INTERVALS[next].seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, gate.allowed, classEnded, intervalIdx]);

  if (!gate.allowed || !booking) {
    return (
      <div className="min-h-[80vh] bg-[#1A1715] text-[#FAF6F0] flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-[#E85D3F]/40 bg-[#221F1D] p-8 space-y-5">
          <p className="font-data text-xs text-[#E85D3F]">403 · Token-Gated Live Classroom</p>
          <h1 className="font-display text-2xl font-bold">Classroom Access Restricted</h1>
          <p className="text-sm text-[#FAF6F0]/75 leading-relaxed">{gate.reason}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="px-5 py-2.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold cursor-pointer"
            >
              Go to Account Portal
            </button>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-5 py-2.5 rounded-xl border border-[#FAF6F0]/20 text-sm font-semibold cursor-pointer"
            >
              Book an Online Class
            </button>
          </div>
        </div>
      </div>
    );
  }

  const modeSpec = STUDIO_MODES[booking.ambientPreset];
  const isPersonal1on1 = booking.format === 'PERSONAL_1ON1';
  const currentInterval = WORKOUT_INTERVALS[intervalIdx];

  const handleAddBookmark = () => {
    if (!noteInput.trim()) return;
    setBookmarks((prev) => [`${booking.startTime} · ${noteInput.trim()}`, ...prev]);
    setNoteInput('');
  };

  return (
    <div
      data-testid="live-classroom"
      data-incognito={incognito ? 'true' : 'false'}
      className="min-h-screen bg-[#151311] text-[#FAF6F0] p-4 sm:p-6 lg:p-8"
    >
      <div
        className="max-w-7xl mx-auto rounded-2xl bg-[#1C1917] p-5 sm:p-6 space-y-6 transition-colors"
        style={{
          border: `2px solid ${modeSpec.primaryHex}`,
          boxShadow: `0 0 42px -16px ${modeSpec.primaryHex}`,
        }}
      >
        {/* Top Classroom Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#FAF6F0]/10">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="p-2 rounded-lg border border-[#FAF6F0]/15 hover:bg-[#FAF6F0]/10 cursor-pointer"
              aria-label="Leave room and return to account"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <p className="font-data text-xs" style={{ color: modeSpec.primaryHex }}>
                {modeSpec.code} · {isPersonal1on1 ? '1-on-1 Personal HD Split-Screen' : 'Interactive Live Group Room'} · Room {booking.videoRoomId}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#FAF6F0]">
                {booking.trackName} — Coach {booking.coachName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-data text-xs text-[#8CC9A7]">
              {incognito ? 'Instructor-Only Camera Active' : 'Peer Grid Camera Visible'}
            </span>
            <button
              type="button"
              onClick={() => setClassEnded(true)}
              className="px-4 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] cursor-pointer"
            >
              End Session
            </button>
          </div>
        </div>

        {classEnded ? (
          <div className="rounded-2xl bg-[#24201D] border border-[#FAF6F0]/12 p-8 text-center space-y-5 max-w-xl mx-auto my-8">
            <p className="font-data text-xs text-[#F4A236]">Session Complete · Great Flow</p>
            <h2 className="font-display text-3xl font-bold">Keep your Soréa streak alive.</h2>
            <p className="text-sm text-[#FAF6F0]/75">
              Your {bookmarks.length} alignment bookmark{bookmarks.length === 1 ? '' : 's'} have been saved. Lock your next Mumbai studio or online slot right away.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="px-6 py-3 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold cursor-pointer"
              >
                Rebook Next Slot Now
              </button>
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="px-6 py-3 rounded-xl border border-[#FAF6F0]/20 text-sm font-semibold cursor-pointer"
              >
                Return to Account Portal
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Main Video Stage (Coach Spotlight or 1-on-1 Split Screen) */}
            <div className="lg:col-span-8 space-y-4">
              <div
                className={`grid gap-4 ${
                  isPersonal1on1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {/* Coach Spotlight Feed */}
                <div className="relative rounded-2xl overflow-hidden bg-[#141210] border border-[#FAF6F0]/12 min-h-[340px]">
                  <SmartImage
                    src={booking.ambientPreset === 'POWER' ? MEDIA_ASSETS.studioPower : MEDIA_ASSETS.studioCalm}
                    alt={`Live stream of Coach ${booking.coachName}`}
                    className="w-full h-full object-cover min-h-[340px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 flex flex-col justify-between p-5">
                    <div className="flex items-center justify-between font-data text-xs">
                      <span className="px-2.5 py-1 rounded bg-black/70 text-[#FAF6F0]">
                        COACH SPOTLIGHT · {booking.coachName.toUpperCase()}
                      </span>
                      <span className="px-2.5 py-1 rounded bg-black/70 text-[#F4A236]">
                        {modeSpec.bpmRange} · {audioDucking ? 'Coach Ducking ON' : 'Full Music'}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="font-data text-xs text-[#8CC9A7]">
                        Playlist: {modeSpec.playlistName}
                      </p>
                      <p className="text-sm font-medium text-[#FAF6F0]">
                        “Press firmly into your back heel, lengthen your spine, hold steady for the last 10 seconds.”
                      </p>
                    </div>
                  </div>
                </div>

                {/* Self Feed (1-on-1 split screen OR Group self preview) */}
                {isPersonal1on1 && (
                  <div className="relative rounded-2xl overflow-hidden bg-[#221F1D] border border-[#3D6B52]/40 min-h-[340px] flex flex-col justify-between p-5">
                    <div className="flex items-center justify-between font-data text-xs">
                      <span className="text-[#8CC9A7]">YOUR HD ALIGNMENT FEED (1-ON-1)</span>
                      <span className="text-[#FAF6F0]/70">{camEnabled ? 'Camera ON' : 'Camera OFF'}</span>
                    </div>
                    <div className="text-center space-y-2 my-auto">
                      <p className="font-display text-lg font-bold text-[#FAF6F0]">
                        {camEnabled ? 'Private 2-Way Coach Stream Active' : 'Camera Paused'}
                      </p>
                      <p className="text-xs text-[#FAF6F0]/70 max-w-xs mx-auto">
                        Only Coach {booking.coachName} is in this encrypted 1-on-1 room.
                      </p>
                    </div>
                    <p className="font-data text-xs text-[#FAF6F0]/55">
                      Encrypted Token · {booking.id}
                    </p>
                  </div>
                )}
              </div>

              {/* Bottom Classroom Control Bar */}
              <div className="rounded-xl bg-[#25211E] border border-[#FAF6F0]/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMicMuted((v) => !v)}
                    aria-pressed={!micMuted}
                    className="px-3.5 py-2 rounded-lg bg-[#1A1715] border border-[#FAF6F0]/15 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {micMuted ? <MicOff className="w-4 h-4 text-[#E85D3F]" /> : <Mic className="w-4 h-4 text-[#8CC9A7]" />}
                    {micMuted ? 'Mic Muted' : 'Mic Live'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setCamEnabled((v) => !v)}
                    aria-pressed={camEnabled}
                    className="px-3.5 py-2 rounded-lg bg-[#1A1715] border border-[#FAF6F0]/15 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {camEnabled ? <Camera className="w-4 h-4 text-[#8CC9A7]" /> : <CameraOff className="w-4 h-4 text-[#E85D3F]" />}
                    {camEnabled ? 'Camera On' : 'Camera Off'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAudioDucking((v) => !v)}
                    aria-pressed={audioDucking}
                    className="px-3.5 py-2 rounded-lg bg-[#1A1715] border border-[#FAF6F0]/15 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-[#F4A236]" />
                    {audioDucking ? 'Coach Audio Ducking: ON' : 'Coach Audio Ducking: OFF'}
                  </button>
                </div>

                {/* Mandatory Instructor-Only Camera Privacy Toggle */}
                {!isPersonal1on1 && (
                  <button
                    type="button"
                    onClick={() => setIncognito((v) => !v)}
                    aria-pressed={incognito}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      incognito
                        ? 'bg-[#3D6B52] text-[#FAF6F0]'
                        : 'bg-[#1A1715] text-[#FAF6F0] border border-[#FAF6F0]/20'
                    }`}
                  >
                    {incognito ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {incognito ? 'Instructor-Only Camera: ON' : 'Instructor-Only Camera: OFF'}
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Synced Hold Timer + Privacy Proof + Bookmarks */}
            <div className="lg:col-span-4 space-y-4">
              {/* Synced Workout / Hold Timer */}
              <div className="rounded-2xl bg-[#25211E] border border-[#FAF6F0]/12 p-5 space-y-4">
                <div className="flex items-center justify-between font-data text-xs text-[#FAF6F0]/65">
                  <span>SYNCED HOLD TIMER</span>
                  <span style={{ color: modeSpec.primaryHex }}>{modeSpec.label}</span>
                </div>
                <div>
                  <p className="font-data text-4xl font-bold text-[#FAF6F0] tabular-nums">
                    00:{String(secondsLeft).padStart(2, '0')}
                  </p>
                  <p className="text-sm font-semibold text-[#FAF6F0] mt-1">{currentInterval.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((v) => !v)}
                    className="px-3.5 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {timerRunning ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (intervalIdx + 1) % WORKOUT_INTERVALS.length;
                      setIntervalIdx(next);
                      setSecondsLeft(WORKOUT_INTERVALS[next].seconds);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-[#FAF6F0]/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Next Cue
                  </button>
                </div>
              </div>

              {/* Privacy Status Card */}
              <div className="rounded-2xl bg-[#1D2721] border border-[#3D6B52]/40 p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-data text-[#8CC9A7]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>CAMERA VISIBILITY ROUTING</span>
                </div>
                <p className="text-xs text-[#FAF6F0]/85 leading-relaxed">
                  {incognito
                    ? `Your camera feed is routed exclusively to Coach ${booking.coachName}. Other participants in this group session cannot see your video.`
                    : 'Your camera feed is currently visible to both your coach and fellow group participants.'}
                </p>
              </div>

              {/* Session Notes Bookmarking */}
              <div className="rounded-2xl bg-[#25211E] border border-[#FAF6F0]/12 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-data text-[#F4A236]">
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>SESSION NOTES BOOKMARKS</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Add session posture cue bookmark"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Bookmark a coach alignment cue..."
                    className="flex-1 rounded-lg bg-[#191614] border border-[#FAF6F0]/15 px-3 py-2 text-xs text-[#FAF6F0]"
                  />
                  <button
                    type="button"
                    onClick={handleAddBookmark}
                    className="px-3 py-2 rounded-lg bg-[#FAF6F0] text-[#221F1D] text-xs font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
                <ul className="space-y-1.5 text-xs text-[#FAF6F0]/75">
                  {bookmarks.map((bm, i) => (
                    <li key={`${bm}-${i}`} className="py-1 border-b border-[#FAF6F0]/8 last:border-0">
                      {bm}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
