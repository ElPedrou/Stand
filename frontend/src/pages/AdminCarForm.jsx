import { useState } from "react";
import api, { imgUrl } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import { ArrowLeft, Upload, X } from "lucide-react";
import { toast } from "sonner";

const FUELS = ["Gasolina", "Diesel", "Híbrido", "Elétrico", "GPL"];
const TRANS = ["Manual", "Automática"];
const BODIES = ["Citadino", "Berlina", "SUV", "Coupé", "Carrinha", "Monovolume"];

export default function CarForm({ initial, onDone, onCancel }) {
  const [form, setForm] = useState(() => initial ?? {
    brand: "", model: "", year: new Date().getFullYear(), price: 0, km: 0,
    fuel: "Diesel", transmission: "Manual", body_type: "Berlina", doors: 5,
    power_hp: 0, color: "", location: "Lisboa", description: "", images: [], featured: false,
    cost_price: 0, warranty_until: "", sold: false, sold_price: null, sold_at: null,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const f of files) {
        const fd = new FormData();
        fd.append("file", f);
        const { data } = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
        uploaded.push(data.path);
      }
      set("images", [...form.images, ...uploaded]);
      toast.success(`${uploaded.length} imagem(ns) carregada(s)`);
    } catch (err) {
      toast.error("Erro ao carregar imagens");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removeImage = (idx) => {
    set("images", form.images.filter((_, i) => i !== idx));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        year: Number(form.year), price: Number(form.price), km: Number(form.km),
        doors: Number(form.doors), power_hp: Number(form.power_hp),
        cost_price: Number(form.cost_price) || 0,
        warranty_until: form.warranty_until || null,
        sold: !!form.sold,
        sold_price: form.sold_price === "" || form.sold_price == null ? null : Number(form.sold_price),
        sold_at: form.sold_at || null,
      };
      if (initial?.id) {
        await api.patch(`/cars/${initial.id}`, payload);
        toast.success("Carro atualizado");
      } else {
        await api.post("/cars", payload);
        toast.success("Carro criado");
      }
      onDone();
    } catch (err) {
      toast.error("Erro ao guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="admin-car-form">
      <button onClick={onCancel} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-[#002FA7] mb-4" data-testid="form-back">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>
      <h1 className="font-display font-black text-3xl tracking-tighter mb-6">{initial ? "Editar carro" : "Novo carro"}</h1>

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-gray-200 p-6">
          <Field label="Marca"><Input value={form.brand} onChange={e => set("brand", e.target.value)} required className="rounded-none" data-testid="form-brand" /></Field>
          <Field label="Modelo"><Input value={form.model} onChange={e => set("model", e.target.value)} required className="rounded-none" data-testid="form-model" /></Field>
          <Field label="Ano"><Input type="number" value={form.year} onChange={e => set("year", e.target.value)} required className="rounded-none" data-testid="form-year" /></Field>
          <Field label="Preço (€)"><Input type="number" value={form.price} onChange={e => set("price", e.target.value)} required className="rounded-none" data-testid="form-price" /></Field>
          <Field label="Quilómetros"><Input type="number" value={form.km} onChange={e => set("km", e.target.value)} required className="rounded-none" data-testid="form-km" /></Field>
          <Field label="Potência (cv)"><Input type="number" value={form.power_hp} onChange={e => set("power_hp", e.target.value)} className="rounded-none" data-testid="form-power" /></Field>
          <Field label="Combustível">
            <Select value={form.fuel} onValueChange={v => set("fuel", v)}>
              <SelectTrigger className="rounded-none" data-testid="form-fuel"><SelectValue /></SelectTrigger>
              <SelectContent>{FUELS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Caixa">
            <Select value={form.transmission} onValueChange={v => set("transmission", v)}>
              <SelectTrigger className="rounded-none" data-testid="form-trans"><SelectValue /></SelectTrigger>
              <SelectContent>{TRANS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Carroçaria">
            <Select value={form.body_type} onValueChange={v => set("body_type", v)}>
              <SelectTrigger className="rounded-none" data-testid="form-body"><SelectValue /></SelectTrigger>
              <SelectContent>{BODIES.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Portas"><Input type="number" value={form.doors} onChange={e => set("doors", e.target.value)} className="rounded-none" data-testid="form-doors" /></Field>
          <Field label="Cor"><Input value={form.color} onChange={e => set("color", e.target.value)} className="rounded-none" data-testid="form-color" /></Field>
          <Field label="Localização"><Input value={form.location} onChange={e => set("location", e.target.value)} className="rounded-none" data-testid="form-location" /></Field>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white border border-gray-200 p-6">
          <Field label="Preço de custo (€)"><Input type="number" value={form.cost_price ?? 0} onChange={e => set("cost_price", e.target.value)} className="rounded-none" data-testid="form-cost" /></Field>
          <Field label="Garantia válida até"><Input type="date" value={form.warranty_until ? form.warranty_until.slice(0,10) : ""} onChange={e => set("warranty_until", e.target.value ? new Date(e.target.value).toISOString() : "")} className="rounded-none" data-testid="form-warranty" /></Field>
          <Field label="Preço de venda (se vendido)"><Input type="number" value={form.sold_price ?? ""} onChange={e => set("sold_price", e.target.value)} className="rounded-none" data-testid="form-sold-price" /></Field>
        </div>

        <div className="bg-white border border-gray-200 p-6">
          <Label className="text-xs uppercase tracking-wider font-bold text-gray-600">Descrição</Label>
          <Textarea value={form.description} onChange={e => set("description", e.target.value)} rows={5} className="rounded-none mt-2" data-testid="form-description" />
        </div>

        <div className="bg-white border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <Label className="text-xs uppercase tracking-wider font-bold text-gray-600">Imagens</Label>
            <label className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 hover:border-gray-900 cursor-pointer text-sm" data-testid="form-upload-label">
              <Upload className="w-4 h-4" />
              {uploading ? "A carregar..." : "Carregar imagens"}
              <input type="file" accept="image/*" multiple className="hidden" onChange={onFileChange} disabled={uploading} data-testid="form-upload-input" />
            </label>
          </div>
          {form.images.length === 0 ? (
            <p className="text-sm text-gray-500 mt-3">Nenhuma imagem ainda. Adicione pelo menos uma.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {form.images.map((src, i) => (
                <div key={i} className="relative group">
                  <img src={imgUrl(src)} alt="" className="w-full h-24 object-cover" />
                  <button type="button" onClick={() => removeImage(i)} className="absolute top-1 right-1 bg-white border border-gray-300 w-7 h-7 flex items-center justify-center opacity-0 group-hover:opacity-100" data-testid={`form-remove-img-${i}`}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between bg-white border border-gray-200 p-6">
          <div>
            <Label className="text-sm font-semibold">Em destaque</Label>
            <p className="text-xs text-gray-500 mt-1">Aparece na homepage e no topo da listagem.</p>
          </div>
          <Switch checked={form.featured} onCheckedChange={v => set("featured", v)} data-testid="form-featured" />
        </div>

        <div className="flex items-center justify-between bg-white border border-gray-200 p-6">
          <div>
            <Label className="text-sm font-semibold">Vendido</Label>
            <p className="text-xs text-gray-500 mt-1">Quando ativo, conta para receita e lucro realizado.</p>
          </div>
          <Switch checked={!!form.sold} onCheckedChange={v => { set("sold", v); if (v && !form.sold_at) set("sold_at", new Date().toISOString()); }} data-testid="form-sold" />
        </div>

        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" onClick={onCancel} className="rounded-none" data-testid="form-cancel">Cancelar</Button>
          <Button type="submit" disabled={saving} className="rounded-none bg-[#002FA7] hover:bg-[#00227A] h-11 px-6" data-testid="form-save">
            {saving ? "A guardar..." : "Guardar"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider font-bold text-gray-600">{label}</Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}
