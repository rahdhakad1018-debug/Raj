import { useState, type FormEvent } from 'react';
import {
  BarChart3,
  CalendarClock,
  CreditCard,
  LayoutDashboard,
  MessageSquareText,
  ShieldAlert,
  Sliders,
  Users,
  UserCheck,
  Video,
} from 'lucide-react';
import {
  COACHES,
  MEMBERSHIP_PACKS,
  STUDIO_MODE_LIST,
  YOGA_TRACKS,
} from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import {
  formatDeliveryLabel,
  sanitizeBookingForHostOrNotification,
} from '../../utils/bookingEngine';
import type {
  DeliveryMode,
  EnquiryStatus,
  ServiceFormat,
  StaffRole,
  StudioModeId,
} from '../../types/sorea';

interface HostDashboardProps {
  currentPath: string;
  navigate: (path: string) => void;
}

type HostModuleKey =
  | 'overview'
  | 'schedule'
  | 'customers'
  | 'coaches'
  | 'payments'
  | 'enquiries'
  | 'studio-controls'
  | 'analytics';

const MODULES: { key: HostModuleKey; route: string; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', route: '/host', label: '01. Overview', icon: LayoutDashboard },
  { key: 'schedule', route: '/host/schedule', label: '02. Schedule Manager', icon: CalendarClock },
  { key: 'customers', route: '/host/customers', label: '03. Customers', icon: Users },
  { key: 'coaches', route: '/host/coaches', label: '04. Coaches', icon: UserCheck },
  { key: 'payments', route: '/host/payments', label: '05. Payments & Packs', icon: CreditCard },
  { key: 'enquiries', route: '/host/enquiries', label: '06. Enquiries & Leads', icon: MessageSquareText },
  { key: 'studio-controls', route: '/host/studio-controls', label: '07. Studio & Online', icon: Sliders },
  { key: 'analytics', route: '/host/analytics', label: '08. Analytics', icon: BarChart3 },
];

function resolveActiveModule(path: string): HostModuleKey {
  if (path.startsWith('/host/schedule')) return 'schedule';
  if (path.startsWith('/host/customers')) return 'customers';
  if (path.startsWith('/host/coaches')) return 'coaches';
  if (path.startsWith('/host/payments')) return 'payments';
  if (path.startsWith('/host/enquiries')) return 'enquiries';
  if (path.startsWith('/host/studio-controls')) return 'studio-controls';
  if (path.startsWith('/host/analytics')) return 'analytics';
  return 'overview';
}

export function HostDashboard({ currentPath, navigate }: HostDashboardProps) {
  const account = useSoreaStore((s) => s.account);
  const switchDemoStaffRole = useSoreaStore((s) => s.switchDemoStaffRole);
  const slots = useSoreaStore((s) => s.slots);
  const bookings = useSoreaStore((s) => s.bookings);
  const enquiries = useSoreaStore((s) => s.enquiries);
  const expressWaitlist = useSoreaStore((s) => s.expressWaitlist);
  const coachApplications = useSoreaStore((s) => s.coachApplications);
  const studioControls = useSoreaStore((s) => s.studioControls);
  const createScheduleSlot = useSoreaStore((s) => s.createScheduleSlot);
  const swapSlotCoach = useSoreaStore((s) => s.swapSlotCoach);
  const cancelSlotBulkRefund = useSoreaStore((s) => s.cancelSlotBulkRefund);
  const updateEnquiryStatus = useSoreaStore((s) => s.updateEnquiryStatus);
  const updateStudioControls = useSoreaStore((s) => s.updateStudioControls);

  const activeModule = resolveActiveModule(currentPath);

  // Schedule creation state
  const [newTrackId, setNewTrackId] = useState(YOGA_TRACKS[0].id);
  const [newDelivery, setNewDelivery] = useState<DeliveryMode>('OFFLINE_STUDIO');
  const [newFormat, setNewFormat] = useState<ServiceFormat>('GROUP');
  const [newCoachId, setNewCoachId] = useState(COACHES[0].id);
  const [newDate, setNewDate] = useState(slots[0]?.dateIso ?? '2026-12-15');
  const [newTime, setNewTime] = useState('18:30');
  const [newCapacity, setNewCapacity] = useState(12);
  const [scheduleNotice, setScheduleNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  const isStaff =
    account.role === 'SUPER_ADMIN' ||
    account.role === 'STUDIO_MANAGER' ||
    account.role === 'COACH';

  // RBAC Gate: Non-staff customers receive strict 403 Forbidden
  if (!isStaff) {
    return (
      <div className="min-h-[82vh] bg-[#1A1715] text-[#FAF6F0] flex items-center justify-center p-6">
        <div
          data-testid="host-rbac-gate"
          className="max-w-xl w-full rounded-2xl border border-[#E85D3F]/45 bg-[#221F1D] p-8 space-y-5"
        >
          <div className="flex items-center gap-2 font-data text-xs text-[#E85D3F]">
            <ShieldAlert className="w-4 h-4" />
            <span>HTTP 403 FORBIDDEN · RBAC PROTECTED</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Staff Operations Access Required
          </h1>
          <p className="text-sm text-[#FAF6F0]/75 leading-relaxed">
            The /host 8-module Operations Dashboard enforces strict role-based access control (SUPER_ADMIN, STUDIO_MANAGER, COACH). Your current role is <strong className="text-[#FAF6F0]">{account.role}</strong>.
          </p>
          <div className="rounded-xl bg-[#181513] border border-[#FAF6F0]/12 p-4 space-y-3">
            <p className="font-data text-xs text-[#F4A236]">
              Sign in with the studio admin Google account in /account, or preview an RBAC staff role below:
            </p>
            <div className="flex flex-wrap gap-2">
              {(['SUPER_ADMIN', 'STUDIO_MANAGER', 'COACH'] as StaffRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => switchDemoStaffRole(role)}
                  className="px-3.5 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] cursor-pointer"
                >
                  Enter as {role.replace('_', ' ')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="px-3.5 py-2 rounded-lg border border-[#FAF6F0]/20 text-xs font-semibold cursor-pointer"
              >
                Go to Member Sign-In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleCreateSlot = (e: FormEvent) => {
    e.preventDefault();
    setScheduleNotice(null);
    const track = YOGA_TRACKS.find((t) => t.id === newTrackId) ?? YOGA_TRACKS[0];
    const coach = COACHES.find((c) => c.id === newCoachId) ?? COACHES[0];
    const [hh, mm] = newTime.split(':').map((n) => parseInt(n, 10) || 0);
    const [yy, mo, dd] = newDate.split('-').map((n) => parseInt(n, 10) || 0);
    const startTs = new Date(yy, mo - 1, dd, hh, mm, 0, 0).getTime();

    const res = createScheduleSlot({
      trackId: track.id,
      trackName: track.name,
      pillar: track.pillar,
      format: newFormat,
      deliveryMode: newDelivery,
      ambientPreset: track.ambientMode,
      comfortNoFlash: studioControls.comfortNoFlash,
      incognitoCameraAllowed: newDelivery === 'ONLINE_LIVE' ? studioControls.defaultIncognitoCameraAllowed : false,
      coachId: coach.id,
      coachName: coach.name,
      studioZone: newDelivery === 'ONLINE_LIVE' ? 'Soréa Online Live Room' : 'Bandra West Loft — Studio A',
      dateIso: newDate,
      startTime: newTime,
      startTimestampMs: startTs,
      durationMinutes: track.durationMinutes,
      capacity: newFormat === 'PERSONAL_1ON1' ? 1 : newCapacity,
      priceInr: newFormat === 'PERSONAL_1ON1' ? 1499 : newDelivery === 'ONLINE_LIVE' ? 399 : 699,
    });

    if (!res.ok) {
      setScheduleNotice({ ok: false, msg: res.error ?? 'Overlap detected.' });
      return;
    }
    setScheduleNotice({
      ok: true,
      msg: `Scheduled "${track.name}" (${newDate} ${newTime}) with 15-minute buffer & overlap check passed.`,
    });
  };

  // Sanitize all bookings so ZERO health-note strings ever enter /host views
  const safeBookings = bookings.map((b) => sanitizeBookingForHostOrNotification(b));
  const scheduledSlots = slots.filter((s) => s.status === 'SCHEDULED');
  const totalSeats = scheduledSlots.reduce((acc, s) => acc + s.capacity, 0);
  const totalBooked = scheduledSlots.reduce((acc, s) => acc + s.bookedCount, 0);
  const occupancyPct = totalSeats ? Math.round((totalBooked / totalSeats) * 100) : 0;
  const totalWaitlist = scheduledSlots.reduce((acc, s) => acc + s.waitlistCount, 0);
  const unreadEnquiries = enquiries.filter((e) => e.status === 'NEW').length;

  // Pin-Code Demand Heatmap aggregation
  const pinCodeCounts = expressWaitlist.reduce<Record<string, { neighbourhood: string; count: number }>>(
    (acc, entry) => {
      if (!acc[entry.pinCode]) {
        acc[entry.pinCode] = { neighbourhood: entry.neighbourhood, count: 0 };
      }
      acc[entry.pinCode].count += 1;
      return acc;
    },
    {},
  );
  const sortedPinCodes = Object.entries(pinCodeCounts).sort((a, b) => b[1].count - a[1].count);

  return (
    <div className="min-h-screen bg-[#1A1715] text-[#FAF6F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Operations Navigation */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5 space-y-3">
            <p className="font-data text-xs text-[#F4A236]">RBAC Operations Console</p>
            <h1 className="font-display text-xl font-bold">Soréa /host</h1>
            <p className="text-xs text-[#FAF6F0]/70">
              Active Role: <span className="font-data text-[#8CC9A7]">{account.role}</span>
            </p>
            <div className="pt-2 flex flex-wrap gap-1.5">
              {(['SUPER_ADMIN', 'STUDIO_MANAGER', 'COACH', 'CUSTOMER'] as StaffRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchDemoStaffRole(r)}
                  className={`px-2 py-1 rounded text-[11px] font-data cursor-pointer ${
                    account.role === r
                      ? 'bg-[#E85D3F] text-[#FAF6F0]'
                      : 'bg-[#181513] text-[#FAF6F0]/65 hover:text-[#FAF6F0]'
                  }`}
                >
                  {r === 'SUPER_ADMIN' ? 'Admin' : r === 'STUDIO_MANAGER' ? 'Mgr' : r === 'COACH' ? 'Coach' : 'Test 403'}
                </button>
              ))}
            </div>
          </div>

          <nav aria-label="Host operations modules" className="space-y-1">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              const active = activeModule === mod.key;
              return (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => navigate(mod.route)}
                  className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E85D3F] text-[#FAF6F0]'
                      : 'text-[#FAF6F0]/75 hover:bg-[#25211E] hover:text-[#FAF6F0]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{mod.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Module Workspace */}
        <section className="lg:col-span-9 space-y-6">
          {/* 01. OVERVIEW */}
          {activeModule === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold">01. Live Operations Overview</h2>
                <p className="text-sm text-[#FAF6F0]/70 mt-1">
                  Real-time Bandra West Loft + Soréa Online Live occupancy, waitlists, and leads.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5">
                  <p className="font-data text-xs text-[#FAF6F0]/60">Active Slots</p>
                  <p className="font-data text-3xl font-bold mt-2">{scheduledSlots.length}</p>
                </div>
                <div className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5">
                  <p className="font-data text-xs text-[#FAF6F0]/60">Seat Occupancy</p>
                  <p className="font-data text-3xl font-bold text-[#8CC9A7] mt-2">{occupancyPct}%</p>
                </div>
                <div className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5">
                  <p className="font-data text-xs text-[#FAF6F0]/60">FIFO Waitlisted</p>
                  <p className="font-data text-3xl font-bold text-[#F4A236] mt-2">{totalWaitlist}</p>
                </div>
                <div className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5">
                  <p className="font-data text-xs text-[#FAF6F0]/60">Unread Enquiries</p>
                  <p className="font-data text-3xl font-bold text-[#E85D3F] mt-2">{unreadEnquiries}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-6 space-y-4">
                <h3 className="font-display text-lg font-bold">Online Room Launch Shortcuts</h3>
                <div className="divide-y divide-[#FAF6F0]/10">
                  {scheduledSlots
                    .filter((s) => s.deliveryMode === 'ONLINE_LIVE')
                    .slice(0, 4)
                    .map((slot) => {
                      const matchingBooking = bookings.find(
                        (b) => b.slotId === slot.id && b.status === 'CONFIRMED',
                      );
                      return (
                        <div key={slot.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold">{slot.trackName}</p>
                            <p className="font-data text-xs text-[#FAF6F0]/65">
                              {slot.dateIso} · {slot.startTime} · Coach {slot.coachName} · {slot.bookedCount}/{slot.capacity} joined
                            </p>
                          </div>
                          {matchingBooking ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/live/${matchingBooking.id}`)}
                              className="px-3.5 py-2 rounded-lg bg-[#3D6B52] text-[#FAF6F0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Launch Host Room
                            </button>
                          ) : (
                            <span className="font-data text-xs text-[#FAF6F0]/50">
                              Room {slot.videoRoomId} ready
                            </span>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* 02. SCHEDULE MANAGER */}
          {activeModule === 'schedule' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold">02. Schedule Manager</h2>
                <p className="text-sm text-[#FAF6F0]/70 mt-1">
                  Enforces mandatory 15-minute physical studio reset buffers and blocks overlapping coach or room timings.
                </p>
              </div>

              <form
                onSubmit={handleCreateSlot}
                className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-6 space-y-4"
              >
                <h3 className="font-display text-lg font-bold">Create New Session Slot</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="sch-track" className="block text-xs text-[#FAF6F0]/75 mb-1">Track</label>
                    <select
                      id="sch-track"
                      value={newTrackId}
                      onChange={(e) => setNewTrackId(e.target.value)}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    >
                      {YOGA_TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sch-del" className="block text-xs text-[#FAF6F0]/75 mb-1">Delivery Mode</label>
                    <select
                      id="sch-del"
                      value={newDelivery}
                      onChange={(e) => setNewDelivery(e.target.value as DeliveryMode)}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    >
                      <option value="OFFLINE_STUDIO">In-Studio (Bandra West)</option>
                      <option value="ONLINE_LIVE">Online Live (Auto-Room)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sch-fmt" className="block text-xs text-[#FAF6F0]/75 mb-1">Format</label>
                    <select
                      id="sch-fmt"
                      value={newFormat}
                      onChange={(e) => setNewFormat(e.target.value as ServiceFormat)}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    >
                      <option value="GROUP">Group Batch</option>
                      <option value="PERSONAL_1ON1">Personal 1-on-1 (Cap 1)</option>
                      <option value="TRIAL">Trial Session</option>
                      <option value="FUN_FITNESS">Fun Yoga for Fitness</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="sch-coach" className="block text-xs text-[#FAF6F0]/75 mb-1">Coach</label>
                    <select
                      id="sch-coach"
                      value={newCoachId}
                      onChange={(e) => setNewCoachId(e.target.value)}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    >
                      {COACHES.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sch-date" className="block text-xs text-[#FAF6F0]/75 mb-1">Date</label>
                    <input
                      id="sch-date"
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="sch-time" className="block text-xs text-[#FAF6F0]/75 mb-1">Start Time</label>
                    <input
                      id="sch-time"
                      type="time"
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="sch-cap" className="block text-xs text-[#FAF6F0]/75 mb-1">Seat Limit</label>
                    <input
                      id="sch-cap"
                      type="number"
                      min={1}
                      max={30}
                      value={newFormat === 'PERSONAL_1ON1' ? 1 : newCapacity}
                      onChange={(e) => setNewCapacity(Number(e.target.value))}
                      disabled={newFormat === 'PERSONAL_1ON1'}
                      className="w-full rounded-lg bg-[#181513] border border-[#FAF6F0]/15 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                {scheduleNotice && (
                  <p
                    role="status"
                    className={`text-xs rounded-lg p-3 ${
                      scheduleNotice.ok
                        ? 'bg-[#3D6B52]/25 text-[#c8ebd6]'
                        : 'bg-[#E85D3F]/20 text-[#ffb4a4]'
                    }`}
                  >
                    {scheduleNotice.msg}
                  </p>
                )}

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] cursor-pointer"
                >
                  Validate Buffer &amp; Add Slot
                </button>
              </form>

              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#FAF6F0]/10 font-data text-[#FAF6F0]/60">
                    <tr>
                      <th className="py-3 px-4">Slot</th>
                      <th className="py-3 px-4">Mode / Zone</th>
                      <th className="py-3 px-4">Coach</th>
                      <th className="py-3 px-4">Occupancy</th>
                      <th className="py-3 px-4 text-right">Disruption Ops</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FAF6F0]/8">
                    {slots.map((slot) => (
                      <tr key={slot.id}>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#FAF6F0]">{slot.trackName}</p>
                          <p className="font-data text-[#FAF6F0]/60">
                            {slot.dateIso} · {slot.startTime} ({slot.status})
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-[#FAF6F0]/80">
                          {formatDeliveryLabel(slot.deliveryMode)} · {slot.ambientPreset}
                        </td>
                        <td className="py-3.5 px-4">{slot.coachName}</td>
                        <td className="py-3.5 px-4 font-data">
                          {slot.bookedCount}/{slot.capacity} (WL {slot.waitlistCount})
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              const alt = COACHES.find((c) => c.id !== slot.coachId) ?? COACHES[0];
                              swapSlotCoach(slot.id, alt.id, alt.name);
                              setScheduleNotice({
                                ok: true,
                                msg: `Swapped coach on "${slot.trackName}" to substitute ${alt.name}. Students notified.`,
                              });
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#2F2A27] hover:bg-[#3e3733] text-[#FAF6F0] cursor-pointer"
                          >
                            Sub Coach
                          </button>
                          {slot.status === 'SCHEDULED' && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = cancelSlotBulkRefund(slot.id);
                                setScheduleNotice({
                                  ok: true,
                                  msg: `Cancelled "${slot.trackName}" and auto-refunded ${res.refundedCount} booked member(s).`,
                                });
                              }}
                              className="px-2.5 py-1.5 rounded bg-[#E85D3F]/25 text-[#ffb4a4] hover:bg-[#E85D3F]/40 cursor-pointer"
                            >
                              Cancel &amp; Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 03. CUSTOMERS */}
          {activeModule === 'customers' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold">03. Customers &amp; Attendance</h2>
                <p className="text-sm text-[#FAF6F0]/70 mt-1">
                  Privacy Guardrail Active: Optional participant health/injury notes are cryptographically isolated and strictly excluded from this table.
                </p>
              </div>
              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#FAF6F0]/10 font-data text-[#FAF6F0]/60">
                    <tr>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Session &amp; Delivery</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Health Data Isolation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FAF6F0]/8">
                    {safeBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#FAF6F0]">{b.customerName}</p>
                          <p className="text-[#FAF6F0]/60">{b.customerEmail}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p>{b.trackName}</p>
                          <p className="font-data text-[#8CC9A7]">{formatDeliveryLabel(b.deliveryMode)}</p>
                        </td>
                        <td className="py-3.5 px-4 font-data">{b.status}</td>
                        <td className="py-3.5 px-4 font-data">{b.paymentMethod}</td>
                        <td className="py-3.5 px-4 text-[#FAF6F0]/65">{b.safetyNoteStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 04. COACHES */}
          {activeModule === 'coaches' && (
            <div className="space-y-6">
              <h2 className="font-display text-3xl font-bold">04. Coaches &amp; Hiring Pipeline</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COACHES.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5 space-y-2">
                    <div className="flex items-center justify-between font-data text-xs text-[#8CC9A7]">
                      <span>{c.verifiedCredentialId}</span>
                      <span>{c.availabilityDays.join(', ')}</span>
                    </div>
                    <p className="font-display text-lg font-bold">{c.name}</p>
                    <p className="text-xs text-[#FAF6F0]/75">{c.certifications.join(' · ')}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-6 space-y-3">
                <h3 className="font-display text-lg font-bold">Incoming Coach Applications (60-Sec Demos)</h3>
                {coachApplications.map((app) => (
                  <div key={app.id} className="py-3 border-b border-[#FAF6F0]/10 last:border-0 flex flex-wrap justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-sm">{app.name} · {app.pillars.join('/')}</p>
                      <p className="text-[#FAF6F0]/70">{app.certifications}</p>
                      <p className="font-data text-[#F4A236] mt-0.5">{app.demoClipUrl || 'Demo link pending'}</p>
                    </div>
                    <span className="font-data text-[#8CC9A7]">{app.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 05. PAYMENTS & PACKAGES */}
          {activeModule === 'payments' && (
            <div className="space-y-6">
              <h2 className="font-display text-3xl font-bold">05. Razorpay Ledger &amp; Membership Packs</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {MEMBERSHIP_PACKS.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-sm">{p.name}</p>
                      <p className="font-data text-xs text-[#FAF6F0]/60">
                        {p.accessScope} · {p.totalCredits ? `${p.totalCredits} credits` : 'Unlimited'} · {p.validityDays}d
                      </p>
                    </div>
                    <p className="font-data text-base font-bold text-[#F4A236]">
                      ₹{p.priceInr.toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 06. ENQUIRIES & LEADS */}
          {activeModule === 'enquiries' && (
            <div className="space-y-6">
              <h2 className="font-display text-3xl font-bold">06. Enquiries &amp; Leads CRM Pipeline</h2>
              <div className="space-y-3">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-data text-xs text-[#F4A236]">
                        {enq.category} · {enq.deliveryPreference}
                      </p>
                      <p className="font-display text-lg font-bold">{enq.name}</p>
                      <p className="text-xs text-[#FAF6F0]/65">{enq.email} · {enq.phone}</p>
                      <p className="text-xs text-[#FAF6F0]/80 pt-1">{enq.message}</p>
                    </div>
                    <select
                      aria-label={`Pipeline stage for ${enq.name}`}
                      value={enq.status}
                      onChange={(e) => updateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)}
                      className="rounded-lg bg-[#181513] border border-[#FAF6F0]/20 px-3 py-2 text-xs font-data shrink-0"
                    >
                      <option value="NEW">NEW</option>
                      <option value="CONTACTED">CONTACTED</option>
                      <option value="CONSULTATION_BOOKED">CONSULTATION_BOOKED</option>
                      <option value="CONVERTED">CONVERTED</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 07. STUDIO & ONLINE CONTROLS */}
          {activeModule === 'studio-controls' && (
            <div className="space-y-6">
              <h2 className="font-display text-3xl font-bold">07. Studio &amp; Online Classroom Controls</h2>

              <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-6 space-y-6">
                <div className="space-y-2">
                  <p className="font-data text-xs text-[#F4A236]">Active Bandra West &amp; 3D Stage Preset</p>
                  <div className="flex flex-wrap gap-2">
                    {STUDIO_MODE_LIST.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateStudioControls({ activeLightingMode: m.id as StudioModeId })}
                        className={`px-4 py-2 rounded-lg font-data text-xs font-bold cursor-pointer ${
                          studioControls.activeLightingMode === m.id
                            ? 'bg-[#E85D3F] text-[#FAF6F0]'
                            : 'bg-[#181513] text-[#FAF6F0]/75 border border-[#FAF6F0]/15'
                        }`}
                      >
                        {m.code}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="ctrl-bright" className="flex justify-between text-xs mb-2">
                      <span>Lighting Brightness (Manual Override)</span>
                      <span className="font-data">{studioControls.brightnessPercent}%</span>
                    </label>
                    <input
                      id="ctrl-bright"
                      type="range"
                      min={20}
                      max={100}
                      value={studioControls.brightnessPercent}
                      onChange={(e) =>
                        updateStudioControls({
                          brightnessPercent: Number(e.target.value),
                          instructorManualOverride: true,
                        })
                      }
                      className="w-full accent-[#E85D3F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="ctrl-vol" className="flex justify-between text-xs mb-2">
                      <span>Acoustic Audio Level</span>
                      <span className="font-data">{studioControls.audioVolumePercent}%</span>
                    </label>
                    <input
                      id="ctrl-vol"
                      type="range"
                      min={10}
                      max={100}
                      value={studioControls.audioVolumePercent}
                      onChange={(e) =>
                        updateStudioControls({
                          audioVolumePercent: Number(e.target.value),
                          instructorManualOverride: true,
                        })
                      }
                      className="w-full accent-[#E85D3F]"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#FAF6F0]/10 text-xs">
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <span>Mandatory No-Flash Comfort Flag (Zero strobe/rapid pulsing)</span>
                    <input
                      type="checkbox"
                      checked={studioControls.comfortNoFlash}
                      onChange={(e) => updateStudioControls({ comfortNoFlash: e.target.checked })}
                      className="accent-[#3D6B52]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-4 cursor-pointer">
                    <span>WebRTC Default: Allow Instructor-Only Camera (Incognito) in Group Rooms</span>
                    <input
                      type="checkbox"
                      checked={studioControls.defaultIncognitoCameraAllowed}
                      onChange={(e) =>
                        updateStudioControls({ defaultIncognitoCameraAllowed: e.target.checked })
                      }
                      className="accent-[#3D6B52]"
                    />
                  </label>
                  <div className="flex items-center justify-between gap-4 pt-2">
                    <span>Commercial Music License Verified (PPL / Novex Mumbai)</span>
                    <span className="font-data text-[#8CC9A7]">
                      {studioControls.commercialMusicLicenseId} · ACTIVE
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <label htmlFor="ctrl-cancel-hrs">Free Cancellation Window (Hours)</label>
                    <input
                      id="ctrl-cancel-hrs"
                      type="number"
                      min={1}
                      max={48}
                      value={studioControls.freeCancelWindowHours}
                      onChange={(e) =>
                        updateStudioControls({ freeCancelWindowHours: Number(e.target.value) || 6 })
                      }
                      className="w-20 rounded bg-[#181513] border border-[#FAF6F0]/20 px-2 py-1 font-data text-right"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 08. ANALYTICS + MUMBAI EXPRESS PIN-CODE HEATMAP */}
          {activeModule === 'analytics' && (
            <div className="space-y-6">
              <h2 className="font-display text-3xl font-bold">08. Hybrid Analytics &amp; Mumbai Express Heatmap</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold">Delivery Split (Online vs. In-Studio)</h3>
                  {(['ONLINE_LIVE', 'OFFLINE_STUDIO'] as DeliveryMode[]).map((dm) => {
                    const count = slots
                      .filter((s) => s.deliveryMode === dm)
                      .reduce((sum, s) => sum + s.bookedCount, 0);
                    const pct = totalBooked ? Math.round((count / totalBooked) * 100) : 50;
                    return (
                      <div key={dm} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-data">
                          <span>{formatDeliveryLabel(dm)}</span>
                          <span>{count} seats ({pct}%)</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#181513] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: dm === 'ONLINE_LIVE' ? '#3D6B52' : '#E85D3F',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-[#FAF6F0]/12 bg-[#221F1D] p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold">Mumbai 10-Minute Express Pin-Code Heatmap</h3>
                  <p className="text-xs text-[#FAF6F0]/65">
                    Ranked by live waitlist demand ({expressWaitlist.length} total signups) for Phase 3 micro-loft launch.
                  </p>
                  <div className="space-y-2.5">
                    {sortedPinCodes.map(([pin, info]) => {
                      const pct = Math.round((info.count / Math.max(1, expressWaitlist.length)) * 100);
                      return (
                        <div key={pin} className="space-y-1">
                          <div className="flex justify-between text-xs font-data">
                            <span>{pin} · {info.neighbourhood}</span>
                            <span className="text-[#F4A236]">{info.count} requests</span>
                          </div>
                          <div className="h-2 rounded-full bg-[#181513] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#F4A236]"
                              style={{ width: `${Math.max(12, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
