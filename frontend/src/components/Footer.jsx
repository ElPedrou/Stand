export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-20" data-testid="site-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2">
          <div className="font-display font-black text-2xl text-white tracking-tighter mb-2">StandAuto</div>
          <p className="text-sm text-gray-400 max-w-sm">
            O maior stand virtual em Portugal. Carros usados e seminovos certificados, com garantia e financiamento.
          </p>
        </div>
        <div>
          <div className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500 mb-3">Empresa</div>
          <ul className="space-y-2 text-sm">
            <li><a href="#" className="hover:text-white">Sobre</a></li>
            <li><a href="#" className="hover:text-white">Lojas</a></li>
            <li><a href="#" className="hover:text-white">Contactos</a></li>
          </ul>
        </div>
        <div>
          <div className="text-xs tracking-[0.15em] uppercase font-bold text-gray-500 mb-3">Apoio</div>
          <ul className="space-y-2 text-sm">
            <li><a href="#" className="hover:text-white">Garantia</a></li>
            <li><a href="#" className="hover:text-white">Financiamento</a></li>
            <li><a href="#" className="hover:text-white">FAQ</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        © {new Date().getFullYear()} StandAuto · Todos os direitos reservados
      </div>
    </footer>
  );
}
