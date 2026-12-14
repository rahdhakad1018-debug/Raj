import { useState, type FormEvent } from 'react';
import { Lock, MessageCircle, ShieldAlert, Video, MapPin, X } from 'lucide-react';
import { COACHES, STUDIO_MODES, YOGA_TRACKS } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import { formatDeliveryLabel } from '../../utils/bookingEngine';
import type {
  BookingRecord,
  DeliveryMode,
  EnquiryRecord,
  PillarId,
  ServiceFormat,
  SessionSlot,
} from '../../types/sorea';

interface BookingPageProps {
  navigate: (path: string) => void;
  initialTab?: 'calendar' | 'enquiry';
}

export function BookingPage({ navigate, initialTab = 'calendar' }: BookingPageProps) {
  const [activeTab, setActiveTab] = useState<'calendar' | 'enquiry'>(initialTab);

  const slots = useSoreaStore((s) => s.slots);
  const account = useSoreaStore((s) => s.account);
  const delivery = useSoreaStore((s) => s.bookingFilterDelivery);
  const pillar = useSoreaStore((s) => s.bookingFilterPillar);
  const format = useSoreaStore((s) => s.bookingFilterFormat);
  const coach = useSoreaStore((s) => s.bookingFilterCoach);
  const setBookingFilters = useSoreaStore((s) => s.setBookingFilters);
  const setActiveMode = useSoreaStore((s) => s.setActiveMode);
  const bookSession = useSoreaStore((s) => s.bookSession);
  const submitEnquiry = useSoreaStore((s) => s.submitEnquiry);

  // Booking Modal State
  const [selectedSlot, setSelectedSlot] = useState<SessionSlot | null>(null);
  const [custName, setCustName] = useState(account.displayName);
  const [custEmail, setCustEmail] = useState(account.email);
  const [paymentMethod, setPaymentMethod] = useState<BookingRecord['paymentMethod']>('PACK_CREDIT');
  const [incognitoDefault, setIncognitoDefault] = useState(true);
  const [healClearance, setHealClearance] = useState(false);
  const [consultationReq, setConsultationReq] = useState(false);
  const [safetyNoteText, setSafetyNoteText] = useState('');
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  // Smart Enquiry State
  const [enqName, setEnqName] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqCategory, setEnqCategory] = useState<EnquiryRecord['category']>('CORPORATE');
  const [enqDelivery, setEnqDelivery] = useState<EnquiryRecord['deliveryPreference']>('HYBRID');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqConsent, setEnqConsent] = useState(false);
  const [enqStatus, setEnqStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const visibleSlots = slots.filter((slot) => {
    if (slot.status !== 'SCHEDULED') return false;
    if (delivery !== 'ALL' && slot.deliveryMode !== delivery) return false;
    if (pillar !== 'ALL' && slot.pillar !== pillar) return false;
    if (format !== 'ALL' && slot.format !== format) return false;
    if (coach !== 'ALL' && slot.coachId !== coach) return false;
    return true;
  });

  const selectedTrack = selectedSlot
    ? YOGA_TRACKS.find((t) => t.id === selectedSlot.trackId)
    : undefined;

  const openCheckoutModal = (slot: SessionSlot) => {
    setActiveMode(slot.ambientPreset);
    setSelectedSlot(slot);
    setCustName(account.displayName);
    setCustEmail(account.email);
    setPaymentMethod(slot.format === 'TRIAL' ? 'TRIAL_PASS' : 'PACK_CREDIT');
    setIncognitoDefault(slot.incognitoCameraAllowed);
    setHealClearance(false);
    setConsultationReq(false);
    setSafetyNoteText('');
    setDpdpConsent(false);
    setBookingError(null);
    setConfirmedBooking(null);
  };

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setBookingError(null);

    const res = await bookSession({
      slotId: selectedSlot.id,
      customerName: custName,
      customerEmail: custEmail,
      paymentMethod,
      healClearanceConfirmed: healClearance,
      consultationRequested: consultationReq,
      dpdpConsent,
      incognitoDefault,
      safetyNotePlaintext: safetyNoteText,
    });

    if (!res.ok || !res.booking) {
      setBookingError(res.error ?? 'Booking could not be completed.');
      return;
    }

    setConfirmedBooking(res.booking);
  };

  const handleEnquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEnqStatus(null);
    const res = await submitEnquiry({
      name: enqName,
      email: enqEmail,
      phone: enqPhone,
      category: enqCategory,
      deliveryPreference: enqDelivery,
      message: enqMessage,
      dpdpConsent: enqConsent,
    });
    if (!res.ok) {
      setEnqStatus({ ok: false, msg: res.error ?? 'Could not submit enquiry.' });
      return;
    }
    setEnqStatus({
      ok: true,
      msg: 'Enquiry logged in our Mumbai desk pipeline. Expect a WhatsApp or email reply within 2 hours.',
    });
    setEnqName('');
    setEnqEmail('');
    setEnqPhone('');
    setEnqMessage('');
    setEnqConsent(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#221F1D] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header + Tab Switch */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-data text-xs text-[#E85D3F]">Atomic Seat Locking · Online &amp; Mumbai Loft</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
              Book your next Soréa session.
            </h1>
            <p className="text-base text-[#221F1D]/75">
              Filter live Bandra West mats and browser classrooms in one calendar. Full classes automatically route to our FIFO waitlist.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#221F1D] w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-[#E85D3F] text-[#FAF6F0]'
                  : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
              }`}
            >
              Live Booking Calendar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('enquiry')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'enquiry'
                  ? 'bg-[#3D6B52] text-[#FAF6F0]'
                  : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
              }`}
            >
              Smart Enquiry &amp; WhatsApp
            </button>
          </div>
        </div>

        {activeTab === 'calendar' ? (
          <div className="space-y-8">
            {/* Unified Filter Bar */}
            <div className="rounded-2xl border border-[#221F1D]/12 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="filter-delivery" className="block text-xs font-semibold text-[#221F1D]/70 mb-1.5">
                  Delivery Mode
                </label>
                <select
                  id="filter-delivery"
                  value={delivery}
                  onChange={(e) => setBookingFilters({ delivery: e.target.value as 'ALL' | DeliveryMode })}
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3 py-2 text-sm"
                >
                  <option value="ALL">All (Online + Mumbai Studio)</option>
                  <option value="ONLINE_LIVE">Online Live (Browser)</option>
                  <option value="OFFLINE_STUDIO">In-Studio (Mumbai)</option>
                </select>
              </div>

              <div>
                <label htmlFor="filter-pillar" className="block text-xs font-semibold text-[#221F1D]/70 mb-1.5">
                  Pillar
                </label>
                <select
                  id="filter-pillar"
                  value={pillar}
                  onChange={(e) => setBookingFilters({ pillar: e.target.value as 'ALL' | PillarId })}
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3 py-2 text-sm"
                >
                  <option value="ALL">All Pillars (HEAL · BUILD · PLAY)</option>
                  <option value="HEAL">01. HEAL (CALM)</option>
                  <option value="BUILD">02. BUILD (FLOW / POWER)</option>
                  <option value="PLAY">03. PLAY (PLAY)</option>
                </select>
              </div>

              <div>
                <label htmlFor="filter-format" className="block text-xs font-semibold text-[#221F1D]/70 mb-1.5">
                  Format
                </label>
                <select
                  id="filter-format"
                  value={format}
                  onChange={(e) => setBookingFilters({ format: e.target.value as 'ALL' | ServiceFormat })}
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3 py-2 text-sm"
                >
                  <option value="ALL">All Formats</option>
                  <option value="TRIAL">Trial Session</option>
                  <option value="PERSONAL_1ON1">Personal Yoga (1-on-1)</option>
                  <option value="GROUP">Group Yoga Batch</option>
                  <option value="FUN_FITNESS">Fun Yoga for Fitness</option>
                </select>
              </div>

              <div>
                <label htmlFor="filter-coach" className="block text-xs font-semibold text-[#221F1D]/70 mb-1.5">
                  Coach
                </label>
                <select
                  id="filter-coach"
                  value={coach}
                  onChange={(e) => setBookingFilters({ coach: e.target.value })}
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3 py-2 text-sm"
                >
                  <option value="ALL">All Verified Coaches</option>
                  {COACHES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Slot List */}
            {visibleSlots.length === 0 ? (
              <div className="rounded-2xl border border-[#221F1D]/12 bg-white p-10 text-center space-y-3">
                <p className="font-display text-xl font-bold">No sessions match these filters</p>
                <p className="text-sm text-[#221F1D]/70">
                  Reset one of the filters or send a custom Personal 1-on-1 / batch request.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setBookingFilters({ delivery: 'ALL', pillar: 'ALL', format: 'ALL', coach: 'ALL' })
                  }
                  className="px-4 py-2 rounded-lg bg-[#221F1D] text-[#FAF6F0] text-xs font-semibold cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleSlots.map((slot) => {
                  const remaining = Math.max(0, slot.capacity - slot.bookedCount);
                  const isFull = remaining === 0;
                  const modeSpec = STUDIO_MODES[slot.ambientPreset];

                  return (
                    <article
                      key={slot.id}
                      data-testid={`slot-card-${slot.id}`}
                      className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 font-data text-xs text-[#221F1D]/65">
                          <span className="font-bold text-[#221F1D]">
                            {slot.dateIso} · {slot.startTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{slot.durationMinutes} min</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#E85D3F]">{modeSpec.code}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#3D6B52]">
                            {slot.deliveryMode === 'ONLINE_LIVE' ? (
                              <Video className="w-3.5 h-3.5" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5" />
                            )}
                            {formatDeliveryLabel(slot.deliveryMode)}
                          </span>
                        </div>

                        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#221F1D]">
                          {slot.trackName}
                        </h2>

                        <p className="text-sm text-[#221F1D]/75">
                          Coach {slot.coachName} · {slot.studioZone}
                          {slot.deliveryMode === 'ONLINE_LIVE' && slot.incognitoCameraAllowed
                            ? ' · Instructor-Only Camera Enabled'
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-5 shrink-0">
                        <div className="text-left lg:text-right">
                          <p className="font-data text-lg font-bold text-[#221F1D]">
                            ₹{slot.priceInr.toLocaleString('en-IN')}
                          </p>
                          <p
                            className={`font-data text-xs font-bold ${
                              isFull
                                ? 'text-[#E85D3F]'
                                : remaining <= 2
                                  ? 'text-[#B5650D]'
                                  : 'text-[#3D6B52]'
                            }`}
                          >
                            {isFull
                              ? `Full · ${slot.waitlistCount} on FIFO waitlist`
                              : `${remaining} of ${slot.capacity} ${
                                  slot.deliveryMode === 'ONLINE_LIVE' ? 'screens' : 'mats'
                                } open`}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openCheckoutModal(slot)}
                          className={`px-5 py-3 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            isFull
                              ? 'bg-[#221F1D] text-[#FAF6F0] hover:bg-[#3a3532]'
                              : 'bg-[#E85D3F] text-[#FAF6F0] hover:bg-[#d55134]'
                          }`}
                        >
                          {isFull ? 'Join FIFO Waitlist' : 'Lock Seat & Book'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Smart Enquiry & WhatsApp Quick Chat */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleEnquirySubmit}
              className="lg:col-span-7 rounded-2xl border border-[#221F1D]/12 bg-white p-7 sm:p-8 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold">Smart Enquiry Desk</h2>
              <p className="text-sm text-[#221F1D]/75">
                Use this for Injury-Aware pre-session consultations, Personal 1-on-1 scheduling, Online Custom Batches, or Corporate Mumbai/Virtual wellness.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="enq-name" className="block text-xs font-semibold mb-1">Full Name</label>
                  <input
                    id="enq-name"
                    required
                    value={enqName}
                    onChange={(e) => setEnqName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="enq-email" className="block text-xs font-semibold mb-1">Email</label>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    value={enqEmail}
                    onChange={(e) => setEnqEmail(e.target.value)}
                    placeholder="you@company.in"
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="enq-phone" className="block text-xs font-semibold mb-1">Phone / WhatsApp</label>
                  <input
                    id="enq-phone"
                    value={enqPhone}
                    onChange={(e) => setEnqPhone(e.target.value)}
                    placeholder="+91 98200 00000"
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="enq-cat" className="block text-xs font-semibold mb-1">Category</label>
                  <select
                    id="enq-cat"
                    value={enqCategory}
                    onChange={(e) => setEnqCategory(e.target.value as EnquiryRecord['category'])}
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3 py-2.5 text-sm"
                  >
                    <option value="INJURY_AWARE">Injury-Aware Consult</option>
                    <option value="PERSONAL_1ON1">Personal 1-on-1</option>
                    <option value="ONLINE_CUSTOM_BATCH">Online Custom Batch</option>
                    <option value="CORPORATE">Corporate Yoga</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="enq-pref" className="block text-xs font-semibold mb-1">Delivery</label>
                  <select
                    id="enq-pref"
                    value={enqDelivery}
                    onChange={(e) =>
                      setEnqDelivery(e.target.value as EnquiryRecord['deliveryPreference'])
                    }
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3 py-2.5 text-sm"
                  >
                    <option value="HYBRID">Hybrid (Studio + Online)</option>
                    <option value="OFFLINE_STUDIO">In-Studio (Mumbai)</option>
                    <option value="ONLINE_LIVE">Online Live</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="enq-msg" className="block text-xs font-semibold mb-1">How can our coaches help?</label>
                <textarea
                  id="enq-msg"
                  rows={4}
                  required
                  value={enqMessage}
                  onChange={(e) => setEnqMessage(e.target.value)}
                  placeholder="Share preferred timings, group size, or movement goals (do not include sensitive clinical diagnoses here)."
                  className="w-full rounded-lg border border-[#221F1D]/20 bg-[#FAF6F0] px-3.5 py-2.5 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#221F1D]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enqConsent}
                  onChange={(e) => setEnqConsent(e.target.checked)}
                  className="mt-0.5 accent-[#E85D3F]"
                />
                <span>
                  I explicitly consent under the India DPDP Act to Soréa contacting me regarding this enquiry.
                </span>
              </label>

              {enqStatus && (
                <p
                  role="status"
                  className={`text-xs rounded-lg p-3 ${
                    enqStatus.ok
                      ? 'bg-[#3D6B52]/15 text-[#244634]'
                      : 'bg-[#E85D3F]/15 text-[#9a2e19]'
                  }`}
                >
                  {enqStatus.msg}
                </p>
              )}

              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] cursor-pointer"
              >
                Send Enquiry
              </button>
            </form>

            <div className="lg:col-span-5 rounded-2xl bg-[#221F1D] text-[#FAF6F0] p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="font-data text-xs text-[#8CC9A7]">Official WhatsApp Concierge</p>
                <h2 className="font-display text-2xl font-bold">Prefer a 60-second WhatsApp chat?</h2>
                <p className="text-sm text-[#FAF6F0]/75 leading-relaxed">
                  Reach our Bandra West front desk directly for quick trial recommendations, corporate rate cards, or help choosing between CALM, FLOW, POWER, and PLAY.
                </p>
                <div className="pt-2 space-y-1.5 font-data text-xs text-[#FAF6F0]/70">
                  <p>Studio Hours: Mon–Sun · 06:30 AM – 09:30 PM IST</p>
                  <p>Location: Pali Hill Link, Bandra West, Mumbai 400050</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#181513] border border-[#3D6B52]/40 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#8CC9A7]">
                  <MessageCircle className="w-4 h-4" />
                  <span>Privacy-First WhatsApp Rule</span>
                </div>
                <p className="text-xs text-[#FAF6F0]/70 leading-relaxed">
                  For your privacy under the India DPDP Act, Soréa never prints injury or health notes in WhatsApp alerts or email confirmations.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ATOMIC SEAT LOCKING CHECKOUT MODAL */}
      {selectedSlot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="max-w-xl w-full rounded-2xl bg-[#FAF6F0] text-[#221F1D] border border-[#221F1D]/15 p-6 sm:p-8 space-y-5 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-data text-xs text-[#3D6B52]">
                  {selectedSlot.bookedCount < selectedSlot.capacity
                    ? '5-Minute Atomic Seat Hold'
                    : 'Automatic FIFO Waitlist Queue'}
                </p>
                <h2 id="booking-modal-title" className="font-display text-2xl font-bold mt-0.5">
                  {selectedSlot.trackName}
                </h2>
                <p className="font-data text-xs text-[#221F1D]/65 mt-1">
                  {selectedSlot.dateIso} · {selectedSlot.startTime} · {formatDeliveryLabel(selectedSlot.deliveryMode)} · Coach {selectedSlot.coachName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close booking dialog"
                onClick={() => setSelectedSlot(null)}
                className="p-2 rounded-lg hover:bg-[#221F1D]/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedBooking ? (
              <div className="space-y-5 pt-2">
                <div className="rounded-xl bg-[#3D6B52]/12 border border-[#3D6B52]/35 p-5 space-y-2">
                  <p className="font-data text-xs font-bold text-[#3D6B52]">
                    {confirmedBooking.status === 'CONFIRMED'
                      ? 'BOOKING CONFIRMED'
                      : `WAITLISTED — POSITION #${confirmedBooking.waitlistPosition}`}
                  </p>
                  <p className="font-display text-lg font-bold text-[#221F1D]">
                    {confirmedBooking.status === 'CONFIRMED'
                      ? 'Your spot is locked.'
                      : 'You are in the FIFO waitlist queue.'}
                  </p>
                  <p className="text-xs text-[#221F1D]/75 leading-relaxed">
                    {confirmedBooking.deliveryMode === 'ONLINE_LIVE'
                      ? `Unique Live Room provisioned (${confirmedBooking.videoRoomId}). One-tap join opens inside your Account portal.`
                      : 'Arrive 10 minutes early at our Bandra West loft. Cork mat & towel are ready for you.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  {confirmedBooking.deliveryMode === 'ONLINE_LIVE' &&
                    confirmedBooking.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => {
                          const id = confirmedBooking.id;
                          setSelectedSlot(null);
                          navigate(`/live/${id}`);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#3D6B52] text-[#FAF6F0] text-sm font-semibold cursor-pointer"
                      >
                        Enter Live Online Room
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlot(null);
                      navigate('/account');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#221F1D] text-[#FAF6F0] text-sm font-semibold cursor-pointer"
                  >
                    View in Account Portal
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="space-y-4">
                {/* HEAL Non-Medical Safety Positioning & Clearance */}
                {selectedTrack?.isHealTrack && (
                  <div className="rounded-xl bg-[#3D6B52]/10 border border-[#3D6B52]/30 p-4 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-[#221F1D]/85">
                      <ShieldAlert className="w-4 h-4 text-[#3D6B52] shrink-0 mt-0.5" />
                      <p>
                        <span className="font-semibold">HEAL Non-Medical Positioning: </span>
                        {selectedTrack.safetyRule}
                      </p>
                    </div>

                    {selectedTrack.requiresMedicalClearancePrompt && (
                      <div className="space-y-2 pt-1 border-t border-[#3D6B52]/20">
                        <label className="flex items-start gap-2 text-xs font-medium text-[#221F1D] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={healClearance}
                            onChange={(e) => setHealClearance(e.target.checked)}
                            className="mt-0.5 accent-[#3D6B52]"
                          />
                          <span>
                            I confirm this session is general wellness adapted movement (not medical rehabilitation) and I have doctor/physio clearance for any active injury.
                          </span>
                        </label>
                        <label className="flex items-start gap-2 text-xs text-[#221F1D]/80 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={consultationReq}
                            onChange={(e) => setConsultationReq(e.target.checked)}
                            className="mt-0.5 accent-[#3D6B52]"
                          />
                          <span>Request optional 5-minute pre-session coach consultation (free)</span>
                        </label>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="bk-name" className="block text-xs font-semibold mb-1">Full Name</label>
                    <input
                      id="bk-name"
                      required
                      value={custName}
                      onChange={(e) => setCustName(e.target.value)}
                      className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-email" className="block text-xs font-semibold mb-1">Email</label>
                    <input
                      id="bk-email"
                      type="email"
                      required
                      value={custEmail}
                      onChange={(e) => setCustEmail(e.target.value)}
                      className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-1.5">
                  <label htmlFor="bk-pay" className="block text-xs font-semibold">
                    Payment Method (Active Balance: {account.remainingCredits} credits · {account.activePackScope.replace(/_/g, ' ')})
                  </label>
                  <select
                    id="bk-pay"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as BookingRecord['paymentMethod'])
                    }
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="PACK_CREDIT">Use 1 Pack Credit ({account.remainingCredits} remaining)</option>
                    <option value="RAZORPAY_UPI">Razorpay UPI — ₹{selectedSlot.priceInr}</option>
                    <option value="RAZORPAY_CARD">Razorpay Card / Netbanking — ₹{selectedSlot.priceInr}</option>
                    <option value="TRIAL_PASS">Trial Pass Checkout — ₹{selectedSlot.priceInr}</option>
                  </select>
                </div>

                {/* Online Incognito Default */}
                {selectedSlot.deliveryMode === 'ONLINE_LIVE' && (
                  <label className="flex items-start gap-2.5 text-xs text-[#221F1D]/85 bg-white p-3 rounded-lg border border-[#221F1D]/12 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={incognitoDefault}
                      onChange={(e) => setIncognitoDefault(e.target.checked)}
                      className="mt-0.5 accent-[#3D6B52]"
                    />
                    <span>
                      <strong>Enable Instructor-Only Camera (Incognito) by default</strong> — hide my camera from other students while staying visible to Coach {selectedSlot.coachName}.
                    </span>
                  </label>
                )}

                {/* Optional Encrypted Safety Note (AES-256-GCM isolated vault) */}
                <div>
                  <label htmlFor="bk-safety-note" className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                    <Lock className="w-3.5 h-3.5 text-[#3D6B52]" />
                    <span>Optional Private Safety Note (AES-256-GCM encrypted · Coach only)</span>
                  </label>
                  <input
                    id="bk-safety-note"
                    value={safetyNoteText}
                    onChange={(e) => setSafetyNoteText(e.target.value)}
                    placeholder="e.g. Mild right wrist stiffness — never shown in host tables or WhatsApp"
                    className="w-full rounded-lg border border-[#221F1D]/20 bg-white px-3 py-2 text-xs"
                  />
                </div>

                {/* Mandatory Unchecked India DPDP Consent */}
                <label className="flex items-start gap-2.5 text-xs text-[#221F1D]/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dpdpConsent}
                    onChange={(e) => setDpdpConsent(e.target.checked)}
                    className="mt-0.5 accent-[#E85D3F]"
                  />
                  <span>
                    I accept Soréa’s 6-hour cancellation policy and explicitly consent under the India DPDP Act to booking processing.
                  </span>
                </label>

                {bookingError && (
                  <p role="alert" className="text-xs rounded-lg p-3 bg-[#E85D3F]/15 text-[#9a2e19] border border-[#E85D3F]/30">
                    {bookingError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSlot(null)}
                    className="px-4 py-2.5 rounded-xl border border-[#221F1D]/20 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-sm font-semibold hover:bg-[#d55134] cursor-pointer"
                  >
                    {selectedSlot.bookedCount < selectedSlot.capacity
                      ? 'Confirm & Lock Seat'
                      : 'Join FIFO Waitlist'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
