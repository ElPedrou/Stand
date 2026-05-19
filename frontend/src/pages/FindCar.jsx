import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { CheckCircle2, Sparkles, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const FUELS = ["Qualquer", "Gasolina", "Diesel", "Híbrido", "Elétrico", "GPL"];
const TRANS = ["Qualquer", "Manual", "Automática"];
const BODIES = ["Qualquer", "Citadino", "Berlina", "SUV", "Coupé", "Carrinha", "Monovolume"];

export default function FindCar() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "",
    brand: "", model: "",
    year_min: "", year_max: "",
    price_max: "",
    fuel: "Qualquer", transmission: "Qualquer", body_type: "Qualquer",
    km_max: "", notes: "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        year_min: form.year_min ? Number(form.year_min) : null,
        year_max: form.year_max ? Number(form.year_max) : null,
        price_max: form.price_max ? Number(form.price_max) : null,
        km_max: form.km_max ? Number(form.km_max) : null,
        fuel: form.fuel === "Qualquer" ? "" : form.fuel,
        transmission: form.transmission === "Qualquer" ? "" : form.transmission,
        body_type: form.body_type === "Qualquer" ? "" : form.body_type,
      };
      await api.post("/car-requests", payload);
      setDone(true);
      toast.success("Pedido enviado!");
    } catch (err) {
      toast.error("Não foi possível enviar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center" data-testid="find-car-success">
        <CheckCircle2 className="w-14 h-14 text-[#059669] mx-auto" />
        <h1 className="font-display font-black text-3xl tracking-tighter mt-6">Pedido recebido!</h1>
        <p className="text-gray-600 mt-2 max-w-lg mx-auto">
          Obrigado, {form.name.split(" ")[0] || "boa procura"}. A nossa equipa vai procurar o carro certo para si e contactar via {form.email} num prazo de 24-48h.
        </p>
        <div className="flex gap-2 justify-center mt-8">
          <Button onClick={() => navigate("/")} variant="outline" className="rounded-none">Voltar ao início</Button>
          <Button onClick={() => navigate("/carros")} className="rounded-none bg-[#002FA7] hover:bg-[#00227A]">Ver inventário</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10" data-testid="find-car-page">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-[#002FA7] mb-4">
        <ArrowLeft className="w-4 h-4" /> Voltar
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2">
          <span className="inline-flex items-center gap-2 text-xs tracking-[0.15em] uppercase font-bold text-[#E60000]">
            <Sparkles className="w-4 h-4" /> Serviço B2 Motors
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tighter mt-2 leading-[1.05]">
            Encontramos o seu carro por si.
          </h1>
          <p className="text-gray-600 mt-4">
            Diga-nos o que procura — marca, modelo, ano, orçamento — e a nossa equipa encontra a melhor opção, dentro ou fora do nosso stand. Sem custos, sem compromisso.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {["Procura personalizada na nossa rede", "Inspeção técnica + histórico de manutenção", "Negociação e tratamento de documentação", "Garantia incluída em todos os carros"].map((t) => (
              <li key={t} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-[#059669] mt-0.5" /><span>{t}</span></li>
            ))}
          </ul>
        </div>

        <form onSubmit={submit} className="lg:col-span-3 bg-white border border-gray-200 p-6 md:p-8 space-y-5">
          <h2 className="font-display font-bold text-xl tracking-tight">Contacto</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nome *"><Input required value={form.name} onChange={e => set("name", e.target.value)} className="rounded-none" data-testid="fc-name" /></Field>
            <Field label="Email *"><Input required type="email" value={form.email} onChange={e => set("email", e.target.value)} className="rounded-none" data-testid="fc-email" /></Field>
            <Field label="Telefone"><Input value={form.phone} onChange={e => set("phone", e.target.value)} className="rounded-none" data-testid="fc-phone" /></Field>
            <Field label="Orçamento máx. (€)"><Input type="number" value={form.price_max} onChange={e => set("price_max", e.target.value)} className="rounded-none" data-testid="fc-price" /></Field>
          </div>

          <h2 className="font-display font-bold text-xl tracking-tight pt-2">O carro que procura</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Marca"><Input placeholder="Ex: BMW" value={form.brand} onChange={e => set("brand", e.target.value)} className="rounded-none" data-testid="fc-brand" /></Field>
            <Field label="Modelo"><Input placeholder="Ex: Série 3" value={form.model} onChange={e => set("model", e.target.value)} className="rounded-none" data-testid="fc-model" /></Field>
            <Field label="Ano mín."><Input type="number" value={form.year_min} onChange={e => set("year_min", e.target.value)} className="rounded-none" data-testid="fc-year-min" /></Field>
            <Field label="Ano máx."><Input type="number" value={form.year_max} onChange={e => set("year_max", e.target.value)} className="rounded-none" data-testid="fc-year-max" /></Field>
            <Field label="Km máx."><Input type="number" value={form.km_max} onChange={e => set("km_max", e.target.value)} className="rounded-none" data-testid="fc-km" /></Field>
            <Field label="Combustível">
              <Select value={form.fuel} onValueChange={v => set("fuel", v)}>
                <SelectTrigger className="rounded-none" data-testid="fc-fuel"><SelectValue /></SelectTrigger>
                <SelectContent>{FUELS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Caixa">
              <Select value={form.transmission} onValueChange={v => set("transmission", v)}>
                <SelectTrigger className="rounded-none" data-testid="fc-trans"><SelectValue /></SelectTrigger>
                <SelectContent>{TRANS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Carroçaria">
              <Select value={form.body_type} onValueChange={v => set("body_type", v)}>
                <SelectTrigger className="rounded-none" data-testid="fc-body"><SelectValue /></SelectTrigger>
                <SelectContent>{BODIES.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Notas (opcional)">
            <Textarea rows={4} placeholder="Cor preferida, extras desejados, prazo..." value={form.notes} onChange={e => set("notes", e.target.value)} className="rounded-none" data-testid="fc-notes" />
          </Field>

          <Button type="submit" disabled={submitting} className="w-full rounded-none bg-[#E60000] hover:bg-[#B30000] h-12 font-bold tracking-wide" data-testid="fc-submit">
            {submitting ? "A enviar..." : "Procurar o meu carro"}
          </Button>
          <p className="text-xs text-gray-500 text-center">Resposta em 24-48h · Sem custos · Sem compromisso</p>
        </form>
      </div>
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
