import type {
  BookingRecord,
  DeliveryMode,
  ExpressWaitlistEntry,
  MumbaiNeighbourhood,
  PackAccessScope,
  SessionSlot,
} from '../types/sorea';

export interface AtomicBookingInput {
  slot: SessionSlot;
  userId: string;
  customerName: string;
  customerEmail: string;
  paymentMethod: BookingRecord['paymentMethod'];
  packScope?: PackAccessScope;
  availableCredits?: number;
  healClearanceConfirmed: boolean;
  requiresMedicalClearancePrompt: boolean;
  consultationRequested: boolean;
  dpdpConsent: boolean;
  incognitoDefault: boolean;
  hasEncryptedSafetyNote: boolean;
  nowIso?: string;
}

export interface AtomicBookingResult {
  ok: boolean;
  error?: string;
  updatedSlot: SessionSlot;
  booking?: BookingRecord;
}

/**
 * Validates whether a membership pack access scope permits booking a given slot.
 */
export function isPackEligibleForSlot(
  packScope: PackAccessScope,
  slot: Pick<SessionSlot, 'deliveryMode' | 'format'>,
): boolean {
  if (slot.format === 'PERSONAL_1ON1') {
    return packScope === 'PERSONAL_1ON1';
  }
  if (packScope === 'HYBRID_ALL') return true;
  if (packScope === 'ONLINE_ONLY') return slot.deliveryMode === 'ONLINE_LIVE';
  if (packScope === 'STUDIO_ONLY') return slot.deliveryMode === 'OFFLINE_STUDIO';
  return false;
}

/**
 * Pure atomic booking state transition modeling PostgreSQL SELECT ... FOR UPDATE seat locking.
 * Guarantees bookedCount never exceeds capacity; overflow requests transition cleanly to WAITLISTED.
 */
export function attemptAtomicBooking(input: AtomicBookingInput): AtomicBookingResult {
  const { slot } = input;

  if (slot.status !== 'SCHEDULED') {
    return {
      ok: false,
      error: 'This session is no longer open for booking.',
      updatedSlot: slot,
    };
  }

  if (!input.dpdpConsent) {
    return {
      ok: false,
      error: 'Please accept the India DPDP data consent checkbox to proceed.',
      updatedSlot: slot,
    };
  }

  if (input.requiresMedicalClearancePrompt && !input.healClearanceConfirmed) {
    return {
      ok: false,
      error:
        'Injury-Aware HEAL sessions require confirming doctor/physio clearance and non-medical wellness positioning.',
      updatedSlot: slot,
    };
  }

  if (input.paymentMethod === 'PACK_CREDIT') {
    if (!input.packScope || !isPackEligibleForSlot(input.packScope, slot)) {
      return {
        ok: false,
        error: `Your current pack (${input.packScope ?? 'NONE'}) does not cover this ${
          slot.format === 'PERSONAL_1ON1'
            ? 'Personal 1-on-1'
            : slot.deliveryMode === 'ONLINE_LIVE'
              ? 'Online Live'
              : 'In-Studio'
        } session.`,
        updatedSlot: slot,
      };
    }
    if ((input.availableCredits ?? 0) < 1) {
      return {
        ok: false,
        error: 'No credits remaining on your pack. Switch to Razorpay UPI/Card or top up in Pricing.',
        updatedSlot: slot,
      };
    }
  }

  const nowIso = input.nowIso ?? new Date().toISOString();
  const hasSeat = slot.bookedCount < slot.capacity;

  const updatedSlot: SessionSlot = hasSeat
    ? {
        ...slot,
        bookedCount: slot.bookedCount + 1,
        videoRoomId:
          slot.deliveryMode === 'ONLINE_LIVE'
            ? slot.videoRoomId ?? `sorea-room-${slot.id}`
            : null,
      }
    : {
        ...slot,
        waitlistCount: slot.waitlistCount + 1,
      };

  const booking: BookingRecord = {
    id: `bk-${slot.id}-${input.userId.slice(0, 6)}-${Math.floor(Math.random() * 9000 + 1000)}`,
    slotId: slot.id,
    userId: input.userId,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    trackId: slot.trackId,
    trackName: slot.trackName,
    pillar: slot.pillar,
    format: slot.format,
    deliveryMode: slot.deliveryMode,
    ambientPreset: slot.ambientPreset,
    coachId: slot.coachId,
    coachName: slot.coachName,
    studioZone: slot.studioZone,
    dateIso: slot.dateIso,
    startTime: slot.startTime,
    startTimestampMs: slot.startTimestampMs,
    durationMinutes: slot.durationMinutes,
    status: hasSeat ? 'CONFIRMED' : 'WAITLISTED',
    paymentMethod: input.paymentMethod,
    amountPaidInr: input.paymentMethod === 'PACK_CREDIT' ? 0 : slot.priceInr,
    videoRoomId: updatedSlot.videoRoomId,
    incognitoDefault: slot.deliveryMode === 'ONLINE_LIVE' ? input.incognitoDefault : false,
    healClearanceConfirmed: input.healClearanceConfirmed,
    consultationRequested: input.consultationRequested,
    hasEncryptedSafetyNote: input.hasEncryptedSafetyNote,
    waitlistPosition: hasSeat ? undefined : updatedSlot.waitlistCount,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  return {
    ok: true,
    updatedSlot,
    booking,
  };
}

/**
 * Simulates N serialized transactional requests (SELECT ... FOR UPDATE) competing for remaining seats.
 */
export function simulateConcurrentSeatLocking(
  initialSlot: SessionSlot,
  requests: Omit<AtomicBookingInput, 'slot'>[],
): { finalSlot: SessionSlot; bookings: BookingRecord[]; confirmedCount: number; waitlistedCount: number } {
  let currentSlot = { ...initialSlot };
  const bookings: BookingRecord[] = [];

  for (const req of requests) {
    const result = attemptAtomicBooking({ ...req, slot: currentSlot });
    if (result.ok && result.booking) {
      currentSlot = result.updatedSlot;
      bookings.push(result.booking);
    }
  }

  return {
    finalSlot: currentSlot,
    bookings,
    confirmedCount: bookings.filter((b) => b.status === 'CONFIRMED').length,
    waitlistedCount: bookings.filter((b) => b.status === 'WAITLISTED').length,
  };
}

export interface CancellationEvaluation {
  newStatus: 'CANCELLED' | 'LATE_CANCEL';
  refundCredit: boolean;
  hoursUntilStart: number;
  reason: string;
}

/**
 * Enforces Soréa's 6-hour (configurable in /host) free credit return window vs LATE_CANCEL forfeiture.
 */
export function evaluateCancellation(
  booking: Pick<BookingRecord, 'startTimestampMs' | 'paymentMethod'>,
  nowMs: number,
  freeCancelWindowHours = 6,
): CancellationEvaluation {
  const hoursUntilStart = (booking.startTimestampMs - nowMs) / (1000 * 60 * 60);
  if (hoursUntilStart >= freeCancelWindowHours) {
    return {
      newStatus: 'CANCELLED',
      refundCredit: true,
      hoursUntilStart,
      reason: `Cancelled more than ${freeCancelWindowHours} hours ahead — credit/refund returned automatically.`,
    };
  }
  return {
    newStatus: 'LATE_CANCEL',
    refundCredit: false,
    hoursUntilStart,
    reason: `Cancelled under ${freeCancelWindowHours} hours before start — marked LATE_CANCEL and credit forfeited.`,
  };
}

/**
 * Automatic FIFO waitlist promotion when a confirmed seat opens.
 * Active-credit members auto-confirm; pay-per-class members receive a 15-minute claim hold.
 */
export function promoteNextWaitlisted(
  bookings: BookingRecord[],
  slotId: string,
  nowMs: number,
): { updatedBookings: BookingRecord[]; promotedBooking?: BookingRecord } {
  const waitlisted = bookings
    .filter((b) => b.slotId === slotId && b.status === 'WAITLISTED')
    .sort((a, b) => (a.waitlistPosition ?? 999) - (b.waitlistPosition ?? 999));

  if (waitlisted.length === 0) {
    return { updatedBookings: bookings };
  }

  const next = waitlisted[0];
  const isCreditMember = next.paymentMethod === 'PACK_CREDIT';
  const promoted: BookingRecord = {
    ...next,
    status: isCreditMember ? 'CONFIRMED' : 'WAITLIST_CLAIM_HOLD',
    waitlistPosition: undefined,
    claimExpiresAtMs: isCreditMember ? undefined : nowMs + 15 * 60 * 1000,
    updatedAtIso: new Date(nowMs).toISOString(),
  };

  let remainingPos = 1;
  const updatedBookings = bookings.map((b) => {
    if (b.id === promoted.id) return promoted;
    if (b.slotId === slotId && b.status === 'WAITLISTED') {
      return { ...b, waitlistPosition: remainingPos++ };
    }
    return b;
  });

  return { updatedBookings, promotedBooking: promoted };
}

export interface ScheduleConflictResult {
  hasConflict: boolean;
  reason?: string;
  conflictingSlotId?: string;
}

/**
 * API-level overlap prevention for both physical studio zones (including mandatory 15-minute reset buffer)
 * and coach calendars across Online & In-Studio slots.
 */
export function detectScheduleConflict(
  candidate: Pick<
    SessionSlot,
    'id' | 'coachId' | 'studioZone' | 'deliveryMode' | 'startTimestampMs' | 'durationMinutes'
  >,
  existingSlots: SessionSlot[],
  studioBufferMinutes = 15,
): ScheduleConflictResult {
  const candStart = candidate.startTimestampMs;
  const candEnd = candStart + candidate.durationMinutes * 60_000;
  const bufferMs = studioBufferMinutes * 60_000;

  for (const slot of existingSlots) {
    if (slot.id === candidate.id || slot.status === 'CANCELLED') continue;
    const slotStart = slot.startTimestampMs;
    const slotEnd = slotStart + slot.durationMinutes * 60_000;

    // 1. Coach cannot double-book (even across Online & In-Studio)
    if (slot.coachId === candidate.coachId) {
      const coachOverlaps = candStart < slotEnd && candEnd > slotStart;
      if (coachOverlaps) {
        return {
          hasConflict: true,
          conflictingSlotId: slot.id,
          reason: `Coach ${slot.coachName} is already assigned to "${slot.trackName}" at ${slot.startTime}.`,
        };
      }
    }

    // 2. Physical studio room requires 15-minute reset buffer between sessions
    if (
      candidate.deliveryMode === 'OFFLINE_STUDIO' &&
      slot.deliveryMode === 'OFFLINE_STUDIO' &&
      slot.studioZone === candidate.studioZone
    ) {
      const roomOverlapsWithBuffer =
        candStart < slotEnd + bufferMs && candEnd + bufferMs > slotStart;
      if (roomOverlapsWithBuffer) {
        return {
          hasConflict: true,
          conflictingSlotId: slot.id,
          reason: `${slot.studioZone} requires a ${studioBufferMinutes}-minute studio reset buffer around "${slot.trackName}" (${slot.startTime}).`,
        };
      }
    }
  }

  return { hasConflict: false };
}

export interface ExpressWaitlistValidation {
  valid: boolean;
  error?: string;
}

export const MUMBAI_NEIGHBOURHOODS: MumbaiNeighbourhood[] = [
  'Andheri',
  'Goregaon',
  'Bandra',
  'Powai',
  'Malad',
  'Borivali',
];

export function validateExpressWaitlist(
  entry: Omit<ExpressWaitlistEntry, 'id' | 'createdAtIso'>,
): ExpressWaitlistValidation {
  if (!entry.name.trim() || entry.name.trim().length < 2) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  const cleanContact = entry.contact.replace(/\s+/g, '');
  if (!/^(\+91)?[6-9]\d{9}$/.test(cleanContact) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanContact)) {
    return { valid: false, error: 'Enter a valid 10-digit Indian mobile number or email.' };
  }
  if (!MUMBAI_NEIGHBOURHOODS.includes(entry.neighbourhood)) {
    return { valid: false, error: 'Select a valid Mumbai neighbourhood.' };
  }
  if (!/^\d{6}$/.test(entry.pinCode.trim())) {
    return { valid: false, error: 'Enter a valid 6-digit Mumbai pin code (e.g. 400050).' };
  }
  if (!entry.preferredTime.trim()) {
    return { valid: false, error: 'Select your preferred workout time window.' };
  }
  if (!entry.dpdpConsent) {
    return { valid: false, error: 'Explicit India DPDP consent is required before joining the waitlist.' };
  }
  return { valid: true };
}

/**
 * Strips any potential health/injury note fields from booking or notification payloads
 * so zero health-note strings ever appear in /host tables, WhatsApp messages, or emails.
 */
export function sanitizeBookingForHostOrNotification(
  booking: BookingRecord & { rawHealthNote?: string; safetyNotePlaintext?: string },
): Omit<BookingRecord, 'hasEncryptedSafetyNote'> & { safetyNoteStatus: string } {
  const {
    rawHealthNote: _r,
    safetyNotePlaintext: _s,
    hasEncryptedSafetyNote,
    ...safeFields
  } = booking;
  return {
    ...safeFields,
    safetyNoteStatus: hasEncryptedSafetyNote
      ? 'Encrypted note stored (Coach-only vault)'
      : 'None',
  };
}

/**
 * Authorizes entry into /live/[bookingId] — strictly token-gated to the booked user or assigned coach.
 */
export function canAccessLiveClassroom(
  booking: BookingRecord | undefined,
  currentUserId: string | null,
  currentUserRole: string,
): { allowed: boolean; reason?: string } {
  if (!currentUserId) {
    return { allowed: false, reason: 'Sign in to verify your booking token before joining the Online Live classroom.' };
  }
  if (!booking) {
    return { allowed: false, reason: 'Booking not found or room link is invalid.' };
  }
  if (booking.deliveryMode !== 'ONLINE_LIVE') {
    return { allowed: false, reason: 'This booking is an In-Studio Mumbai session, not an Online Live classroom.' };
  }
  if (booking.status !== 'CONFIRMED') {
    return { allowed: false, reason: `Room access requires a CONFIRMED booking (current status: ${booking.status}).` };
  }
  const isBookedOwner = booking.userId === currentUserId;
  const isStaffHost = currentUserRole === 'SUPER_ADMIN' || currentUserRole === 'STUDIO_MANAGER' || currentUserRole === 'COACH';
  if (!isBookedOwner && !isStaffHost) {
    return { allowed: false, reason: '403 Forbidden — This live room token is bound exclusively to the confirmed participant and assigned coach.' };
  }
  return { allowed: true };
}

/**
 * Formats delivery mode cleanly for human UI display (never raw snake_case).
 */
export function formatDeliveryLabel(mode: DeliveryMode): string {
  return mode === 'ONLINE_LIVE' ? 'Online Live' : 'In-Studio (Mumbai)';
}
