import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../lib/api";
import CarCard from "../components/CarCard";
import FiltersSidebar from "../components/FiltersSidebar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Search } from "lucide-react";

export default function Listings() {
  const [searchParams] = useSearchParams();
  const initial = Object.fromEntries(searchParams.entries());
  const [filters, setFilters] = useState(initial);
  const [sort, setSort] = useState("newest");
  const [q, setQ] = useState(initial.q || "");
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { ...filters, sort, q: q || undefined };
    api.get("/cars", { params }).then(({ data }) => setData(data)).catch(() => {}).finally(() => setLoading(false));
  }, [filters, sort, q]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="listings-page">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tighter">Comprar carro</h1>
          <p className="text-sm text-gray-600 mt-1" data-testid="results-count">{data.total} resultado{data.total === 1 ? "" : "s"}</p>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input className="pl-9 rounded-none border-gray-300" placeholder="Pesquisar marca, modelo..." value={q} onChange={(e) => setQ(e.target.value)} data-testid="search-input" />
          </div>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-48 rounded-none border-gray-300" data-testid="sort-select"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Mais recentes</SelectItem>
              <SelectItem value="price_asc">Preço: menor primeiro</SelectItem>
              <SelectItem value="price_desc">Preço: maior primeiro</SelectItem>
              <SelectItem value="year_desc">Ano: mais novo</SelectItem>
              <SelectItem value="km_asc">Km: menos primeiro</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <FiltersSidebar filters={filters} setFilters={setFilters} />
        </div>
        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-80 bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : data.items.length === 0 ? (
            <div className="border border-dashed border-gray-300 p-16 text-center" data-testid="empty-results">
              <p className="font-display font-semibold text-lg">Sem resultados</p>
              <p className="text-sm text-gray-600 mt-1">Tente ajustar os filtros.</p>
              <Button className="mt-4 rounded-none" variant="outline" onClick={() => { setFilters({}); setQ(""); }}>Limpar filtros</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6" data-testid="listings-grid">
              {data.items.map((c) => <CarCard key={c.id} car={c} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
