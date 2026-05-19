import { useEffect, useState } from "react";
import api, { formatPrice } from "../lib/api";
import { Button } from "../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../components/ui/dialog";
import { Trash2, Mail, Phone, Calendar } from "lucide-react";
import { toast } from "sonner";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pendente", color: "#E60000" },
  { value: "contacted", label: "Contactado", color: "#F59E0B" },
  { value: "found", label: "Carro encontrado", color: "#059669" },
  { value: "closed", label: "Fechado", color: "#6B7280" },
];

function StatusBadge({ value }) {
  const opt = STATUS_OPTIONS.find(s => s.value === value) || STATUS_OPTIONS[0];
  return <span className="inline-block text-xs font-bold uppercase tracking-wider px-2 py-1 text-white" style={{ background: opt.color }}>{opt.label}</span>;
}

export default function AdminRequests() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  const load = () => {
    setLoading(true);
    const params = filter === "all" ? {} : { status: filter };
    api.get("/car-requests", { params }).then(({ data }) => setItems(data)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(load, [filter]);

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/car-requests/${id}`, { status });
      toast.success("Estado atualizado");
      load();
    } catch { toast.error("Erro"); }
  };

  const remove = async (id) => {
    setDeletingId(id);
  };
  const confirmRemove = async () => {
    if (!deletingId) return;
    try {
      await api.delete(`/car-requests/${deletingId}`);
      toast.success("Pedido eliminado");
      setDeletingId(null);
      load();
    } catch { toast.error("Erro"); }
  };

  return (
    <div data-testid="admin-requests">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-xl tracking-tight">Pedidos de procura</h2>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-52 rounded-none border-gray-300" data-testid="requests-filter"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="p-6 text-gray-500">A carregar...</div>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-gray-300 p-16 text-center text-gray-500" data-testid="requests-empty">Sem pedidos.</div>
      ) : (
        <div className="space-y-3">
          {items.map(r => (
            <div key={r.id} className="border border-gray-200 bg-white p-5" data-testid={`request-card-${r.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-display font-bold text-lg">{r.name}</h3>
                    <StatusBadge value={r.status} />
                  </div>
                  <div className="mt-1 text-sm text-gray-600 flex flex-wrap gap-4">
                    <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{r.email}</span>
                    {r.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{r.phone}</span>}
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{new Date(r.created_at).toLocaleString("pt-PT")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={r.status} onValueChange={(v) => setStatus(r.id, v)}>
                    <SelectTrigger className="w-44 rounded-none border-gray-300" data-testid={`status-${r.id}`}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="sm" onClick={() => remove(r.id)} className="text-[#E60000] hover:text-[#B30000]" data-testid={`remove-req-${r.id}`}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 border-t border-gray-100 pt-4 text-sm">
                <Detail label="Marca" value={r.brand || "—"} />
                <Detail label="Modelo" value={r.model || "—"} />
                <Detail label="Ano" value={r.year_min || r.year_max ? `${r.year_min || "?"} - ${r.year_max || "?"}` : "—"} />
                <Detail label="Orçamento" value={r.price_max ? `até ${formatPrice(r.price_max)}` : "—"} />
                <Detail label="Km máx" value={r.km_max ? `${r.km_max.toLocaleString("pt-PT")} km` : "—"} />
                <Detail label="Combustível" value={r.fuel || "—"} />
                <Detail label="Caixa" value={r.transmission || "—"} />
                <Detail label="Carroçaria" value={r.body_type || "—"} />
              </div>
              {r.notes && (
                <div className="mt-3 bg-gray-50 p-3 text-sm text-gray-700 border-l-2 border-[#002FA7]">{r.notes}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider font-bold text-gray-500">{label}</div>
      <div className="mt-1 font-medium text-gray-900">{value}</div>
    </div>
  );
}
