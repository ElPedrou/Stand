import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

function formatErr(detail) {
  if (!detail) return "Erro ao iniciar sessão";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map(e => e?.msg || JSON.stringify(e)).join(", ");
  return String(detail);
}

export default function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@standauto.pt");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await login(email, password);
      toast.success("Bem-vindo!");
      navigate("/admin");
    } catch (err) {
      const msg = formatErr(err.response?.data?.detail) || err.message;
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 bg-gray-50" data-testid="admin-login-page">
      <div className="w-full max-w-md bg-white border border-gray-200 p-8">
        <div className="w-12 h-12 bg-[#002FA7] flex items-center justify-center mb-4">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <h1 className="font-display font-black text-2xl tracking-tight">Área Administrativa</h1>
        <p className="text-sm text-gray-600 mt-1">Inicie sessão para gerir o inventário.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email" className="text-xs uppercase tracking-wider font-bold text-gray-600">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-none mt-2" required data-testid="login-email" />
          </div>
          <div>
            <Label htmlFor="password" className="text-xs uppercase tracking-wider font-bold text-gray-600">Password</Label>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-none mt-2" required data-testid="login-password" />
          </div>
          {error && <p className="text-sm text-[#E60000]" data-testid="login-error">{error}</p>}
          <Button type="submit" disabled={submitting} className="w-full rounded-none bg-[#002FA7] hover:bg-[#00227A] h-12 font-bold tracking-wide" data-testid="login-submit">
            <Lock className="w-4 h-4 mr-2" /> {submitting ? "A entrar..." : "Entrar"}
          </Button>
        </form>
      </div>
    </div>
  );
}
