import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { imgUrl, formatPrice, formatKm } from "../lib/api";
import { Button } from "../components/ui/button";
import { Heart, Scale, Phone, ChevronLeft, ChevronRight, Calendar, Gauge, Fuel, Cog, Zap, Palette, MapPin, DoorOpen } from "lucide-react";
import { useFavorites } from "../context/FavoritesContext";
import { useCompare } from "../context/CompareContext";
import CarCard from "../components/CarCard";

export default function CarDetail() {
  const { id } = useParams();
  const [car, setCar] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [idx, setIdx] = useState(0);
  const { isFavorite, toggle } = useFavorites();
  const { inCompare, toggle: toggleCompare } = useCompare();

  useEffect(() => {
    setCar(null);
    setIdx(0);
    api.get(`/cars/${id}`).then(({ data }) => {
      setCar(data);
      api.get("/cars", { params: { brand: data.brand, limit: 6 } }).then(({ data: d }) => {
        setSimilar(d.items.filter(c => c.id !== id).slice(0, 3));
      });
    }).catch(() => setCar(false));
  }, [id]);

  if (car === null) return <div className="max-w-7xl mx-auto p-8">A carregar...</div>;
  if (car === false) return <div className="max-w-7xl mx-auto p-8" data-testid="not-found">Carro não encontrado. <Link to="/carros" className="text-[#002FA7] underline">Voltar</Link></div>;

  const images = car.images?.length ? car.images : [];
  const mainImg = images[idx];
  const fav = isFavorite(car.id);
  const cmp = inCompare(car.id);

  const specs = [
    { icon: Calendar, label: "Ano", value: car.year },
    { icon: Gauge, label: "Quilómetros", value: formatKm(car.km) },
    { icon: Fuel, label: "Combustível", value: car.fuel },
    { icon: Cog, label: "Caixa", value: car.transmission },
    { icon: Zap, label: "Potência", value: car.power_hp ? `${car.power_hp} cv` : "—" },
    { icon: DoorOpen, label: "Portas", value: car.doors },
    { icon: Palette, label: "Cor", value: car.color || "—" },
    { icon: MapPin, label: "Localização", value: car.location },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="car-detail-page">
      <nav className="text-xs text-gray-500 mb-4">
        <Link to="/" className="hover:text-[#002FA7]">Início</Link> / <Link to="/carros" className="hover:text-[#002FA7]">Comprar</Link> / <span className="text-gray-900">{car.brand} {car.model}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Gallery */}
        <div className="lg:col-span-2">
          <div className="relative bg-gray-100 overflow-hidden">
            {mainImg ? (
              <img src={imgUrl(mainImg)} alt={`${car.brand} ${car.model}`} className="w-full h-[280px] sm:h-[420px] object-cover" data-testid="main-image" />
            ) : (
              <div className="w-full h-[420px] flex items-center justify-center text-gray-400">Sem imagens</div>
            )}
            {images.length > 1 && (
              <>
                <button onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white flex items-center justify-center" data-testid="gallery-prev">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button onClick={() => setIdx((i) => (i + 1) % images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white flex items-center justify-center" data-testid="gallery-next">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
            {car.featured && (
              <span className="absolute top-3 left-3 bg-[#E60000] text-white text-xs font-bold uppercase tracking-wider px-2 py-1">Destaque</span>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2 mt-2">
              {images.slice(0, 10).map((src, i) => (
                <button key={i} onClick={() => setIdx(i)} className={`bg-gray-100 overflow-hidden ${i === idx ? "ring-2 ring-[#002FA7]" : ""}`}>
                  <img src={imgUrl(src)} alt="" className="w-full h-16 object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Specs */}
          <h2 className="font-display font-bold text-2xl tracking-tight mt-10 mb-4">Características</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 grid-border border-l border-t border-gray-200" data-testid="specs-grid">
            {specs.map(({ icon: Icon, label, value }) => (
              <div key={label} className="p-4 bg-white">
                <Icon className="w-5 h-5 text-[#002FA7]" />
                <div className="text-xs tracking-wider uppercase text-gray-500 font-bold mt-3">{label}</div>
                <div className="font-display font-semibold text-base mt-1">{value}</div>
              </div>
            ))}
          </div>

          <h2 className="font-display font-bold text-2xl tracking-tight mt-10 mb-4">Descrição</h2>
          <p className="text-gray-700 leading-relaxed whitespace-pre-line">{car.description}</p>
        </div>

        {/* Sidebar */}
        <aside className="lg:sticky lg:top-20 self-start border border-gray-200 p-6 bg-white">
          <div className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500">{car.brand}</div>
          <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight mt-1">{car.model}</h1>
          <div className="mt-4 font-display font-black text-3xl text-[#002FA7] tracking-tight" data-testid="detail-price">{formatPrice(car.price)}</div>
          <div className="mt-1 text-xs text-gray-500">Financiamento desde {formatPrice(Math.round(car.price / 60))} / mês*</div>

          <Button className="w-full rounded-none mt-6 bg-[#002FA7] hover:bg-[#00227A] h-12 font-bold tracking-wide" data-testid="contact-btn">
            <Phone className="w-4 h-4 mr-2" /> Contactar Vendedor
          </Button>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <Button variant="outline" onClick={() => toggle(car.id)} className={`rounded-none ${fav ? "border-[#E60000] text-[#E60000]" : ""}`} data-testid="detail-fav-btn">
              <Heart className={`w-4 h-4 mr-2 ${fav ? "fill-current" : ""}`} /> {fav ? "Guardado" : "Guardar"}
            </Button>
            <Button variant="outline" onClick={() => toggleCompare(car.id)} className={`rounded-none ${cmp ? "border-[#002FA7] text-[#002FA7]" : ""}`} data-testid="detail-compare-btn">
              <Scale className="w-4 h-4 mr-2" /> {cmp ? "Em comparação" : "Comparar"}
            </Button>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200 text-sm space-y-1">
            <div className="flex justify-between"><span className="text-gray-500">Ano</span><span className="font-medium">{car.year}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Quilómetros</span><span className="font-medium">{formatKm(car.km)}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Combustível</span><span className="font-medium">{car.fuel}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Caixa</span><span className="font-medium">{car.transmission}</span></div>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display font-bold text-2xl tracking-tight mb-6">Carros semelhantes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {similar.map(c => <CarCard key={c.id} car={c} />)}
          </div>
        </section>
      )}
    </div>
  );
}
