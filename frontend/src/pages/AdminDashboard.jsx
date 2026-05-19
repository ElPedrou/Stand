import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { imgUrl, formatPrice, formatKm } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../components/ui/dialog";
import { Plus, Pencil, Trash2, Star, Search, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import CarForm from "./AdminCarForm";
import AdminStats from "../components/AdminStats";
import AdminRequests from "./AdminRequests";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState("inventario");
  const [sellDialog, setSellDialog] = useState(null); // car being sold
  const [sellPrice, setSellPrice] = useState("");
  const [deleteDialog, setDeleteDialog] = useState(null); // car being deleted
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    api.get("/admin/cars", { params: { limit: 500, q: q || undefined } })
      .then(({ data }) => setCars(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, refreshKey, tab]);

  const refresh = () => setRefreshKey(k => k + 1);

  const onFeature = async (id) => {
    try {
      await api.post(`/cars/${id}/feature`);
      refresh();
    } catch { toast.error("Erro ao alterar destaque"); }
  };

  const openSellDialog = (car) => {
    setSellDialog(car);
    setSellPrice(String(car.price ?? ""));
  };

  const confirmSell = async () => {
    if (!sellDialog) return;
    const sold_price = Number(sellPrice);
    if (!sold_price || Number.isNaN(sold_price)) {
      toast.error("Indique um preço de venda válido");
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/cars/${sellDialog.id}`, {
        sold: true,
        sold_price,
        sold_at: new Date().toISOString(),
      });
      toast.success(`${sellDialog.brand} ${sellDialog.model} marcado como vendido`);
      setSellDialog(null);
      refresh();
    } catch {
      toast.error("Erro ao marcar como vendido");
    } finally {
      setBusy(false);
    }
  };

  const onMarkAvailable = async (car) => {
    try {
      await api.patch(`/cars/${car.id}`, { sold: false });
      toast.success("De volta ao stock");
      refresh();
    } catch { toast.error("Erro"); }
  };

  const confirmDelete = async () => {
    if (!deleteDialog) return;
    setBusy(true);
    try {
      await api.delete(`/cars/${deleteDialog.id}`);
      toast.success("Carro eliminado");
      setDeleteDialog(null);
      refresh();
    } catch {
      toast.error("Erro ao eliminar");
    } finally {
      setBusy(false);
    }
  };

  if (editing) {
    return <CarForm initial={editing === "new" ? null : editing} onDone={() => { setEditing(null); refresh(); }} onCancel={() => setEditing(null)} />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="admin-dashboard">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500">Painel B2 Motors</span>
          <h1 className="font-display font-black text-3xl tracking-tighter">Administração</h1>
        </div>
        <Button onClick={() => setEditing("new")} className="rounded-none bg-[#E60000] hover:bg-[#B30000] h-11" data-testid="admin-new-car">
          <Plus className="w-4 h-4 mr-2" /> Adicionar Carro
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="rounded-none bg-gray-100 mb-6" data-testid="admin-tabs">
          <TabsTrigger value="inventario" className="rounded-none" data-testid="tab-inventario">Inventário</TabsTrigger>
          <TabsTrigger value="estatisticas" className="rounded-none" data-testid="tab-estatisticas">Estatísticas</TabsTrigger>
          <TabsTrigger value="pedidos" className="rounded-none" data-testid="tab-pedidos">Pedidos</TabsTrigger>
        </TabsList>

        <TabsContent value="estatisticas">
          <AdminStats key={refreshKey} />
        </TabsContent>

        <TabsContent value="pedidos">
          <AdminRequests />
        </TabsContent>

        <TabsContent value="inventario">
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
                  <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Custo</th>
                  <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Preço</th>
                  <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Margem</th>
                  <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Estado</th>
                  <th className="text-left p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Destaque</th>
                  <th className="text-right p-3 border-b border-gray-200 text-xs uppercase tracking-wider font-bold text-gray-500">Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9} className="p-8 text-center text-gray-500">A carregar...</td></tr>
                ) : cars.length === 0 ? (
                  <tr><td colSpan={9} className="p-8 text-center text-gray-500" data-testid="admin-empty">Sem carros.</td></tr>
                ) : cars.map(c => {
                  const margin = (c.price || 0) - (c.cost_price || 0);
                  const marginPct = c.cost_price ? Math.round((margin / c.cost_price) * 100) : 0;
                  return (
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
                      <td className="p-3 border-b border-gray-100 text-gray-700">{c.cost_price ? formatPrice(c.cost_price) : "—"}</td>
                      <td className="p-3 border-b border-gray-100 font-semibold text-[#002FA7]">{formatPrice(c.price)}</td>
                      <td className="p-3 border-b border-gray-100">
                        <span className={`font-mono text-xs ${margin >= 0 ? "text-[#059669]" : "text-[#E60000]"}`}>
                          {formatPrice(margin)} <span className="text-gray-400">({marginPct}%)</span>
                        </span>
                      </td>
                      <td className="p-3 border-b border-gray-100">
                        {c.sold ? (
                          <button onClick={() => onMarkAvailable(c)} className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-gray-700 text-white" data-testid={`sold-${c.id}`}>
                            <CheckCircle2 className="w-3 h-3" /> Vendido
                          </button>
                        ) : (
                          <button onClick={() => openSellDialog(c)} className="text-xs px-2 py-1 border border-gray-300 text-gray-700 hover:border-[#059669] hover:text-[#059669]" data-testid={`avail-${c.id}`}>
                            Em stock
                          </button>
                        )}
                      </td>
                      <td className="p-3 border-b border-gray-100">
                        <button onClick={() => onFeature(c.id)} className={`inline-flex items-center gap-1 text-xs px-2 py-1 border ${c.featured ? "bg-[#E60000] text-white border-[#E60000]" : "bg-white text-gray-700 border-gray-300 hover:border-[#E60000]"}`} data-testid={`feature-${c.id}`}>
                          <Star className={`w-3 h-3 ${c.featured ? "fill-current" : ""}`} /> {c.featured ? "Sim" : "Não"}
                        </button>
                      </td>
                      <td className="p-3 border-b border-gray-100 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setEditing(c)} data-testid={`edit-${c.id}`}><Pencil className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteDialog(c)} className="text-[#E60000] hover:text-[#B30000]" data-testid={`delete-${c.id}`}><Trash2 className="w-4 h-4" /></Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Sell dialog */}
      <Dialog open={!!sellDialog} onOpenChange={(o) => !o && setSellDialog(null)}>
        <DialogContent className="rounded-none" data-testid="sell-dialog">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-2xl tracking-tighter">Marcar como vendido</DialogTitle>
            <DialogDescription>
              {sellDialog && `${sellDialog.brand} ${sellDialog.model} · listado a ${formatPrice(sellDialog.price)}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="sell-price" className="text-xs uppercase tracking-wider font-bold text-gray-600">Preço de venda (€)</Label>
            <Input
              id="sell-price"
              type="number"
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
              className="rounded-none"
              autoFocus
              data-testid="sell-price-input"
            />
            {sellDialog?.cost_price ? (
              <p className="text-xs text-gray-500">
                Custo: {formatPrice(sellDialog.cost_price)} · Lucro estimado: {formatPrice((Number(sellPrice) || 0) - sellDialog.cost_price)}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-none" onClick={() => setSellDialog(null)} data-testid="sell-cancel">Cancelar</Button>
            <Button onClick={confirmSell} disabled={busy} className="rounded-none bg-[#059669] hover:bg-[#047857] text-white" data-testid="sell-confirm">
              {busy ? "A guardar..." : "Confirmar venda"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={!!deleteDialog} onOpenChange={(o) => !o && setDeleteDialog(null)}>
        <DialogContent className="rounded-none" data-testid="delete-dialog">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-2xl tracking-tighter">Eliminar carro</DialogTitle>
            <DialogDescription>
              {deleteDialog && `Tem a certeza que pretende eliminar ${deleteDialog.brand} ${deleteDialog.model}? Esta ação é permanente.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-none" onClick={() => setDeleteDialog(null)} data-testid="delete-cancel">Cancelar</Button>
            <Button onClick={confirmDelete} disabled={busy} className="rounded-none bg-[#E60000] hover:bg-[#B30000] text-white" data-testid="delete-confirm">
              {busy ? "A eliminar..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
