import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ArrowRight, ShieldCheck, BadgeCheck, Banknote } from "lucide-react";
import api from "../lib/api";
import { Button } from "../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import CarCard from "../components/CarCard";

const HERO_BG = "https://images.unsplash.com/photo-1762077656289-fd2b6837ac9b?crop=entropy&cs=srgb&fm=jpg&w=2000&q=80";

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [brands, setBrands] = useState([]);
  const [brand, setBrand] = useState("all");
  const [price, setPrice] = useState("all");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/cars", { params: { featured: true, limit: 6 } }).then(({ data }) => setFeatured(data.items)).catch(() => {});
    api.get("/cars/brands").then(({ data }) => setBrands(data)).catch(() => {});
  }, []);

  const search = () => {
    const params = new URLSearchParams();
    if (brand !== "all") params.set("brand", brand);
    if (price !== "all") params.set("price_max", price);
    navigate(`/carros?${params.toString()}`);
  };

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative" data-testid="hero-section">
        <div className="absolute inset-0">
          <img src={HERO_BG} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 hero-overlay" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-36">
          <span className="inline-block text-xs tracking-[0.25em] uppercase font-bold text-white/80 mb-4">B2 Motors · Stand Automóvel</span>
          <h1 className="font-display font-black text-white text-4xl sm:text-5xl lg:text-6xl tracking-tighter max-w-3xl leading-[1.05]">
            Encontre o carro<br/>certo para si.
          </h1>
          <p className="mt-4 text-white/80 max-w-xl text-base sm:text-lg">
            O nosso inventário de carros usados e seminovos cuidadosamente selecionados, com garantia e financiamento.
          </p>

          {/* Search box */}
          <div className="mt-10 bg-white border-2 border-white p-2 md:p-3 grid grid-cols-1 md:grid-cols-4 gap-2 max-w-4xl shadow-2xl">
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="rounded-none border-gray-200" data-testid="hero-brand-select"><SelectValue placeholder="Marca" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as marcas</SelectItem>
                {brands.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={price} onValueChange={setPrice}>
              <SelectTrigger className="rounded-none border-gray-200 md:col-span-2" data-testid="hero-price-select"><SelectValue placeholder="Preço até" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Qualquer preço</SelectItem>
                <SelectItem value="10000">Até 10.000 €</SelectItem>
                <SelectItem value="20000">Até 20.000 €</SelectItem>
                <SelectItem value="30000">Até 30.000 €</SelectItem>
                <SelectItem value="50000">Até 50.000 €</SelectItem>
                <SelectItem value="100000">Até 100.000 €</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={search} className="rounded-none bg-[#E60000] hover:bg-[#B30000] text-white h-12 font-bold tracking-wide" data-testid="hero-search-btn">
              <Search className="w-4 h-4 mr-2" /> Pesquisar
            </Button>
          </div>
        </div>
      </section>

      {/* BRANDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16" data-testid="brands-section">
        <div className="flex items-end justify-between mb-8">
          <div>
            <span className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500">Marcas populares</span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">Procure por marca</h2>
          </div>
          <Link to="/carros" className="text-sm font-semibold text-[#002FA7] hover:underline inline-flex items-center gap-1">
            Ver todos <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {brands.slice(0, 12).map((b) => (
            <Link key={b} to={`/carros?brand=${encodeURIComponent(b)}`} className="bg-white border border-gray-200 hover:border-gray-900 px-4 py-6 text-center transition-colors" data-testid={`brand-tile-${b}`}>
              <span className="font-display font-semibold text-sm tracking-tight text-gray-900">{b}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="bg-gray-50 py-16" data-testid="featured-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-xs tracking-[0.15em] uppercase font-bold text-[#E60000]">Destaques</span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">Carros em destaque</h2>
            </div>
            <Link to="/carros" className="text-sm font-semibold text-[#002FA7] hover:underline inline-flex items-center gap-1">
              Ver todos <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((c) => <CarCard key={c.id} car={c} />)}
          </div>
        </div>
      </section>

      {/* FIND MY CAR */}
      <section className="bg-gray-900 text-white" data-testid="findcar-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-block text-xs tracking-[0.25em] uppercase font-bold text-[#E60000]">Serviço B2 Motors</span>
            <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter mt-2 leading-[1.05]">Encontramos o seu carro por si.</h2>
            <p className="text-white/70 mt-4 max-w-lg">
              Não vê o que procura? Diga-nos a marca, modelo, ano e orçamento — e nós procuramos o carro certo na nossa rede de stands e leilões. Sem custos.
            </p>
            <Link to="/encontrar-carro" className="inline-flex items-center gap-2 mt-8 bg-[#E60000] hover:bg-[#B30000] text-white font-bold tracking-wide px-6 h-12 transition-colors" data-testid="findcar-cta">
              Procurar carro <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { t: "Procura personalizada", d: "Encontramos por marca, modelo, ano, cor e orçamento." },
              { t: "Inspeção técnica", d: "Cada carro com histórico de manutenção verificado." },
              { t: "Garantia incluída", d: "Mínimo 12 meses em todos os carros entregues." },
              { t: "Sem compromisso", d: "Resposta em 24-48h, sem qualquer custo." },
            ].map((b) => (
              <li key={b.t} className="border border-white/15 p-5">
                <div className="font-display font-semibold text-base">{b.t}</div>
                <div className="text-sm text-white/60 mt-1">{b.d}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* PARTNERS / ADVERTISE */}
      <section className="bg-[#002FA7] text-white" data-testid="partners-section">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <span className="text-xs tracking-[0.25em] uppercase font-bold text-white/70">Stands parceiros</span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight mt-2">Outros stands? Anunciem connosco.</h2>
            <p className="text-white/80 mt-2 max-w-2xl text-sm sm:text-base">
              Somos um stand privado mas abrimos a montra a outros profissionais. Coloque os seus carros à frente de compradores qualificados.
            </p>
          </div>
          <a
            href="mailto:geral@b2motors.pt?subject=Anunciar%20no%20B2%20Motors"
            className="inline-flex items-center justify-center bg-white text-[#002FA7] font-bold tracking-wide px-6 h-12 hover:bg-gray-100 transition-colors"
            data-testid="partners-cta"
          >
            Falar com a equipa
          </a>
        </div>
      </section>

      {/* TRUST */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20" data-testid="trust-section">
        <span className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500">Porquê B2 Motors</span>
        <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight mb-10">Compre com confiança</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: ShieldCheck, title: "Garantia incluída", desc: "Todos os carros incluem garantia mínima de 12 meses." },
            { icon: BadgeCheck, title: "Verificação 150 pontos", desc: "Cada veículo é inspecionado antes de ser publicado." },
            { icon: Banknote, title: "Financiamento", desc: "Soluções flexíveis adaptadas ao seu orçamento." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="border border-gray-200 p-6">
              <Icon className="w-7 h-7 text-[#002FA7]" />
              <h3 className="mt-4 font-display font-semibold text-lg">{title}</h3>
              <p className="mt-2 text-sm text-gray-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
