import { useState } from 'react';
import { Download, Lock, LogIn, LogOut, ShieldAlert, Trash2, Video } from 'lucide-react';
import { signInWithGooglePopup, signOutFirebase } from '../../firebase';
import { useSoreaStore } from '../../store/useSoreaStore';
import { decryptSafetyNote } from '../../utils/cryptoVault';
import { formatDeliveryLabel } from '../../utils/bookingEngine';

interface AccountPageProps {
  navigate: (path: string) => void;
}

export function AccountPage({ navigate }: AccountPageProps) {
  const account = useSoreaStore((s) => s.account);
  const bookings = useSoreaStore((s) => s.bookings);
  const safetyNotes = useSoreaStore((s) => s.safetyNotes);
  const studioControls = useSoreaStore((s) => s.studioControls);
  const cancelBooking = useSoreaStore((s) => s.cancelBooking);
  const exportUserDataJson = useSoreaStore((s) => s.exportUserDataJson);
  const deleteAccountData = useSoreaStore((s) => s.deleteAccountData);

  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const myBookings = bookings.filter((b) => b.userId === account.uid);
  const mySafetyNotes = safetyNotes.filter((n) => n.userId === account.uid);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In popup closed.');
    }
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    setActionMsg('Signed out cleanly.');
  };

  const handleCancel = async (bookingId: string) => {
    const res = await cancelBooking(bookingId);
    setActionMsg(res.message);
  };

  const handleDownloadData = () => {
    const json = exportUserDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sorea-dpdp-data-${account.uid.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setActionMsg('Your India DPDP personal data export JSON has been downloaded.');
  };

  const handleRevealNote = async (id: string, ciphertext: string, iv: string) => {
    const text = await decryptSafetyNote(ciphertext, iv);
    setDecryptedMap((prev) => ({ ...prev, [id]: text }));
  };

  const handleDeleteAccount = async () => {
    await deleteAccountData();
    setConfirmDelete(false);
    setActionMsg('Your bookings, credits, and encrypted safety notes have been deleted per DPDP Act right to erasure.');
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#221F1D] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top Profile & Auth Header */}
        <div className="rounded-2xl bg-[#221F1D] text-[#FAF6F0] p-7 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="font-data text-xs text-[#F4A236]">
              Member Portal · {account.isAuthenticated ? 'Verified Google Account' : 'Guest Session (Sign in to sync across devices)'}
            </p>
            <h1 className="font-display text-3xl font-extrabold">{account.displayName}</h1>
            <p className="text-sm text-[#FAF6F0]/75">
              {account.email} · Active Pack: <span className="text-[#FAF6F0] font-semibold">{account.activePackName}</span> ·{' '}
              <span className="font-data text-[#8CC9A7] font-bold">{account.remainingCredits} credits left</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {account.isAuthenticated ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2.5 rounded-xl border border-[#FAF6F0]/20 text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#FAF6F0]/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-5 py-2.5 rounded-xl bg-[#FAF6F0] text-[#221F1D] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#e9e2d8] cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign In with Google
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="px-4 py-2.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] cursor-pointer"
            >
              Top Up Credits
            </button>
            <button
              type="button"
              onClick={() => navigate('/host')}
              className="px-4 py-2.5 rounded-xl border border-[#FAF6F0]/20 text-xs font-semibold text-[#FAF6F0]/80 hover:text-[#FAF6F0] cursor-pointer"
            >
              Staff /host Portal
            </button>
          </div>
        </div>

        {authError && (
          <p role="alert" className="rounded-xl bg-[#E85D3F]/15 border border-[#E85D3F]/35 p-4 text-xs text-[#9a2e19]">
            {authError}
          </p>
        )}

        {actionMsg && (
          <p role="status" className="rounded-xl bg-[#3D6B52]/12 border border-[#3D6B52]/30 p-4 text-sm text-[#221F1D]">
            {actionMsg}
          </p>
        )}

        {/* Upcoming Classes, Online Room Join & Waitlist */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold">Your Bookings &amp; Waitlist</h2>
              <p className="text-xs text-[#221F1D]/65 mt-0.5">
                Free credit return or reschedule up to {studioControls.freeCancelWindowHours} hours prior. Under {studioControls.freeCancelWindowHours} hours triggers LATE_CANCEL.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="px-4 py-2 rounded-lg bg-[#221F1D] text-[#FAF6F0] text-xs font-semibold cursor-pointer"
            >
              Book Another Class
            </button>
          </div>

          {myBookings.length === 0 ? (
            <div className="rounded-2xl border border-[#221F1D]/12 bg-white p-8 text-center space-y-3">
              <p className="font-display text-lg font-bold">No upcoming bookings yet</p>
              <p className="text-sm text-[#221F1D]/70">
                Book your first Mumbai studio mat or live online classroom session to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {myBookings.map((b) => (
                <article
                  key={b.id}
                  className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 font-data text-xs text-[#221F1D]/65">
                      <span className="font-bold text-[#221F1D]">{b.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.dateIso} · {b.startTime}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#3D6B52] font-semibold">
                        {formatDeliveryLabel(b.deliveryMode)}
                      </span>
                      {b.waitlistPosition && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#E85D3F]">FIFO Queue #{b.waitlistPosition}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#221F1D]">{b.trackName}</h3>
                    <p className="text-sm text-[#221F1D]/75">
                      Coach {b.coachName} · {b.studioZone}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {b.deliveryMode === 'ONLINE_LIVE' && b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => navigate(`/live/${b.id}`)}
                        className="px-4 py-2.5 rounded-xl bg-[#3D6B52] text-[#FAF6F0] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#315843] cursor-pointer"
                      >
                        <Video className="w-4 h-4" />
                        Join Online Room
                      </button>
                    )}

                    {(b.status === 'CONFIRMED' || b.status === 'WAITLISTED') && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b.id)}
                        className="px-4 py-2.5 rounded-xl border border-[#221F1D]/20 text-xs font-semibold text-[#221F1D] hover:border-[#E85D3F] hover:text-[#E85D3F] cursor-pointer"
                      >
                        Cancel Slot
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Private Encrypted Safety Notes Vault */}
        {mySafetyNotes.length > 0 && (
          <section className="rounded-2xl border border-[#3D6B52]/30 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#3D6B52]" />
              <h2 className="font-display text-xl font-bold">Your Encrypted Safety Notes Vault</h2>
            </div>
            <p className="text-xs text-[#221F1D]/70">
              Encrypted using AES-256-GCM. Readable only by you and the assigned coach of your confirmed upcoming session—never shown in general /host summaries, emails, or WhatsApp alerts.
            </p>
            <div className="space-y-3">
              {mySafetyNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl bg-[#FAF6F0] border border-[#221F1D]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <p className="font-data text-[#3D6B52]">
                      {note.algorithm} · Booking {note.bookingId}
                    </p>
                    <p className="text-[#221F1D]/85 break-all">
                      {decryptedMap[note.id]
                        ? `Decrypted Note: ${decryptedMap[note.id]}`
                        : `Ciphertext: ${note.ciphertextBase64.slice(0, 36)}…`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRevealNote(note.id, note.ciphertextBase64, note.ivBase64)}
                    className="px-3.5 py-2 rounded-lg bg-[#221F1D] text-[#FAF6F0] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Decrypt Locally
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* India DPDP Self-Serve Data Controls */}
        <section className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#E85D3F]" />
            <h2 className="font-display text-xl font-bold">India DPDP Act Data Controls</h2>
          </div>
          <p className="text-sm text-[#221F1D]/75 max-w-2xl">
            Under India’s Digital Personal Data Protection (DPDP) Act, you can download a complete machine-readable copy of your personal booking data or permanently erase your account records at any time.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={handleDownloadData}
              className="px-5 py-2.5 rounded-xl bg-[#221F1D] text-[#FAF6F0] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download My Data (JSON)
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-5 py-2.5 rounded-xl border border-[#E85D3F]/50 text-[#E85D3F] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#E85D3F]/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete Account Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-4 py-2.5 rounded-xl bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold cursor-pointer"
                >
                  Confirm Permanent Erasure
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#221F1D]/20 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
