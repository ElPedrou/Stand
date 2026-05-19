import { Link } from "react-router-dom";
import { Heart, Scale, Calendar, Gauge, Fuel, MapPin } from "lucide-react";
import { imgUrl, formatPrice, formatKm } from "../lib/api";
import { useFavorites } from "../context/FavoritesContext";
import { useCompare } from "../context/CompareContext";

export default function CarCard({ car }) {
  const { isFavorite, toggle } = useFavorites();
  const { inCompare, toggle: toggleCompare } = useCompare();
  const fav = isFavorite(car.id);
  const cmp = inCompare(car.id);

  const img = car.images?.[0];

  return (
    <article className="group relative bg-white border border-gray-200 hover:border-gray-900 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg" data-testid={`car-card-${car.id}`}>
      <Link to={`/carro/${car.id}`} className="block relative overflow-hidden bg-gray-100">
        {img ? (
          <img src={imgUrl(img)} alt={`${car.brand} ${car.model}`} className="w-full h-52 object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
        ) : (
          <div className="w-full h-52 bg-gray-200 flex items-center justify-center text-gray-400 text-sm">Sem imagem</div>
        )}
        {car.featured && (
          <span className="absolute top-3 left-3 bg-[#E60000] text-white text-xs font-bold uppercase tracking-wider px-2 py-1" data-testid={`featured-badge-${car.id}`}>Destaque</span>
        )}
      </Link>

      <div className="absolute top-3 right-3 flex flex-col gap-2 z-10">
        <button
          aria-label="Favoritar"
          onClick={(e) => { e.preventDefault(); toggle(car.id); }}
          className={`w-9 h-9 flex items-center justify-center bg-white/95 backdrop-blur border ${fav ? "border-[#E60000] text-[#E60000]" : "border-gray-200 text-gray-700"} hover:border-[#E60000] hover:text-[#E60000] transition-colors`}
          data-testid={`fav-btn-${car.id}`}
        >
          <Heart className={`w-4 h-4 ${fav ? "fill-current" : ""}`} />
        </button>
        <button
          aria-label="Comparar"
          onClick={(e) => { e.preventDefault(); toggleCompare(car.id); }}
          className={`w-9 h-9 flex items-center justify-center bg-white/95 backdrop-blur border ${cmp ? "border-[#002FA7] text-[#002FA7]" : "border-gray-200 text-gray-700"} hover:border-[#002FA7] hover:text-[#002FA7] transition-colors`}
          data-testid={`compare-btn-${car.id}`}
        >
          <Scale className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4">
        <Link to={`/carro/${car.id}`} className="block">
          <h3 className="font-display font-bold text-lg tracking-tight text-gray-900 line-clamp-1">{car.brand} {car.model}</h3>
        </Link>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600">
          <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{car.year}</span>
          <span className="inline-flex items-center gap-1"><Gauge className="w-3.5 h-3.5" />{formatKm(car.km)}</span>
          <span className="inline-flex items-center gap-1"><Fuel className="w-3.5 h-3.5" />{car.fuel}</span>
        </div>
        <div className="mt-3 flex items-end justify-between">
          <span className="font-display font-black text-2xl text-[#002FA7] tracking-tight" data-testid={`price-${car.id}`}>{formatPrice(car.price)}</span>
          <span className="text-xs text-gray-500 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{car.location}</span>
        </div>
      </div>
    </article>
  );
}
