import { TOP_FAQS } from '../../data/soreaCatalog';

export function FaqsLegalPage() {
  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#221F1D] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-14">
        <section className="space-y-6">
          <div className="space-y-2">
            <p className="font-data text-xs text-[#3D6B52]">Frequently Asked Questions</p>
            <h1 className="font-display text-4xl font-extrabold tracking-tight">
              Everything you need to know about Soréa.
            </h1>
          </div>

          <div className="space-y-4">
            {TOP_FAQS.map((item) => (
              <div key={item.q} className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-[#221F1D]">{item.q}</h2>
                <p className="text-sm text-[#221F1D]/75 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6 pt-6 border-t border-[#221F1D]/12">
          <p className="font-data text-xs text-[#E85D3F]">Legal, Safety &amp; Privacy Guardrails</p>
          <h2 className="font-display text-3xl font-bold">Policies &amp; India DPDP Act Compliance</h2>

          <div className="space-y-5 text-sm text-[#221F1D]/80 leading-relaxed">
            <div className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-[#221F1D]">
                1. Non-Medical Wellness Positioning (HEAL Tracks)
              </h3>
              <p>
                Soréa’s HEAL sessions (Injury-Aware Movement &amp; Mobility, Lifestyle Support Yoga, Flexibility &amp; Deep Mobility) offer general wellness, stress reduction, and adapted movement within participant capability. They do not constitute medical diagnosis, cure, or clinical physiotherapy. Participants with active injuries must confirm doctor or physiotherapist clearance prior to booking.
              </p>
            </div>

            <div className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-[#221F1D]">
                2. India DPDP Act Privacy &amp; Encrypted Safety Data Isolation
              </h3>
              <p>
                All personal forms collect explicit unchecked consent before processing. Optional injury or safety notes are encrypted at the application layer (AES-256-GCM) and restricted solely to the participant and their assigned upcoming coach. Zero health notes are ever printed in WhatsApp notifications, emails, or general host dashboards. Members may download or erase their data anytime inside /account.
              </p>
            </div>

            <div className="rounded-2xl border border-[#221F1D]/12 bg-white p-6 space-y-2">
              <h3 className="font-display text-lg font-bold text-[#221F1D]">
                3. Cancellation, No-Show &amp; Automatic FIFO Waitlist Policy
              </h3>
              <p>
                Bookings cancelled or rescheduled at least 6 hours before session start receive an automatic credit return. Cancellations under 6 hours or missed classes are marked LATE_CANCEL / NO_SHOW and forfeit the session credit. When a full class opens a seat, waitlisted members are promoted in strict FIFO order (instant confirmation for credit holders; 15-minute payment claim window for pay-per-class guests).
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
