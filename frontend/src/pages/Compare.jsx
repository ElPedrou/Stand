import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { imgUrl, formatPrice, formatKm } from "../lib/api";
import { useCompare } from "../context/CompareContext";
import { Button } from "../components/ui/button";
import { X, Scale } from "lucide-react";

const ROWS = [
  { label: "Preço", get: (c) => formatPrice(c.price), highlight: true },
  { label: "Ano", get: (c) => c.year },
  { label: "Quilómetros", get: (c) => formatKm(c.km) },
  { label: "Combustível", get: (c) => c.fuel },
  { label: "Caixa", get: (c) => c.transmission },
  { label: "Carroçaria", get: (c) => c.body_type },
  { label: "Potência", get: (c) => c.power_hp ? `${c.power_hp} cv` : "—" },
  { label: "Portas", get: (c) => c.doors },
  { label: "Cor", get: (c) => c.color || "—" },
  { label: "Localização", get: (c) => c.location },
];

export default function Compare() {
  const { compare, toggle, clear } = useCompare();
  const [cars, setCars] = useState([]);

  useEffect(() => {
    if (compare.length === 0) { setCars([]); return; }
    api.post("/cars/by-ids", { ids: compare }).then(({ data }) => setCars(data));
  }, [compare]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="compare-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tighter">Comparar carros</h1>
          <p className="text-sm text-gray-600 mt-1">{cars.length} de 3 carros selecionados</p>
        </div>
        {cars.length > 0 && (
          <Button variant="outline" onClick={clear} className="rounded-none" data-testid="clear-compare">Limpar</Button>
        )}
      </div>

      {cars.length === 0 ? (
        <div className="border border-dashed border-gray-300 p-16 text-center" data-testid="compare-empty">
          <Scale className="w-10 h-10 mx-auto text-gray-300" />
          <p className="font-display font-semibold text-lg mt-4">Sem carros para comparar</p>
          <p className="text-sm text-gray-600 mt-1 mb-6">Adicione até 3 carros para os comparar lado a lado.</p>
          <Link to="/carros"><Button className="rounded-none bg-[#002FA7] hover:bg-[#00227A]">Explorar carros</Button></Link>
        </div>
      ) : (
        <div className="overflow-x-auto border border-gray-200 bg-white">
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th className="w-44 p-4 border-b border-r border-gray-200 bg-gray-50 text-left text-xs uppercase tracking-wider font-bold text-gray-500">Especificação</th>
                {cars.map(c => (
                  <th key={c.id} className="p-4 border-b border-r border-gray-200 bg-gray-50 text-left min-w-[220px]">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/carro/${c.id}`} className="block">
                        <img src={imgUrl(c.images?.[0])} alt="" className="w-full h-28 object-cover mb-3" />
                        <div className="font-display font-bold text-base text-gray-900">{c.brand} {c.model}</div>
                      </Link>
                      <button onClick={() => toggle(c.id)} className="text-gray-400 hover:text-[#E60000]" data-testid={`remove-compare-${c.id}`}><X className="w-4 h-4" /></button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.label}>
                  <td className="p-4 border-b border-r border-gray-200 bg-gray-50 font-semibold">{r.label}</td>
                  {cars.map(c => (
                    <td key={c.id} className={`p-4 border-b border-r border-gray-200 ${r.highlight ? "font-display font-bold text-[#002FA7] text-lg" : ""}`}>{r.get(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
