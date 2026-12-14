export type PillarId = 'HEAL' | 'BUILD' | 'PLAY';

export type StudioModeId = 'CALM' | 'FLOW' | 'POWER' | 'PLAY';

export type DeliveryMode = 'OFFLINE_STUDIO' | 'ONLINE_LIVE';

export type ServiceFormat =
  | 'TRIAL'
  | 'PERSONAL_1ON1'
  | 'GROUP'
  | 'FUN_FITNESS'
  | 'CORPORATE';

export type PackAccessScope =
  | 'ONLINE_ONLY'
  | 'STUDIO_ONLY'
  | 'HYBRID_ALL'
  | 'PERSONAL_1ON1';

export type BookingStatus =
  | 'CONFIRMED'
  | 'WAITLISTED'
  | 'WAITLIST_CLAIM_HOLD'
  | 'CANCELLED'
  | 'LATE_CANCEL'
  | 'NO_SHOW'
  | 'COMPLETED';

export type EnquiryStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'CONSULTATION_BOOKED'
  | 'CONVERTED';

export type StaffRole = 'SUPER_ADMIN' | 'STUDIO_MANAGER' | 'COACH' | 'CUSTOMER';

export type MumbaiNeighbourhood =
  | 'Andheri'
  | 'Goregaon'
  | 'Bandra'
  | 'Powai'
  | 'Malad'
  | 'Borivali';

export interface StudioModeSpec {
  id: StudioModeId;
  code: string;
  label: string;
  pillar: PillarId;
  tagline: string;
  description: string;
  primaryHex: string;
  secondaryHex: string;
  fogHex: string;
  motionSpeed: number;
  bpmRange: string;
  playlistName: string;
  lightingRigNote: string;
}

export interface YogaTrack {
  id: string;
  pillar: PillarId;
  pillarNumber: string;
  name: string;
  ambientMode: StudioModeId;
  intensityLabel: string;
  intensityScore: number;
  summary: string;
  safetyRule: string;
  requiresMedicalClearancePrompt: boolean;
  isHealTrack: boolean;
  availableOnline: boolean;
  availableInStudio: boolean;
  durationMinutes: number;
  musicVibe: string;
}

export interface FormatMatrixItem {
  id: ServiceFormat;
  name: string;
  tagline: string;
  inStudioSummary: string;
  onlineLiveSummary: string;
  idealFor: string;
  typicalCapacity: string;
  startingPriceInr: number;
}

export interface CoachProfile {
  id: string;
  name: string;
  initials: string;
  role: string;
  location: string;
  certifications: string[];
  specialties: PillarId[];
  musicVibe: string;
  bio: string;
  deliveryModes: DeliveryMode[];
  verifiedCredentialId: string;
  portraitUrl?: string;
  availabilityDays: string[];
}

export interface MembershipPack {
  id: string;
  name: string;
  tab: 'IN_STUDIO' | 'ONLINE' | 'HYBRID' | 'PERSONAL' | 'TRIAL';
  accessScope: PackAccessScope;
  totalCredits: number | null; // null = unlimited monthly
  validityDays: number;
  priceInr: number;
  isTrial: boolean;
  active: boolean;
  highlight?: string;
  perks: string[];
}

export interface SessionSlot {
  id: string;
  trackId: string;
  trackName: string;
  pillar: PillarId;
  format: ServiceFormat;
  deliveryMode: DeliveryMode;
  ambientPreset: StudioModeId;
  comfortNoFlash: boolean;
  incognitoCameraAllowed: boolean;
  videoRoomId: string | null;
  coachId: string;
  coachName: string;
  studioZone: string; // e.g., 'Bandra West Loft — Studio A' or 'Soréa Online Room'
  dateIso: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  startTimestampMs: number;
  durationMinutes: number;
  capacity: number;
  bookedCount: number;
  waitlistCount: number;
  priceInr: number;
  status: 'SCHEDULED' | 'CANCELLED' | 'COMPLETED';
}

export interface BookingRecord {
  id: string;
  slotId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  trackId: string;
  trackName: string;
  pillar: PillarId;
  format: ServiceFormat;
  deliveryMode: DeliveryMode;
  ambientPreset: StudioModeId;
  coachId: string;
  coachName: string;
  studioZone: string;
  dateIso: string;
  startTime: string;
  startTimestampMs: number;
  durationMinutes: number;
  status: BookingStatus;
  paymentMethod: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'PACK_CREDIT' | 'TRIAL_PASS';
  amountPaidInr: number;
  videoRoomId: string | null;
  incognitoDefault: boolean;
  healClearanceConfirmed: boolean;
  consultationRequested: boolean;
  hasEncryptedSafetyNote: boolean;
  waitlistPosition?: number;
  claimExpiresAtMs?: number;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface EncryptedSafetyNote {
  id: string;
  userId: string;
  bookingId: string;
  assignedCoachId: string;
  ciphertextBase64: string;
  ivBase64: string;
  algorithm: 'AES-256-GCM';
  createdAtIso: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  category: 'INJURY_AWARE' | 'PERSONAL_1ON1' | 'ONLINE_CUSTOM_BATCH' | 'CORPORATE';
  deliveryPreference: DeliveryMode | 'HYBRID';
  message: string;
  status: EnquiryStatus;
  dpdpConsent: boolean;
  createdAtIso: string;
}

export interface ExpressWaitlistEntry {
  id: string;
  name: string;
  contact: string;
  neighbourhood: MumbaiNeighbourhood;
  pinCode: string;
  preferredTime: string;
  dpdpConsent: boolean;
  createdAtIso: string;
}

export interface CoachApplication {
  id: string;
  name: string;
  email: string;
  phone: string;
  certifications: string;
  pillars: PillarId[];
  demoClipUrl: string;
  status: 'PENDING' | 'SHORTLISTED' | 'VERIFIED';
  dpdpConsent: boolean;
  createdAtIso: string;
}

export interface StudioControlsState {
  activeLightingMode: StudioModeId;
  brightnessPercent: number;
  audioVolumePercent: number;
  instructorManualOverride: boolean;
  comfortNoFlash: boolean;
  commercialMusicLicenseId: string;
  commercialMusicLicenseVerified: boolean;
  smartLightingWebhookReady: boolean;
  defaultIncognitoCameraAllowed: boolean;
  freeCancelWindowHours: number;
}

export interface UserAccountState {
  uid: string;
  displayName: string;
  email: string;
  role: StaffRole;
  activePackName: string;
  activePackScope: PackAccessScope;
  remainingCredits: number;
  isAuthenticated: boolean;
}
