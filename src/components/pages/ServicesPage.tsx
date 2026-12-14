import { ArrowRight } from 'lucide-react';
import { FORMAT_MATRIX } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';

interface ServicesPageProps {
  navigate: (path: string) => void;
}

export function ServicesPage({ navigate }: ServicesPageProps) {
  const setBookingFilters = useSoreaStore((s) => s.setBookingFilters);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#221F1D] py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="space-y-3 max-w-3xl">
          <p className="font-data text-xs text-[#3D6B52]">Unified Hybrid Format Matrix</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
            Every format, both In-Studio and Online Live.
          </h1>
          <p className="text-base text-[#221F1D]/75 leading-relaxed">
            Whether you walk into our Bandra West loft or join from your apartment anywhere in India, Soréa delivers the same coaches, music cadence, and small-batch care.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#221F1D]/12 bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#221F1D]/12 bg-[#221F1D] text-[#FAF6F0] text-xs font-data">
                <th className="py-4 px-5">Format</th>
                <th className="py-4 px-5">In-Studio (Mumbai)</th>
                <th className="py-4 px-5">Online Live (Browser)</th>
                <th className="py-4 px-5">Starting Price</th>
                <th className="py-4 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#221F1D]/10 text-sm">
              {FORMAT_MATRIX.map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="py-5 px-5 min-w-[200px]">
                    <p className="font-display font-bold text-base text-[#221F1D]">{item.name}</p>
                    <p className="font-data text-xs text-[#221F1D]/60 mt-1">{item.typicalCapacity}</p>
                  </td>
                  <td className="py-5 px-5 text-[#221F1D]/80 max-w-xs">{item.inStudioSummary}</td>
                  <td className="py-5 px-5 text-[#221F1D]/80 max-w-xs">{item.onlineLiveSummary}</td>
                  <td className="py-5 px-5 font-data font-bold text-[#221F1D] whitespace-nowrap">
                    ₹{item.startingPriceInr.toLocaleString('en-IN')}
                  </td>
                  <td className="py-5 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.id === 'CORPORATE') {
                          navigate('/book?tab=enquiry');
                        } else {
                          setBookingFilters({
                            delivery: 'ALL',
                            pillar: 'ALL',
                            format: item.id,
                            coach: 'ALL',
                          });
                          navigate('/book');
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-[#E85D3F] text-[#FAF6F0] text-xs font-semibold hover:bg-[#d55134] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {item.id === 'CORPORATE' ? 'Enquire' : 'Book Now'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
