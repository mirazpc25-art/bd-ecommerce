import { useLanguage } from "../context/LanguageContext";
import services from "../data/services.json";

export default function Services() {
  const { t } = useLanguage();
  return (
    <section className="container-shell py-12">
      <p className="text-sm font-bold text-brand-600">{t("আমাদের সেবাসমূহ", "WHAT WE OFFER")}</p>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{t("সকল সার্ভিস", "All Services")}</h1>
      <p className="mt-3 text-slate-500">{t("সার্ভিস ক্যাটালগ প্রস্তুত করা হচ্ছে।", "The service catalog is being prepared.")}</p>
      {services.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">{t("শিগগিরই সার্ভিস যোগ করা হবে।", "Services will be added soon.")}</div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map((s) => <article key={s.id} className="rounded-2xl border p-5"><h2 className="font-bold">{s.name?.bn || s.name?.en}</h2><p className="mt-2 text-sm text-slate-500">{s.shortDescription?.bn || s.shortDescription?.en}</p></article>)}</div>
      )}
    </section>
  );
}