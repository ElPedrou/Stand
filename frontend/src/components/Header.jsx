import { Link, NavLink, useNavigate } from "react-router-dom";
import { Heart, Scale, User, LogOut, Car as CarIcon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFavorites } from "../context/FavoritesContext";
import { useCompare } from "../context/CompareContext";
import { Button } from "./ui/button";

export default function Header() {
  const { user, logout } = useAuth();
  const { favorites } = useFavorites();
  const { compare } = useCompare();
  const navigate = useNavigate();

  const navLink = ({ isActive }) =>
    `text-sm font-medium tracking-tight transition-colors ${isActive ? "text-[#002FA7]" : "text-gray-700 hover:text-[#002FA7]"}`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200" data-testid="site-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
          <div className="w-9 h-9 bg-[#002FA7] flex items-center justify-center">
            <CarIcon className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-black text-xl tracking-tighter">B2 Motors</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <NavLink to="/carros" className={navLink} data-testid="nav-comprar">Comprar</NavLink>
          <NavLink to="/encontrar-carro" className={navLink} data-testid="nav-encontrar">Encontrar Carro</NavLink>
          <NavLink to="/favoritos" className={navLink} data-testid="nav-favoritos">
            Favoritos {favorites.length > 0 && <span className="ml-1 text-xs bg-[#E60000] text-white px-1.5 py-0.5 rounded-sm">{favorites.length}</span>}
          </NavLink>
          <NavLink to="/comparar" className={navLink} data-testid="nav-comparar">
            Comparar {compare.length > 0 && <span className="ml-1 text-xs bg-[#002FA7] text-white px-1.5 py-0.5 rounded-sm">{compare.length}</span>}
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          {user && user.role === "admin" ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate("/admin")} data-testid="header-admin-btn">
                <User className="w-4 h-4 mr-1" /> Admin
              </Button>
              <Button variant="outline" size="sm" onClick={async () => { await logout(); navigate("/"); }} data-testid="header-logout-btn">
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => navigate("/admin/login")} className="rounded-none border-gray-300" data-testid="header-login-btn">
              Entrar
            </Button>
          )}
        </div>
      </div>
      {/* Mobile nav */}
      <div className="md:hidden border-t border-gray-100 px-4 py-2 flex items-center gap-4 text-sm">
        <NavLink to="/carros" className={navLink} data-testid="mnav-comprar">Comprar</NavLink>
        <NavLink to="/favoritos" className={navLink} data-testid="mnav-favoritos">
          <Heart className="w-4 h-4 inline" /> {favorites.length}
        </NavLink>
        <NavLink to="/comparar" className={navLink} data-testid="mnav-comparar">
          <Scale className="w-4 h-4 inline" /> {compare.length}
        </NavLink>
      </div>
    </header>
  );
}
