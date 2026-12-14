# Soréa Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` and `/users/{userId}/private_safety_notes/{noteId}` are strictly readable only by `request.auth.uid == userId` or verified `isAdmin()`. No blanket `isSignedIn()` reads exist anywhere.
2. **Self-Role Escalation Prevention**: Users cannot write `role` or `isAdmin` fields into `/users/{userId}`. Admin privileges are derived solely from verified email (`rahdhakad1018@gmail.com` with `email_verified == true`) or `/admins/{uid}`.
3. **Encrypted Health Data Isolation**: `private_safety_notes` only accepts `algorithm == 'AES-256-GCM'`, bounded `ciphertextBase64` (`<= 4096`), and requires `userId == request.auth.uid` plus parent `/users/{userId}` existence.
4. **Booking Integrity & Terminal State Locking**: Bookings require `userId == request.auth.uid`, valid status on creation (`CONFIRMED` or `WAITLISTED`), server timestamp (`createdAt == request.time`), immutable `userId`/`slotId`/`createdAt`, and forbid client updates once `status` reaches `COMPLETED` or `NO_SHOW`.
5. **DPDP Consent Enforcement**: `express_waitlist` and `enquiries` strictly reject documents where `dpdpConsent != true` or Mumbai `pinCode` fails `^[0-9]{6}$`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/u1` -> Denied.
2. **Cross-user PII read** (`u2` reading `/users/u1`) -> Denied.
3. **Self-assigned admin shadow field** (`{ uid: "u1", role: "SUPER_ADMIN", ... }`) -> Denied by `hasOnly(...)`.
4. **Unverified admin email spoof** (`email: "rahdhakad1018@gmail.com"`, `email_verified: false`) -> Denied by `email_verified == true`.
5. **ID poisoning** (`/bookings/` + 200-char junk ID) -> Denied by `isValidId(bookingId)`.
6. **Spoofed booking owner** (`u1` creating booking with `userId: "u2"`) -> Denied by `data.userId == request.auth.uid`.
7. **Client-forged timestamp** (`createdAt` != `request.time`) -> Denied by temporal integrity check.
8. **Booking price tampering on update** (`affectedKeys` includes `amountPaidInr`) -> Denied by `affectedKeys().hasOnly(['status', 'updatedAt'])`.
9. **Terminal state resurrection** (updating `COMPLETED` booking back to `CONFIRMED`) -> Denied by terminal state lock.
10. **Unencrypted safety note injection** (`algorithm: "PLAINTEXT"`) -> Denied by `isValidSafetyNote()`.
11. **Waitlist without DPDP consent** (`dpdpConsent: false` or invalid 4-digit `pinCode: "4000"`) -> Denied by `isValidWaitlist()`.
12. **Blanket list query scraping** (`list` on `/bookings` without owner filter) -> Denied by `resource.data.userId == request.auth.uid`.
