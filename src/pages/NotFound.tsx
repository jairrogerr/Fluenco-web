import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Home } from "lucide-react";
import { ParisScene } from "@/components/brand/Illustrations";
import { Wordmark } from "@/components/brand/Logo";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile } = useAuth();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  const handleVoltar = () => {
    if (profile?.role === "professor") navigate("/professor");
    else if (profile?.role === "admin") navigate("/admin");
    else if (profile?.role === "aluno") navigate("/aluno");
    else navigate("/");
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background p-6 text-center">
      <div className="w-full max-w-md animate-fade-up space-y-6">
        <Wordmark className="text-2xl" />
        <div className="relative overflow-hidden rounded-3xl border border-border shadow-lift">
          <ParisScene className="h-44 w-full" />
          <span className="absolute left-4 top-3 text-6xl font-extrabold tracking-tighter text-primary/90">404</span>
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-primary">Oops ! Cette page n'existe pas.</h1>
          <p className="text-sm text-muted-foreground">A página que você procura não existe ou foi movida.</p>
        </div>
        <button onClick={handleVoltar} className="btn btn-primary btn-lg w-full sm:w-auto">
          <Home className="h-5 w-5" />
          Voltar ao início
        </button>
      </div>
    </div>
  );
};

export default NotFound;
