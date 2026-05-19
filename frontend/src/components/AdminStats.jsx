import { useEffect, useState } from "react";
import api, { formatPrice } from "../lib/api";
import { Car, ShoppingCart, Wallet, TrendingUp, Star, ShieldCheck, Inbox, BarChart3, Fuel } from "lucide-react";

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get("/admin/stats").then(({ data }) => setStats(data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading || !stats) return <div className="p-8 text-gray-500">A carregar estatísticas...</div>;

  const cards = [
    { label: "Total de Carros", value: stats.total_cars, icon: Car, color: "#002FA7" },
    { label: "Em Stock", value: stats.in_stock, icon: ShoppingCart, color: "#002FA7" },
    { label: "Vendidos", value: stats.sold, icon: TrendingUp, color: "#059669" },
    { label: "Em Destaque", value: stats.featured, icon: Star, color: "#E60000" },
    { label: "Garantias ativas", value: stats.warranty_active, icon: ShieldCheck, color: "#059669" },
    { label: "Pedidos pendentes", value: stats.pending_requests, icon: Inbox, color: "#E60000" },
  ];

  const money = [
    { label: "Investido (total)", value: formatPrice(stats.invested), sub: `Stock: ${formatPrice(stats.invested_stock)}` },
    { label: "Receita (vendidos)", value: formatPrice(stats.revenue), sub: `Investido vendido: ${formatPrice(stats.invested_sold)}` },
    { label: "Lucro realizado", value: formatPrice(stats.realized_profit), sub: "Receita − custo dos vendidos", positive: stats.realized_profit >= 0 },
    { label: "Lucro potencial", value: formatPrice(stats.potential_profit), sub: `Margem média ${stats.avg_margin_pct}%`, positive: stats.potential_profit >= 0 },
    { label: "Valor em montra", value: formatPrice(stats.listed_value), sub: `Preço médio ${formatPrice(stats.avg_price)}` },
  ];

  return (
    <div className="space-y-8" data-testid="admin-stats">
      <section>
        <h2 className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500 mb-3">Inventário</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-0 border-l border-t border-gray-200">
          {cards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white border-r border-b border-gray-200 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs tracking-wider uppercase text-gray-500 font-bold">{label}</span>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              <div className="font-display font-black text-3xl mt-3 text-gray-900">{value}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500 mb-3">Financeiro</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-0 border-l border-t border-gray-200">
          {money.map((m) => (
            <div key={m.label} className="bg-white border-r border-b border-gray-200 p-5">
              <div className="text-xs tracking-wider uppercase text-gray-500 font-bold flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5" /> {m.label}
              </div>
              <div className={`font-display font-black text-2xl mt-2 ${m.positive === false ? "text-[#E60000]" : "text-gray-900"}`}>
                {m.value}
              </div>
              <div className="text-xs text-gray-500 mt-1">{m.sub}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="border border-gray-200 bg-white">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#002FA7]" />
            <h3 className="font-display font-bold text-sm tracking-tight">Distribuição por marca</h3>
          </div>
          <div className="p-5 space-y-3">
            {stats.by_brand.slice(0, 8).map((b) => {
              const max = stats.by_brand[0]?.count || 1;
              const pct = (b.count / max) * 100;
              return (
                <div key={b.brand} data-testid={`brand-row-${b.brand}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{b.brand}</span>
                    <span className="font-mono text-xs text-gray-600">{b.count} · {formatPrice(b.value)}</span>
                  </div>
                  <div className="mt-1 h-1.5 bg-gray-100">
                    <div className="h-full bg-[#002FA7]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {stats.by_brand.length === 0 && <p className="text-sm text-gray-500">Sem dados.</p>}
          </div>
        </div>

        <div className="border border-gray-200 bg-white">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center gap-2">
            <Fuel className="w-4 h-4 text-[#002FA7]" />
            <h3 className="font-display font-bold text-sm tracking-tight">Distribuição por combustível</h3>
          </div>
          <div className="p-5 space-y-3">
            {stats.by_fuel.map((b) => {
              const max = stats.by_fuel[0]?.count || 1;
              const pct = (b.count / max) * 100;
              return (
                <div key={b.fuel}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{b.fuel}</span>
                    <span className="font-mono text-xs text-gray-600">{b.count}</span>
                  </div>
                  <div className="mt-1 h-1.5 bg-gray-100">
                    <div className="h-full bg-[#E60000]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {stats.by_fuel.length === 0 && <p className="text-sm text-gray-500">Sem dados.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
