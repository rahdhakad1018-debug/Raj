import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attemptAtomicBooking,
  canAccessLiveClassroom,
  detectScheduleConflict,
  evaluateCancellation,
  isPackEligibleForSlot,
  promoteNextWaitlisted,
  sanitizeBookingForHostOrNotification,
  simulateConcurrentSeatLocking,
  validateExpressWaitlist,
} from './bookingEngine';
import { createInitialSessionSlots } from '../data/soreaCatalog';

test('Booking Concurrency Gate: 5 simultaneous requests for final 1 seat -> 1 CONFIRMED + 4 WAITLISTED', () => {
  const slots = createInitialSessionSlots();
  const oneSeatLeftSlot = {
    ...slots[1], // Online Power slot with 17/18 booked
    capacity: 18,
    bookedCount: 17,
    waitlistCount: 0,
  };

  const requests = [1, 2, 3, 4, 5].map((idx) => ({
    userId: `user-concurrent-${idx}`,
    customerName: `Guest ${idx}`,
    customerEmail: `guest${idx}@example.in`,
    paymentMethod: 'RAZORPAY_UPI' as const,
    healClearanceConfirmed: false,
    requiresMedicalClearancePrompt: false,
    consultationRequested: false,
    dpdpConsent: true,
    incognitoDefault: true,
    hasEncryptedSafetyNote: false,
  }));

  const outcome = simulateConcurrentSeatLocking(oneSeatLeftSlot, requests);
  assert.equal(outcome.confirmedCount, 1);
  assert.equal(outcome.waitlistedCount, 4);
  assert.equal(outcome.finalSlot.bookedCount, 18);
  assert.equal(outcome.finalSlot.waitlistCount, 4);
});

test('HEAL Injury-Aware track enforces doctor/physio clearance and DPDP consent', () => {
  const slots = createInitialSessionSlots();
  const healSlot = slots[0];

  const missingConsent = attemptAtomicBooking({
    slot: healSlot,
    userId: 'u-1',
    customerName: 'Asha',
    customerEmail: 'asha@example.in',
    paymentMethod: 'RAZORPAY_UPI',
    healClearanceConfirmed: true,
    requiresMedicalClearancePrompt: true,
    consultationRequested: true,
    dpdpConsent: false,
    incognitoDefault: false,
    hasEncryptedSafetyNote: false,
  });
  assert.equal(missingConsent.ok, false);

  const missingClearance = attemptAtomicBooking({
    slot: healSlot,
    userId: 'u-1',
    customerName: 'Asha',
    customerEmail: 'asha@example.in',
    paymentMethod: 'RAZORPAY_UPI',
    healClearanceConfirmed: false,
    requiresMedicalClearancePrompt: true,
    consultationRequested: false,
    dpdpConsent: true,
    incognitoDefault: false,
    hasEncryptedSafetyNote: false,
  });
  assert.equal(missingClearance.ok, false);

  const valid = attemptAtomicBooking({
    slot: healSlot,
    userId: 'u-1',
    customerName: 'Asha',
    customerEmail: 'asha@example.in',
    paymentMethod: 'RAZORPAY_UPI',
    healClearanceConfirmed: true,
    requiresMedicalClearancePrompt: true,
    consultationRequested: true,
    dpdpConsent: true,
    incognitoDefault: false,
    hasEncryptedSafetyNote: true,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.booking?.status, 'CONFIRMED');
});

test('Cancellation 6-hour rule refunds credit >= 6h ahead and marks LATE_CANCEL under 6h', () => {
  const startMs = Date.UTC(2026, 11, 20, 18, 0, 0);
  const sevenHoursPrior = startMs - 7 * 60 * 60 * 1000;
  const twoHoursPrior = startMs - 2 * 60 * 60 * 1000;

  const freeCancel = evaluateCancellation(
    { startTimestampMs: startMs, paymentMethod: 'PACK_CREDIT' },
    sevenHoursPrior,
    6,
  );
  assert.equal(freeCancel.newStatus, 'CANCELLED');
  assert.equal(freeCancel.refundCredit, true);

  const lateCancel = evaluateCancellation(
    { startTimestampMs: startMs, paymentMethod: 'PACK_CREDIT' },
    twoHoursPrior,
    6,
  );
  assert.equal(lateCancel.newStatus, 'LATE_CANCEL');
  assert.equal(lateCancel.refundCredit, false);
});

test('FIFO Waitlist Promotion confirms credit members immediately and creates 15-min claim hold for pay-per-class', () => {
  const slots = createInitialSessionSlots();
  const fullSlot = { ...slots[2], bookedCount: 12, capacity: 12, waitlistCount: 0 };

  const sim = simulateConcurrentSeatLocking(fullSlot, [
    {
      userId: 'u-credit',
      customerName: 'Credit Member',
      customerEmail: 'credit@example.in',
      paymentMethod: 'PACK_CREDIT',
      packScope: 'HYBRID_ALL',
      availableCredits: 4,
      healClearanceConfirmed: false,
      requiresMedicalClearancePrompt: false,
      consultationRequested: false,
      dpdpConsent: true,
      incognitoDefault: false,
      hasEncryptedSafetyNote: false,
    },
    {
      userId: 'u-upi',
      customerName: 'UPI Guest',
      customerEmail: 'upi@example.in',
      paymentMethod: 'RAZORPAY_UPI',
      healClearanceConfirmed: false,
      requiresMedicalClearancePrompt: false,
      consultationRequested: false,
      dpdpConsent: true,
      incognitoDefault: false,
      hasEncryptedSafetyNote: false,
    },
  ]);

  const nowMs = Date.UTC(2026, 11, 15, 10, 0, 0);
  const firstPromotion = promoteNextWaitlisted(sim.bookings, fullSlot.id, nowMs);
  assert.equal(firstPromotion.promotedBooking?.userId, 'u-credit');
  assert.equal(firstPromotion.promotedBooking?.status, 'CONFIRMED');

  const secondPromotion = promoteNextWaitlisted(firstPromotion.updatedBookings, fullSlot.id, nowMs);
  assert.equal(secondPromotion.promotedBooking?.userId, 'u-upi');
  assert.equal(secondPromotion.promotedBooking?.status, 'WAITLIST_CLAIM_HOLD');
  assert.equal(secondPromotion.promotedBooking?.claimExpiresAtMs, nowMs + 15 * 60 * 1000);
});

test('Schedule Manager blocks overlapping coach assignments and 15-minute physical studio buffer violations', () => {
  const slots = createInitialSessionSlots();
  const baseSlot = slots[0]; // 18:30, 55 mins -> ends 19:25, Studio A, coach-meera

  // 10 mins after end (19:35) violates 15-min studio reset buffer
  const bufferViolation = detectScheduleConflict(
    {
      id: 'new-slot-buffer',
      coachId: 'coach-kabir',
      studioZone: baseSlot.studioZone,
      deliveryMode: 'OFFLINE_STUDIO',
      startTimestampMs: baseSlot.startTimestampMs + 65 * 60_000,
      durationMinutes: 50,
    },
    slots,
    15,
  );
  assert.equal(bufferViolation.hasConflict, true);

  // Same coach assigned to Online Live at exact overlapping time
  const coachOverlap = detectScheduleConflict(
    {
      id: 'new-slot-coach',
      coachId: baseSlot.coachId,
      studioZone: 'Soréa Online Live Room',
      deliveryMode: 'ONLINE_LIVE',
      startTimestampMs: baseSlot.startTimestampMs + 15 * 60_000,
      durationMinutes: 45,
    },
    slots,
    15,
  );
  assert.equal(coachOverlap.hasConflict, true);

  // Valid slot 20 mins after end (19:45) with different coach
  const validSlot = detectScheduleConflict(
    {
      id: 'new-slot-valid',
      coachId: 'coach-kabir',
      studioZone: baseSlot.studioZone,
      deliveryMode: 'OFFLINE_STUDIO',
      startTimestampMs: baseSlot.startTimestampMs + 75 * 60_000,
      durationMinutes: 50,
    },
    slots,
    15,
  );
  assert.equal(validSlot.hasConflict, false);
});

test('Pack scope entitlement separates Online, Studio, Hybrid, and Personal 1-on-1 cleanly', () => {
  assert.equal(isPackEligibleForSlot('ONLINE_ONLY', { deliveryMode: 'ONLINE_LIVE', format: 'GROUP' }), true);
  assert.equal(isPackEligibleForSlot('ONLINE_ONLY', { deliveryMode: 'OFFLINE_STUDIO', format: 'GROUP' }), false);
  assert.equal(isPackEligibleForSlot('STUDIO_ONLY', { deliveryMode: 'OFFLINE_STUDIO', format: 'GROUP' }), true);
  assert.equal(isPackEligibleForSlot('HYBRID_ALL', { deliveryMode: 'ONLINE_LIVE', format: 'FUN_FITNESS' }), true);
  assert.equal(isPackEligibleForSlot('HYBRID_ALL', { deliveryMode: 'OFFLINE_STUDIO', format: 'PERSONAL_1ON1' }), false);
  assert.equal(isPackEligibleForSlot('PERSONAL_1ON1', { deliveryMode: 'ONLINE_LIVE', format: 'PERSONAL_1ON1' }), true);
});

test('Online Classroom Gate blocks unauthenticated or unbooked users and allows confirmed owner', () => {
  const slots = createInitialSessionSlots();
  const res = attemptAtomicBooking({
    slot: slots[1],
    userId: 'user-owner-99',
    customerName: 'Tara',
    customerEmail: 'tara@example.in',
    paymentMethod: 'RAZORPAY_UPI',
    healClearanceConfirmed: false,
    requiresMedicalClearancePrompt: false,
    consultationRequested: false,
    dpdpConsent: true,
    incognitoDefault: true,
    hasEncryptedSafetyNote: false,
  });

  assert.equal(canAccessLiveClassroom(res.booking, null, 'CUSTOMER').allowed, false);
  assert.equal(canAccessLiveClassroom(res.booking, 'stranger-uid', 'CUSTOMER').allowed, false);
  assert.equal(canAccessLiveClassroom(res.booking, 'user-owner-99', 'CUSTOMER').allowed, true);
  assert.equal(canAccessLiveClassroom(res.booking, 'coach-uid', 'COACH').allowed, true);
});

test('Privacy & DPDP Gate: strips health notes from host tables and validates Mumbai 6-digit pin codes', () => {
  const slots = createInitialSessionSlots();
  const res = attemptAtomicBooking({
    slot: slots[0],
    userId: 'u-sec',
    customerName: 'Dev',
    customerEmail: 'dev@example.in',
    paymentMethod: 'RAZORPAY_UPI',
    healClearanceConfirmed: true,
    requiresMedicalClearancePrompt: true,
    consultationRequested: false,
    dpdpConsent: true,
    incognitoDefault: false,
    hasEncryptedSafetyNote: true,
  });

  const sanitized = sanitizeBookingForHostOrNotification({
    ...res.booking!,
    rawHealthNote: 'ACL knee recovery note',
    safetyNotePlaintext: 'Avoid deep lotus',
  });
  assert.equal('rawHealthNote' in sanitized, false);
  assert.equal('safetyNotePlaintext' in sanitized, false);
  assert.equal(JSON.stringify(sanitized).includes('ACL'), false);

  assert.equal(
    validateExpressWaitlist({
      name: 'Maya',
      contact: '+919820112233',
      neighbourhood: 'Bandra',
      pinCode: '400050',
      preferredTime: '07:00 – 09:00 AM',
      dpdpConsent: true,
    }).valid,
    true,
  );
  assert.equal(
    validateExpressWaitlist({
      name: 'Maya',
      contact: '+919820112233',
      neighbourhood: 'Bandra',
      pinCode: '4000', // invalid 4-digit
      preferredTime: '07:00 – 09:00 AM',
      dpdpConsent: true,
    }).valid,
    false,
  );
});
