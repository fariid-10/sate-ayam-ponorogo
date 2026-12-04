export default function PromoSlider() {
  const promos = [
    {
      badge: "Favorit Keluarga",
      title: "Paket Sate Besek Bambu Oleh-Oleh",
      desc: "Higienis beralas daun pisang dengan bumbu kacang sangrai terpisah, tahan perjalanan luar kota.",
    },
    {
      badge: "Pesan Mandiri Cepat",
      title: "Dine-in Tanpa Antre di Lapak Pacet",
      desc: "Pilih menu langsung dari HP Anda dan bayar praktis via QRIS atau Tunai di kasir.",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {promos.map((p, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-gradient-to-r from-[#2A1508] to-[#1C0D05] text-amber-50 p-5 border border-amber-800/40"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 bg-amber-400/15 px-2.5 py-0.5 rounded-full">
            {p.badge}
          </span>
          <h3 className="text-base font-bold text-white mt-2">{p.title}</h3>
          <p className="text-xs text-amber-100/80 mt-1 leading-relaxed">{p.desc}</p>
        </div>
      ))}
    </div>
  );
}
