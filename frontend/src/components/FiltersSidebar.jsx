import { useEffect, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Input } from "./ui/input";
import { Slider } from "./ui/slider";
import { Button } from "./ui/button";
import api from "../lib/api";

const FUELS = ["Gasolina", "Diesel", "Híbrido", "Elétrico", "GPL"];
const TRANS = ["Manual", "Automática"];
const BODIES = ["Citadino", "Berlina", "SUV", "Coupé", "Carrinha", "Monovolume"];

export default function FiltersSidebar({ filters, setFilters }) {
  const [brands, setBrands] = useState([]);
  const [price, setPrice] = useState([filters.price_min ?? 0, filters.price_max ?? 100000]);
  const [year, setYear] = useState([filters.year_min ?? 2000, filters.year_max ?? new Date().getFullYear()]);

  useEffect(() => {
    api.get("/cars/brands").then(({ data }) => setBrands(data)).catch(() => {});
  }, []);

  const apply = (patch) => setFilters((f) => ({ ...f, ...patch }));

  return (
    <aside className="lg:sticky lg:top-20 bg-white border border-gray-200" data-testid="filters-sidebar">
      <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-display font-bold text-lg">Filtros</h3>
        <button
          onClick={() => { setFilters({}); setPrice([0,100000]); setYear([2000, new Date().getFullYear()]); }}
          className="text-xs uppercase tracking-wider font-bold text-gray-500 hover:text-[#002FA7]"
          data-testid="clear-filters-btn"
        >Limpar</button>
      </div>

      <Accordion type="multiple" defaultValue={["marca","preco","ano","combustivel","caixa","tipo"]} className="px-5">
        <AccordionItem value="marca">
          <AccordionTrigger className="text-sm font-semibold">Marca</AccordionTrigger>
          <AccordionContent>
            <Select value={filters.brand || "all"} onValueChange={(v) => apply({ brand: v === "all" ? undefined : v })}>
              <SelectTrigger data-testid="filter-brand"><SelectValue placeholder="Todas as marcas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as marcas</SelectItem>
                {brands.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="modelo">
          <AccordionTrigger className="text-sm font-semibold">Modelo</AccordionTrigger>
          <AccordionContent>
            <Input
              placeholder="Ex: Golf"
              value={filters.model || ""}
              onChange={(e) => apply({ model: e.target.value || undefined })}
              data-testid="filter-model"
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="preco">
          <AccordionTrigger className="text-sm font-semibold">Preço (€)</AccordionTrigger>
          <AccordionContent>
            <Slider
              min={0} max={100000} step={500}
              value={price}
              onValueChange={setPrice}
              onValueCommit={(v) => apply({ price_min: v[0] || undefined, price_max: v[1] !== 100000 ? v[1] : undefined })}
              data-testid="filter-price"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-2 font-mono">
              <span>{price[0].toLocaleString("pt-PT")} €</span>
              <span>{price[1].toLocaleString("pt-PT")} €</span>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="ano">
          <AccordionTrigger className="text-sm font-semibold">Ano</AccordionTrigger>
          <AccordionContent>
            <Slider
              min={2000} max={new Date().getFullYear()} step={1}
              value={year}
              onValueChange={setYear}
              onValueCommit={(v) => apply({ year_min: v[0] !== 2000 ? v[0] : undefined, year_max: v[1] !== new Date().getFullYear() ? v[1] : undefined })}
              data-testid="filter-year"
            />
            <div className="flex justify-between text-xs text-gray-600 mt-2 font-mono">
              <span>{year[0]}</span><span>{year[1]}</span>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="km">
          <AccordionTrigger className="text-sm font-semibold">Quilómetros (máx)</AccordionTrigger>
          <AccordionContent>
            <Input
              type="number"
              placeholder="Ex: 100000"
              value={filters.km_max || ""}
              onChange={(e) => apply({ km_max: e.target.value ? Number(e.target.value) : undefined })}
              data-testid="filter-km"
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="combustivel">
          <AccordionTrigger className="text-sm font-semibold">Combustível</AccordionTrigger>
          <AccordionContent>
            <Select value={filters.fuel || "all"} onValueChange={(v) => apply({ fuel: v === "all" ? undefined : v })}>
              <SelectTrigger data-testid="filter-fuel"><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {FUELS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
              </SelectContent>
            </Select>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="caixa">
          <AccordionTrigger className="text-sm font-semibold">Caixa</AccordionTrigger>
          <AccordionContent>
            <Select value={filters.transmission || "all"} onValueChange={(v) => apply({ transmission: v === "all" ? undefined : v })}>
              <SelectTrigger data-testid="filter-transmission"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {TRANS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="tipo">
          <AccordionTrigger className="text-sm font-semibold">Carroçaria</AccordionTrigger>
          <AccordionContent>
            <Select value={filters.body_type || "all"} onValueChange={(v) => apply({ body_type: v === "all" ? undefined : v })}>
              <SelectTrigger data-testid="filter-body"><SelectValue placeholder="Todas" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {BODIES.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </aside>
  );
}
