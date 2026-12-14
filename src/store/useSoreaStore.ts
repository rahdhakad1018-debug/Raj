import { create } from 'zustand';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  createInitialSessionSlots,
  INITIAL_COACH_APPLICATIONS,
  INITIAL_ENQUIRIES,
  INITIAL_EXPRESS_WAITLIST,
  INITIAL_STUDIO_CONTROLS,
  MEMBERSHIP_PACKS,
  YOGA_TRACKS,
} from '../data/soreaCatalog';
import {
  attemptAtomicBooking,
  detectScheduleConflict,
  evaluateCancellation,
  promoteNextWaitlisted,
  validateExpressWaitlist,
} from '../utils/bookingEngine';
import { encryptSafetyNote } from '../utils/cryptoVault';
import type {
  BookingRecord,
  CoachApplication,
  DeliveryMode,
  EncryptedSafetyNote,
  EnquiryRecord,
  EnquiryStatus,
  ExpressWaitlistEntry,
  MumbaiNeighbourhood,
  PackAccessScope,
  PillarId,
  ServiceFormat,
  SessionSlot,
  StaffRole,
  StudioControlsState,
  StudioModeId,
  UserAccountState,
} from '../types/sorea';

const GUEST_UID = 'guest-sorea-member';

function createInitialBookings(slots: SessionSlot[]): BookingRecord[] {
  const onlineSlot = slots.find((s) => s.id === 'slot-power-online-02') ?? slots[1];
  const studioSlot = slots.find((s) => s.id === 'slot-play-studio-04') ?? slots[3];
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'bk-live-demo-01',
      slotId: onlineSlot.id,
      userId: GUEST_UID,
      customerName: 'Guest Member',
      customerEmail: 'member@sorea.in',
      trackId: onlineSlot.trackId,
      trackName: onlineSlot.trackName,
      pillar: onlineSlot.pillar,
      format: onlineSlot.format,
      deliveryMode: 'ONLINE_LIVE',
      ambientPreset: onlineSlot.ambientPreset,
      coachId: onlineSlot.coachId,
      coachName: onlineSlot.coachName,
      studioZone: onlineSlot.studioZone,
      dateIso: onlineSlot.dateIso,
      startTime: onlineSlot.startTime,
      startTimestampMs: onlineSlot.startTimestampMs,
      durationMinutes: onlineSlot.durationMinutes,
      status: 'CONFIRMED',
      paymentMethod: 'PACK_CREDIT',
      amountPaidInr: 0,
      videoRoomId: onlineSlot.videoRoomId ?? 'sorea-room-power-02',
      incognitoDefault: true,
      healClearanceConfirmed: false,
      consultationRequested: false,
      hasEncryptedSafetyNote: false,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      id: 'bk-studio-demo-02',
      slotId: studioSlot.id,
      userId: GUEST_UID,
      customerName: 'Guest Member',
      customerEmail: 'member@sorea.in',
      trackId: studioSlot.trackId,
      trackName: studioSlot.trackName,
      pillar: studioSlot.pillar,
      format: studioSlot.format,
      deliveryMode: 'OFFLINE_STUDIO',
      ambientPreset: studioSlot.ambientPreset,
      coachId: studioSlot.coachId,
      coachName: studioSlot.coachName,
      studioZone: studioSlot.studioZone,
      dateIso: studioSlot.dateIso,
      startTime: studioSlot.startTime,
      startTimestampMs: studioSlot.startTimestampMs,
      durationMinutes: studioSlot.durationMinutes,
      status: 'CONFIRMED',
      paymentMethod: 'PACK_CREDIT',
      amountPaidInr: 0,
      videoRoomId: null,
      incognitoDefault: false,
      healClearanceConfirmed: false,
      consultationRequested: false,
      hasEncryptedSafetyNote: false,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
  ];
}

const initialSlots = createInitialSessionSlots();
const initialBookings = createInitialBookings(initialSlots);

const initialReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface SoreaStoreState {
  // 3D Ambient & Sensory Controls (read via getState() inside Three.js loop)
  activeMode: StudioModeId;
  activeDeliveryHero: DeliveryMode;
  portalView: 'STUDIO' | 'ONLINE';
  scrollProgress: number;
  reducedMotion: boolean;
  disable3D: boolean;

  // Navigation / Route Filters
  bookingFilterDelivery: 'ALL' | DeliveryMode;
  bookingFilterPillar: 'ALL' | PillarId;
  bookingFilterFormat: 'ALL' | ServiceFormat;
  bookingFilterCoach: string;

  // Auth & Member Profile
  authReady: boolean;
  account: UserAccountState;

  // Core Hybrid Domain Data
  slots: SessionSlot[];
  bookings: BookingRecord[];
  safetyNotes: EncryptedSafetyNote[];
  enquiries: EnquiryRecord[];
  expressWaitlist: ExpressWaitlistEntry[];
  coachApplications: CoachApplication[];
  studioControls: StudioControlsState;

  // Actions — 3D & Preferences
  setActiveMode: (mode: StudioModeId) => void;
  setActiveDeliveryHero: (delivery: DeliveryMode) => void;
  setPortalView: (view: 'STUDIO' | 'ONLINE') => void;
  setScrollProgress: (progress: number) => void;
  toggleDisable3D: () => void;
  toggleReducedMotion: () => void;

  // Actions — Booking Filters
  setBookingFilters: (partial: {
    delivery?: 'ALL' | DeliveryMode;
    pillar?: 'ALL' | PillarId;
    format?: 'ALL' | ServiceFormat;
    coach?: string;
  }) => void;

  // Actions — Auth & Sync
  syncAuthUser: (
    firebaseUser: { uid: string; displayName: string | null; email: string | null; emailVerified: boolean } | null,
  ) => Promise<void>;
  switchDemoStaffRole: (role: StaffRole) => void;

  // Actions — Booking, Cancel, Waitlist & Packs
  bookSession: (params: {
    slotId: string;
    customerName: string;
    customerEmail: string;
    paymentMethod: BookingRecord['paymentMethod'];
    healClearanceConfirmed: boolean;
    consultationRequested: boolean;
    dpdpConsent: boolean;
    incognitoDefault: boolean;
    safetyNotePlaintext?: string;
  }) => Promise<{ ok: boolean; error?: string; booking?: BookingRecord }>;
  cancelBooking: (bookingId: string) => Promise<{ ok: boolean; message: string }>;
  purchasePack: (packId: string) => Promise<{ ok: boolean; message: string }>;

  // Actions — Forms (Waitlist, Enquiries, Coach Hiring)
  submitExpressWaitlist: (entry: {
    name: string;
    contact: string;
    neighbourhood: MumbaiNeighbourhood;
    pinCode: string;
    preferredTime: string;
    dpdpConsent: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  submitEnquiry: (input: {
    name: string;
    email: string;
    phone: string;
    category: EnquiryRecord['category'];
    deliveryPreference: EnquiryRecord['deliveryPreference'];
    message: string;
    dpdpConsent: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  submitCoachApplication: (input: {
    name: string;
    email: string;
    phone: string;
    certifications: string;
    pillars: PillarId[];
    demoClipUrl: string;
    dpdpConsent: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;

  // Actions — Host Operations (/host/*)
  createScheduleSlot: (
    slotInput: Omit<SessionSlot, 'id' | 'bookedCount' | 'waitlistCount' | 'status' | 'videoRoomId'>,
  ) => { ok: boolean; error?: string };
  swapSlotCoach: (slotId: string, newCoachId: string, newCoachName: string) => void;
  cancelSlotBulkRefund: (slotId: string) => { refundedCount: number };
  updateEnquiryStatus: (enquiryId: string, status: EnquiryStatus) => void;
  updateStudioControls: (partial: Partial<StudioControlsState>) => void;

  // Actions — India DPDP Self-Serve Data Controls (/account)
  exportUserDataJson: () => string;
  deleteAccountData: () => Promise<void>;
}

export const useSoreaStore = create<SoreaStoreState>((set, get) => ({
  activeMode: 'CALM',
  activeDeliveryHero: 'OFFLINE_STUDIO',
  portalView: 'STUDIO',
  scrollProgress: 0,
  reducedMotion: initialReducedMotion,
  disable3D: false,

  bookingFilterDelivery: 'ALL',
  bookingFilterPillar: 'ALL',
  bookingFilterFormat: 'ALL',
  bookingFilterCoach: 'ALL',

  authReady: false,
  account: {
    uid: GUEST_UID,
    displayName: 'Guest Member',
    email: 'member@sorea.in',
    role: 'CUSTOMER',
    activePackName: 'Soréa Hybrid All-Access',
    activePackScope: 'HYBRID_ALL',
    remainingCredits: 6,
    isAuthenticated: false,
  },

  slots: initialSlots,
  bookings: initialBookings,
  safetyNotes: [],
  enquiries: INITIAL_ENQUIRIES,
  expressWaitlist: INITIAL_EXPRESS_WAITLIST,
  coachApplications: INITIAL_COACH_APPLICATIONS,
  studioControls: INITIAL_STUDIO_CONTROLS,

  setActiveMode: (mode) =>
    set((s) => ({
      activeMode: mode,
      studioControls: { ...s.studioControls, activeLightingMode: mode },
    })),

  setActiveDeliveryHero: (delivery) =>
    set({
      activeDeliveryHero: delivery,
      portalView: delivery === 'ONLINE_LIVE' ? 'ONLINE' : 'STUDIO',
    }),

  setPortalView: (view) =>
    set({
      portalView: view,
      activeDeliveryHero: view === 'ONLINE' ? 'ONLINE_LIVE' : 'OFFLINE_STUDIO',
    }),

  setScrollProgress: (progress) => set({ scrollProgress: progress }),

  toggleDisable3D: () => set((s) => ({ disable3D: !s.disable3D })),
  toggleReducedMotion: () => set((s) => ({ reducedMotion: !s.reducedMotion })),

  setBookingFilters: (partial) =>
    set((s) => ({
      bookingFilterDelivery: partial.delivery ?? s.bookingFilterDelivery,
      bookingFilterPillar: partial.pillar ?? s.bookingFilterPillar,
      bookingFilterFormat: partial.format ?? s.bookingFilterFormat,
      bookingFilterCoach: partial.coach ?? s.bookingFilterCoach,
    })),

  syncAuthUser: async (firebaseUser) => {
    if (!firebaseUser) {
      set({
        authReady: true,
        account: {
          uid: GUEST_UID,
          displayName: 'Guest Member',
          email: 'member@sorea.in',
          role: 'CUSTOMER',
          activePackName: 'Soréa Hybrid All-Access',
          activePackScope: 'HYBRID_ALL',
          remainingCredits: 6,
          isAuthenticated: false,
        },
      });
      return;
    }

    const isBootstrappedAdmin =
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified;

    const assignedRole: StaffRole = isBootstrappedAdmin ? 'SUPER_ADMIN' : 'CUSTOMER';

    // Rebind guest demo bookings seamlessly or load user's persisted bookings from Firestore
    const accountData: UserAccountState = {
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Soréa Member',
      email: firebaseUser.email || 'member@sorea.in',
      role: assignedRole,
      activePackName: 'Soréa Hybrid All-Access',
      activePackScope: 'HYBRID_ALL',
      remainingCredits: 6,
      isAuthenticated: true,
    };

    set((s) => ({
      authReady: true,
      account: accountData,
      bookings: s.bookings.map((b) =>
        b.userId === GUEST_UID
          ? {
              ...b,
              userId: firebaseUser.uid,
              customerName: accountData.displayName,
              customerEmail: accountData.email,
            }
          : b,
      ),
    }));

    // Persist user profile & load existing bookings from Firestore safely
    try {
      const profileRef = doc(db, 'users', firebaseUser.uid);
      await setDoc(
        profileRef,
        {
          uid: firebaseUser.uid,
          displayName: accountData.displayName.slice(0, 80),
          email: accountData.email.slice(0, 120),
          activePackName: accountData.activePackName,
          activePackScope: accountData.activePackScope,
          remainingCredits: accountData.remainingCredits,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );

      const q = query(
        collection(db, 'bookings'),
        where('userId', '==', firebaseUser.uid),
        limit(30),
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const loaded: BookingRecord[] = [];
        snap.forEach((d) => {
          const data = d.data() as BookingRecord;
          loaded.push({ ...data, id: d.id });
        });
        set((s) => {
          const existingIds = new Set(loaded.map((b) => b.id));
          const merged = [...loaded, ...s.bookings.filter((b) => !existingIds.has(b.id))];
          return { bookings: merged };
        });
      }
    } catch (error) {
      // Log via structured error helper only if authenticated and rules fail unexpectedly
      console.warn('Firestore profile/booking sync note:', error instanceof Error ? error.message : String(error));
    }
  },

  switchDemoStaffRole: (role) =>
    set((s) => ({
      account: { ...s.account, role },
    })),

  bookSession: async (params) => {
    const state = get();
    const slot = state.slots.find((s) => s.id === params.slotId);
    if (!slot) return { ok: false, error: 'Selected session slot was not found.' };

    const track = YOGA_TRACKS.find((t) => t.id === slot.trackId);
    const hasSafetyNote = Boolean(params.safetyNotePlaintext && params.safetyNotePlaintext.trim().length > 0);

    const result = attemptAtomicBooking({
      slot,
      userId: state.account.uid,
      customerName: params.customerName,
      customerEmail: params.customerEmail,
      paymentMethod: params.paymentMethod,
      packScope: state.account.activePackScope,
      availableCredits: state.account.remainingCredits,
      healClearanceConfirmed: params.healClearanceConfirmed,
      requiresMedicalClearancePrompt: Boolean(track?.requiresMedicalClearancePrompt),
      consultationRequested: params.consultationRequested,
      dpdpConsent: params.dpdpConsent,
      incognitoDefault: params.incognitoDefault,
      hasEncryptedSafetyNote: hasSafetyNote,
    });

    if (!result.ok || !result.booking) {
      return { ok: false, error: result.error };
    }

    const newBooking = result.booking;
    let encryptedNote: EncryptedSafetyNote | null = null;
    if (hasSafetyNote && params.safetyNotePlaintext) {
      const enc = await encryptSafetyNote(params.safetyNotePlaintext);
      encryptedNote = {
        id: `note-${newBooking.id}`,
        userId: state.account.uid,
        bookingId: newBooking.id,
        assignedCoachId: slot.coachId,
        ciphertextBase64: enc.ciphertextBase64,
        ivBase64: enc.ivBase64,
        algorithm: enc.algorithm,
        createdAtIso: newBooking.createdAtIso,
      };
    }

    const deductCredit = params.paymentMethod === 'PACK_CREDIT' && newBooking.status === 'CONFIRMED';

    set((s) => ({
      slots: s.slots.map((item) => (item.id === slot.id ? result.updatedSlot : item)),
      bookings: [newBooking, ...s.bookings],
      safetyNotes: encryptedNote ? [encryptedNote, ...s.safetyNotes] : s.safetyNotes,
      account: deductCredit
        ? { ...s.account, remainingCredits: Math.max(0, s.account.remainingCredits - 1) }
        : s.account,
    }));

    // Persist to Firestore if user is signed in with verified Firebase Auth
    if (auth.currentUser && auth.currentUser.emailVerified) {
      try {
        const cleanBookingPayload = Object.fromEntries(
          Object.entries(newBooking).filter(([, v]) => v !== undefined),
        );
        await setDoc(doc(db, 'bookings', newBooking.id), {
          ...cleanBookingPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (encryptedNote) {
          await setDoc(
            doc(db, 'users', auth.currentUser.uid, 'private_safety_notes', encryptedNote.id),
            {
              ...encryptedNote,
              createdAt: serverTimestamp(),
            },
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `bookings/${newBooking.id}`);
      }
    }

    return { ok: true, booking: newBooking };
  },

  cancelBooking: async (bookingId) => {
    const state = get();
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target) return { ok: false, message: 'Booking not found.' };
    if (target.status !== 'CONFIRMED' && target.status !== 'WAITLISTED') {
      return { ok: false, message: 'This booking is already closed.' };
    }

    const nowMs = Date.now();
    const evaluation = evaluateCancellation(
      target,
      nowMs,
      state.studioControls.freeCancelWindowHours,
    );

    const wasConfirmed = target.status === 'CONFIRMED';
    let nextBookings: BookingRecord[] = state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            status: target.status === 'WAITLISTED' ? 'CANCELLED' : evaluation.newStatus,
            updatedAtIso: new Date(nowMs).toISOString(),
          }
        : b,
    );

    let promotionNote = '';
    if (wasConfirmed) {
      const promoted = promoteNextWaitlisted(nextBookings, target.slotId, nowMs);
      nextBookings = promoted.updatedBookings;
      if (promoted.promotedBooking) {
        promotionNote = ` Next waitlisted member (${promoted.promotedBooking.customerName}) promoted via FIFO queue.`;
      }
    }

    const refundCredit = wasConfirmed && evaluation.refundCredit && target.paymentMethod === 'PACK_CREDIT';

    set((s) => ({
      bookings: nextBookings,
      slots: s.slots.map((slot) => {
        if (slot.id !== target.slotId) return slot;
        if (wasConfirmed) {
          const promotedNow = promotionNote.length > 0;
          return {
            ...slot,
            bookedCount: promotedNow ? slot.bookedCount : Math.max(0, slot.bookedCount - 1),
            waitlistCount: promotedNow ? Math.max(0, slot.waitlistCount - 1) : slot.waitlistCount,
          };
        }
        return { ...slot, waitlistCount: Math.max(0, slot.waitlistCount - 1) };
      }),
      account: refundCredit
        ? { ...s.account, remainingCredits: s.account.remainingCredits + 1 }
        : s.account,
    }));

    if (auth.currentUser && auth.currentUser.emailVerified && target.userId === auth.currentUser.uid) {
      try {
        await updateDoc(doc(db, 'bookings', bookingId), {
          status: target.status === 'WAITLISTED' ? 'CANCELLED' : evaluation.newStatus,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Firestore cancel sync skipped for demo record:', error instanceof Error ? error.message : String(error));
      }
    }

    return { ok: true, message: `${evaluation.reason}${promotionNote}` };
  },

  purchasePack: async (packId) => {
    const pack = MEMBERSHIP_PACKS.find((p) => p.id === packId);
    if (!pack) return { ok: false, message: 'Selected pack not found.' };

    const addedCredits = pack.totalCredits ?? 30;
    set((s) => ({
      account: {
        ...s.account,
        activePackName: pack.name,
        activePackScope: pack.accessScope as PackAccessScope,
        remainingCredits: s.account.remainingCredits + addedCredits,
      },
    }));

    if (auth.currentUser && auth.currentUser.emailVerified) {
      try {
        await setDoc(
          doc(db, 'users', auth.currentUser.uid),
          {
            uid: auth.currentUser.uid,
            activePackName: pack.name,
            activePackScope: pack.accessScope,
            remainingCredits: get().account.remainingCredits,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
      }
    }

    return {
      ok: true,
      message: `${pack.name} activated — ${pack.totalCredits ? `${pack.totalCredits} credits` : 'Unlimited 30-day access'} added to your account.`,
    };
  },

  submitExpressWaitlist: async (entry) => {
    const check = validateExpressWaitlist(entry);
    if (!check.valid) return { ok: false, error: check.error };

    const newRecord: ExpressWaitlistEntry = {
      id: `wl-${entry.pinCode}-${Date.now()}`,
      name: entry.name.trim(),
      contact: entry.contact.trim(),
      neighbourhood: entry.neighbourhood,
      pinCode: entry.pinCode.trim(),
      preferredTime: entry.preferredTime,
      dpdpConsent: entry.dpdpConsent,
      createdAtIso: new Date().toISOString(),
    };

    set((s) => ({ expressWaitlist: [newRecord, ...s.expressWaitlist] }));

    if (auth.currentUser && auth.currentUser.emailVerified) {
      try {
        await setDoc(doc(db, 'express_waitlist', newRecord.id), {
          ...newRecord,
          userId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `express_waitlist/${newRecord.id}`);
      }
    }

    return { ok: true };
  },

  submitEnquiry: async (input) => {
    if (!input.name.trim() || !input.email.trim() || !input.message.trim()) {
      return { ok: false, error: 'Please complete your name, email, and message.' };
    }
    if (!input.dpdpConsent) {
      return { ok: false, error: 'Please accept the India DPDP data consent checkbox.' };
    }
    const record: EnquiryRecord = {
      id: `enq-${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      category: input.category,
      deliveryPreference: input.deliveryPreference,
      message: input.message.trim(),
      status: 'NEW',
      dpdpConsent: input.dpdpConsent,
      createdAtIso: new Date().toISOString(),
    };
    set((s) => ({ enquiries: [record, ...s.enquiries] }));

    if (auth.currentUser && auth.currentUser.emailVerified) {
      try {
        await setDoc(doc(db, 'enquiries', record.id), {
          ...record,
          userId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `enquiries/${record.id}`);
      }
    }
    return { ok: true };
  },

  submitCoachApplication: async (input) => {
    if (!input.name.trim() || !input.email.trim() || !input.certifications.trim()) {
      return { ok: false, error: 'Please include your name, email, and teaching certifications.' };
    }
    if (!input.dpdpConsent) {
      return { ok: false, error: 'Explicit India DPDP consent is required to submit an application.' };
    }
    const app: CoachApplication = {
      id: `coach-app-${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      certifications: input.certifications.trim(),
      pillars: input.pillars.length ? input.pillars : ['BUILD'],
      demoClipUrl: input.demoClipUrl.trim(),
      status: 'PENDING',
      dpdpConsent: input.dpdpConsent,
      createdAtIso: new Date().toISOString(),
    };
    set((s) => ({ coachApplications: [app, ...s.coachApplications] }));
    return { ok: true };
  },

  createScheduleSlot: (slotInput) => {
    const state = get();
    const candidateId = `slot-custom-${Date.now()}`;
    const conflict = detectScheduleConflict(
      {
        id: candidateId,
        coachId: slotInput.coachId,
        studioZone: slotInput.studioZone,
        deliveryMode: slotInput.deliveryMode,
        startTimestampMs: slotInput.startTimestampMs,
        durationMinutes: slotInput.durationMinutes,
      },
      state.slots,
      15,
    );

    if (conflict.hasConflict) {
      return { ok: false, error: conflict.reason };
    }

    const newSlot: SessionSlot = {
      ...slotInput,
      id: candidateId,
      bookedCount: 0,
      waitlistCount: 0,
      status: 'SCHEDULED',
      videoRoomId: slotInput.deliveryMode === 'ONLINE_LIVE' ? `sorea-room-${candidateId}` : null,
    };

    set((s) => ({ slots: [newSlot, ...s.slots] }));
    return { ok: true };
  },

  swapSlotCoach: (slotId, newCoachId, newCoachName) => {
    set((s) => ({
      slots: s.slots.map((slot) =>
        slot.id === slotId ? { ...slot, coachId: newCoachId, coachName: newCoachName } : slot,
      ),
      bookings: s.bookings.map((b) =>
        b.slotId === slotId ? { ...b, coachId: newCoachId, coachName: newCoachName } : b,
      ),
    }));
  },

  cancelSlotBulkRefund: (slotId) => {
    const state = get();
    const affected = state.bookings.filter(
      (b) => b.slotId === slotId && (b.status === 'CONFIRMED' || b.status === 'WAITLISTED'),
    );
    const creditReturnsForCurrentUser = affected.filter(
      (b) => b.userId === state.account.uid && b.status === 'CONFIRMED' && b.paymentMethod === 'PACK_CREDIT',
    ).length;

    set((s) => ({
      slots: s.slots.map((slot) =>
        slot.id === slotId ? { ...slot, status: 'CANCELLED', bookedCount: 0, waitlistCount: 0 } : slot,
      ),
      bookings: s.bookings.map((b) =>
        b.slotId === slotId ? { ...b, status: 'CANCELLED', updatedAtIso: new Date().toISOString() } : b,
      ),
      account:
        creditReturnsForCurrentUser > 0
          ? { ...s.account, remainingCredits: s.account.remainingCredits + creditReturnsForCurrentUser }
          : s.account,
    }));

    return { refundedCount: affected.length };
  },

  updateEnquiryStatus: (enquiryId, status) =>
    set((s) => ({
      enquiries: s.enquiries.map((e) => (e.id === enquiryId ? { ...e, status } : e)),
    })),

  updateStudioControls: (partial) =>
    set((s) => ({
      studioControls: { ...s.studioControls, ...partial },
      activeMode: partial.activeLightingMode ?? s.activeMode,
    })),

  exportUserDataJson: () => {
    const s = get();
    const payload = {
      exportedAt: new Date().toISOString(),
      compliance: 'India Digital Personal Data Protection (DPDP) Act Export',
      account: {
        displayName: s.account.displayName,
        email: s.account.email,
        activePackName: s.account.activePackName,
        remainingCredits: s.account.remainingCredits,
      },
      bookings: s.bookings.filter((b) => b.userId === s.account.uid),
      encryptedSafetyNotesMetadata: s.safetyNotes
        .filter((n) => n.userId === s.account.uid)
        .map((n) => ({ id: n.id, bookingId: n.bookingId, algorithm: n.algorithm, createdAtIso: n.createdAtIso })),
    };
    return JSON.stringify(payload, null, 2);
  },

  deleteAccountData: async () => {
    const uid = get().account.uid;
    if (auth.currentUser && auth.currentUser.uid === uid) {
      try {
        await deleteDoc(doc(db, 'users', uid));
      } catch {
        // Non-blocking cleanup if doc did not exist
      }
    }
    set((s) => ({
      bookings: s.bookings.filter((b) => b.userId !== uid),
      safetyNotes: s.safetyNotes.filter((n) => n.userId !== uid),
      account: {
        ...s.account,
        remainingCredits: 0,
        activePackName: 'Account Data Cleared',
      },
    }));
  },
}));
