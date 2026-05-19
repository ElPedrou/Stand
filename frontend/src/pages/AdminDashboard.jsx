import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { imgUrl, formatPrice, formatKm } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Plus, Pencil, Trash2, Star, Search } from "lucide-react";
import { toast } from "sonner";
import CarForm from "./AdminCarForm";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | car
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    api.get("/cars", { params: { limit: 200, q: q || undefined } })
      .then(({ data }) => setCars(data.items))
      .finally(() => setLoading(false));
  }, [q, refreshKey]);

  const refresh = () => setRefreshKey(k => k + 1);

  const onDelete = async (id) => {
    if (!confirm("Eliminar este carro?")) return;
    await api.delete(`/cars/${id}`);
    toast.success("Carro eliminado");
    refresh();
  };
  const onFeature = async (id) => {
    await api.post(`/cars/${id}/feature`);
    refresh();
  };

  const total = cars.length;
  const featured = cars.filter(c => c.featured).length;
  const avg = total ? Math.round(cars.reduce((s, c) => s + c.price, 0) / total) : 0;

  if (editing) {
    return <CarForm initial={editing === "new" ? null : editing} onDone={() => { setEditing(null); refresh(); }} onCancel={() => setEditing(null)} />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="admin-dashboard">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500">Painel</span>
          <h1 className="font-display font-black text-3xl tracking-tighter">Inventário</h1>
        </div>
        <Button onClick={() => setEditing("new")} className="rounded-none bg-[#E60000] hover:bg-[#B30000] h-11" data-testid="admin-new-car">
          <Plus className="w-4 h-4 mr-2" /> Adicionar Carro
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 border-l border-t border-gray-200 mb-6">
        {[
          { label: "Total de Carros", value: total },
          { label: "Em Destaque", value: featured },
          { label: "Preço Médio", value: formatPrice(avg) },
        ].map((s) => (
          <div key={s.label} className="bg-white border-r border-b border-gray-200 p-6">
            <div className="text-xs tracking-wider uppercase text-gray-500 font-bold">{s.label}</div>
            <div className="font-display font-black text-3xl mt-2 text-gray-900">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="relative mb-4 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input className="pl-9 rounded-none border-gray-300" placeholder="Pesquisar marca, modelo..." value={q} onChange={(e) => setQ(e.target.value)} data-testid="admin-search" />
      </div>

      <div className="border border-gray-200 bg-white overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Carro</th>
              <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Ano</th>
              <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Km</th>
              <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Preço</th>
              <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Destaque</th>
              <th className="text-right p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Ações</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-gray-500">A carregar...</td></tr>
            ) : cars.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-gray-500" data-testid="admin-empty">Sem carros.</td></tr>
            ) : cars.map(c => (
              <tr key={c.id} className="hover:bg-gray-50" data-testid={`admin-row-${c.id}`}>
                <td className="p-3 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    {c.images?.[0] ? <img src={imgUrl(c.images[0])} alt="" className="w-14 h-10 object-cover" /> : <div className="w-14 h-10 bg-gray-100" />}
                    <div>
                      <div className="font-semibold">{c.brand} {c.model}</div>
                      <div className="text-xs text-gray-500">{c.fuel} · {c.transmission}</div>
                    </div>
                  </div>
                </td>
                <td className="p-3 border-b border-gray-100">{c.year}</td>
                <td className="p-3 border-b border-gray-100">{formatKm(c.km)}</td>
                <td className="p-3 border-b border-gray-100 font-semibold text-[#002FA7]">{formatPrice(c.price)}</td>
                <td className="p-3 border-b border-gray-100">
                  <button onClick={() => onFeature(c.id)} className={`inline-flex items-center gap-1 text-xs px-2 py-1 border ${c.featured ? "bg-[#E60000] text-white border-[#E60000]" : "bg-white text-gray-700 border-gray-300 hover:border-[#E60000]"}`} data-testid={`feature-${c.id}`}>
                    <Star className={`w-3 h-3 ${c.featured ? "fill-current" : ""}`} /> {c.featured ? "Sim" : "Não"}
                  </button>
                </td>
                <td className="p-3 border-b border-gray-100 text-right">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(c)} data-testid={`edit-${c.id}`}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => onDelete(c.id)} className="text-[#E60000] hover:text-[#B30000]" data-testid={`delete-${c.id}`}><Trash2 className="w-4 h-4" /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
