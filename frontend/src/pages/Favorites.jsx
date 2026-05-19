import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import CarCard from "../components/CarCard";
import { useFavorites } from "../context/FavoritesContext";
import { Button } from "../components/ui/button";
import { Heart } from "lucide-react";

export default function Favorites() {
  const { favorites, clear } = useFavorites();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (favorites.length === 0) { setCars([]); setLoading(false); return; }
    setLoading(true);
    api.post("/cars/by-ids", { ids: favorites }).then(({ data }) => setCars(data)).finally(() => setLoading(false));
  }, [favorites]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="favorites-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tighter">Os meus favoritos</h1>
          <p className="text-sm text-gray-600 mt-1">{favorites.length} carro{favorites.length === 1 ? "" : "s"} guardado{favorites.length === 1 ? "" : "s"}</p>
        </div>
        {favorites.length > 0 && (
          <Button variant="outline" onClick={clear} className="rounded-none" data-testid="clear-favorites">Limpar todos</Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-80 bg-gray-100 animate-pulse" />)}
        </div>
      ) : cars.length === 0 ? (
        <div className="border border-dashed border-gray-300 p-16 text-center" data-testid="favorites-empty">
          <Heart className="w-10 h-10 mx-auto text-gray-300" />
          <p className="font-display font-semibold text-lg mt-4">Ainda não tem favoritos</p>
          <p className="text-sm text-gray-600 mt-1 mb-6">Toque no coração nos carros que gosta para os guardar aqui.</p>
          <Link to="/carros"><Button className="rounded-none bg-[#002FA7] hover:bg-[#00227A]">Explorar carros</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {cars.map(c => <CarCard key={c.id} car={c} />)}
        </div>
      )}
    </div>
  );
}
