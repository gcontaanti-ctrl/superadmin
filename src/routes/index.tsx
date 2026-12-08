import { useState, useEffect, lazy, Suspense, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Sidebar } from "@/components/executive/Sidebar";
import { KpiCards } from "@/components/executive/KpiCards";
const PaymentMethodsCard = lazy(() => import("@/components/executive/PaymentMethodsCard").then(m => ({ default: m.PaymentMethodsCard })));
const VendasPorBandeiraModule = lazy(() => import("@/components/executive/VendasPorBandeiraModule").then(m => ({ default: m.VendasPorBandeiraModule })));
const ComparativoDiarioModule = lazy(() => import("@/components/executive/ComparativoDiarioModule").then(m => ({ default: m.ComparativoDiarioModule })));
const DepartmentMarginPanel = lazy(() => import("@/components/executive/DepartmentMarginPanel").then(m => ({ default: m.DepartmentMarginPanel })));
const StoreRanking = lazy(() => import("@/components/executive/StoreRanking").then(m => ({ default: m.StoreRanking })));
const CategoryBreakdown = lazy(() => import("@/components/executive/CategoryBreakdown").then(m => ({ default: m.CategoryBreakdown })));
const ProductTracking = lazy(() => import("@/components/executive/ProductTracking").then(m => ({ default: m.ProductTracking })));
const FinancialModule = lazy(() => import("@/components/executive/FinancialModule").then(m => ({ default: m.FinancialModule })));
const CommercialModule = lazy(() => import("@/components/executive/CommercialModule").then(m => ({ default: m.CommercialModule })));
const PurchasesModule = lazy(() => import("@/components/executive/PurchasesModule").then(m => ({ default: m.PurchasesModule })));
const DatabaseSettings = lazy(() => import("@/components/executive/DatabaseSettings").then(m => ({ default: m.DatabaseSettings })));
const Estoque = lazy(() => import("@/components/executive/Estoque").then(m => ({ default: m.Estoque })));
const AccountingModule = lazy(() => import("@/components/executive/AccountingModule").then(m => ({ default: m.AccountingModule })));
const AuditorFiscalModule = lazy(() => import("@/components/executive/AuditorFiscalModule").then(m => ({ default: m.AuditorFiscalModule })));
const GerencialModule = lazy(() => import("@/components/executive/GerencialModule").then(m => ({ default: m.GerencialModule })));
const PromocoesModule = lazy(() => import("@/components/executive/PromocoesModule").then(m => ({ default: m.PromocoesModule })));
const SalesCampaignsModule = lazy(() => import("@/components/executive/SalesCampaignsModule").then(m => ({ default: m.SalesCampaignsModule })));
const ValidadeCritica = lazy(() => import("@/components/executive/ValidadeCritica").then(m => ({ default: m.ValidadeCritica })));
const XmlCompareModule = lazy(() => import("@/components/executive/XmlCompareModule").then(m => ({ default: m.XmlCompareModule })));
const CybertechAdminModule = lazy(() => import("@/components/executive/CybertechAdminModule").then(m => ({ default: m.CybertechAdminModule })));
const RupturasModule = lazy(() => import("@/components/executive/RupturasModule").then(m => ({ default: m.RupturasModule })));
const EntradasModule = lazy(() => import("@/components/executive/EntradasModule").then(m => ({ default: m.EntradasModule })));
const AiReportModule = lazy(() => import("@/components/executive/AiReportModule").then(m => ({ default: m.AiReportModule })));
const SmartCatalogAuditor = lazy(() => import("@/components/executive/SmartCatalogAuditor").then(m => ({ default: m.SmartCatalogAuditor })));
const MetasGerenciaisModule = lazy(() => import("@/components/executive/MetasGerenciaisModule").then(m => ({ default: m.MetasGerenciaisModule })));
const SugestoesComprasModule = lazy(() => import("@/components/executive/SugestoesComprasModule").then(m => ({ default: m.SugestoesComprasModule })));
const ConsultorCompraModule = lazy(() => import("@/components/executive/ConsultorCompraModule").then(m => ({ default: m.ConsultorCompraModule })));
const PainelGerenteMobileModule = lazy(() => import("@/components/executive/PainelGerenteMobileModule").then(m => ({ default: m.PainelGerenteMobileModule })));
const PedidosCompradoresModule = lazy(() => import("@/components/executive/PedidosCompradoresModule").then(m => ({ default: m.PedidosCompradoresModule })));
const UserManagementModule = lazy(() => import("@/components/executive/UserManagementModule").then(m => ({ default: m.UserManagementModule })));
const ContasPagarModule = lazy(() => import("@/components/executive/ContasPagarModule").then(m => ({ default: m.ContasPagarModule })));
const DreDespesasModule = lazy(() => import("@/components/executive/DreDespesasModule").then(m => ({ default: m.DreDespesasModule })));
const AtacarejoModule = lazy(() => import("@/components/executive/AtacarejoModule").then(m => ({ default: m.AtacarejoModule })));
const CentralRelatoriosModule = lazy(() => import("@/components/executive/CentralRelatoriosModule").then(m => ({ default: m.CentralRelatoriosModule })));
const FornecedorCompraVendaModule = lazy(() => import("@/components/executive/FornecedorCompraVendaModule").then(m => ({ default: m.FornecedorCompraVendaModule })));
const CalendarioPagamentosModule = lazy(() => import("@/components/executive/CalendarioPagamentosModule").then(m => ({ default: m.CalendarioPagamentosModule })));
const AvariasModule = lazy(() => import("@/components/executive/AvariasModule").then(m => ({ default: m.AvariasModule })));
import { WhatsNewModal, SYSTEM_VERSION } from "@/components/executive/WhatsNewModal";
import { ThemeToggle } from "@/components/executive/ThemeToggle";
import { useTheme } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";
import { Toaster, toast } from "sonner";
import { 
  Building2, Package, Database, Shield, ShieldCheck, HelpCircle, BarChart3, Calendar, Loader2, LockKeyhole, LogIn, LogOut,
  Menu, X, Sparkles, Settings, Eye, EyeOff, User, Lock, LayoutDashboard, ShoppingBag, CreditCard, Wallet,
  UserPlus, CheckCircle2, Clock, Store, ArrowLeft, AlertTriangle, ChevronDown, ChevronRight
} from "lucide-react";
import { nav } from "@/components/executive/Sidebar";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

const fmtLocalDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const getTodayStr = () => fmtLocalDate(new Date());
const getMonthStartStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

function Dashboard() {
  const { theme, isDark } = useTheme();
  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem("horus_session_user") : null;
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authChecked, setAuthChecked] = useState(true);
  const [authenticated, setAuthenticated] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' ? !!localStorage.getItem("horus_session_user") : false;
    } catch {
      return false;
    }
  });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  
  const isSuperAdmin = currentUser?.role === "superadmin" || 
    currentUser?.username?.toLowerCase() === "cristiano" || 
    currentUser?.permissions?.includes("*");

  // Inicia sempre na Visão Geral completa, no celular e no computador
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return localStorage.getItem("horus_active_tab") || "visao-geral";
    } catch {
      return "visao-geral";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("horus_active_tab", activeTab);
    } catch {}
  }, [activeTab]);
  const viewMode = "real";
  const [selectedStore, setSelectedStore] = useState("todas");
  const [startDate, setStartDate] = useState<string>(getMonthStartStr());
  const [endDate, setEndDate] = useState<string>(getTodayStr());
  const [datePreset, setDatePreset] = useState<string>("mes");
  const [showRegisteredStores, setShowRegisteredStores] = useState(false);

  const applyDatePreset = (preset: string) => {
    const today = new Date();
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    let s = startDate;
    let e = fmt(today);
    let label = "Personalizado";

    if (preset === "dia") {
      s = fmt(today);
      e = fmt(today);
      label = "Hoje (Dia)";
    } else if (preset === "ontem") {
      const y = new Date(today);
      y.setDate(today.getDate() - 1);
      s = fmt(y);
      e = fmt(y);
      label = "Ontem";
    } else if (preset === "semana") {
      const w = new Date(today);
      w.setDate(today.getDate() - 6);
      s = fmt(w);
      e = fmt(today);
      label = "Semana (7 dias)";
    } else if (preset === "mes") {
      s = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-01`;
      e = fmt(today);
      label = "Mês Atual";
    } else if (preset === "mes-anterior") {
      const firstPrev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastPrev = new Date(today.getFullYear(), today.getMonth(), 0);
      s = fmt(firstPrev);
      e = fmt(lastPrev);
      label = "Mês Anterior";
    } else if (preset === "30dias") {
      const d30 = new Date(today);
      d30.setDate(today.getDate() - 30);
      s = fmt(d30);
      e = fmt(today);
      label = "Últimos 30 dias";
    }

    setDatePreset(preset);
    if (preset !== "personalizado") {
      setStartDate(s);
      setEndDate(e);
      toast.success(`Período: ${label}`);
    }
  };
  const [dbLojas, setDbLojas] = useState<any[]>([]);
  const [dbEstoque, setDbEstoque] = useState<any[]>([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);

  // Exibe novidades do sistema automaticamente se for o primeiro login pós-atualização
  useEffect(() => {
    if (authenticated) {
      try {
        const lastSeen = localStorage.getItem("horus_last_seen_version");
        if (lastSeen !== SYSTEM_VERSION) {
          setIsWhatsNewOpen(true);
        }
      } catch (_) {}
    }
  }, [authenticated]);

  // Redireciona para o primeiro módulo liberado caso o usuário não tenha acesso à aba atual
  useEffect(() => {
    if (!currentUser || isSuperAdmin) return;
    const perms = Array.isArray(currentUser.permissions) ? currentUser.permissions : [];
    const hasAccess = perms.includes(activeTab) || (activeTab === "dre-despesas" && perms.includes("contas-pagar"));
    if (perms.length > 0 && !hasAccess) {
      setActiveTab(perms[0]);
    }
  }, [currentUser, activeTab, isSuperAdmin]);

  useEffect(() => {
    if (!authenticated) return;
    const performSync = () => {
      Promise.all([
        fetch('/api/empresas').then(res => res.json()).then(data => { if (!data.error && Array.isArray(data)) setDbLojas(data); }),
        fetch('/api/estoque').then(res => res.json()).then(data => { if (!data.error && Array.isArray(data)) setDbEstoque(data); })
      ]).then(() => {
        const date = new Date();
        const formatted = date.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        setLastSyncTime(formatted);
      }).catch(err => {
        console.error("Falha ao sincronizar com DB2:", err);
        setLastSyncTime("Falha na Conexão");
      });
    };

    performSync();
    const interval = setInterval(performSync, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [authenticated]);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error("Informe usuário e senha.");
      return;
    }
    setAuthLoading(true);

    try {
      const cleanUser = username.trim().toLowerCase();
      const cleanPass = password.trim();

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: cleanUser, password: cleanPass }),
      });
      const data = await res.json();

      if (!res.ok || !data.authenticated) {
        throw new Error(data.error || "Falha ao entrar");
      }

      const userObj = data.user || {
        id: "usr-" + cleanUser,
        nome: cleanUser,
        username: cleanUser,
        role: "admin",
        permissions: ["*"],
        idEmpresa: "todas",
        status: "APROVADO",
      };

      try {
        localStorage.setItem("horus_session_user", JSON.stringify(userObj));
      } catch (_) {}

      setCurrentUser(userObj);
      setAuthenticated(true);
      setPassword("");
      toast.success(`Acesso liberado: Bem-vindo, ${userObj.nome || userObj.username}!`);
    } catch (err: any) {
      toast.error(err instanceof Error ? err.message : "Falha ao entrar");
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    try {
      localStorage.removeItem("horus_session_user");
    } catch (_) {}
    setCurrentUser(null);
    setAuthenticated(false);
    setDbLojas([]);
    setDbEstoque([]);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    toast.info("Você saiu do sistema.");
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 grid place-items-center">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          Verificando acesso
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen username={username} setUsername={setUsername} password={password} setPassword={setPassword} loading={authLoading} onSubmit={login} />;
  }

  return (
    <div 
      className="relative min-h-screen bg-[#c7cdd6] text-slate-900 dark:bg-gradient-to-b dark:from-[#0f1d35] dark:via-[#0d182b] dark:to-[#0a1424] dark:text-slate-100 antialiased selection:bg-primary/20 overflow-x-hidden"
    >
      <div className={`relative z-10 flex flex-col md:flex-row gap-2 md:gap-4 min-h-screen w-full ${isFullscreen ? 'p-0' : 'p-2 md:p-4'}`}>
      {/* Menu Gaveta (Drawer) universal em Desktop, Tablet e Mobile */}

      {/* Universal Drawer Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
            onClick={() => setIsMobileMenuOpen(false)}
          />
          {/* Drawer com efeito 3D tipo leque */}
          <div className="fixed inset-y-2 left-2 w-60 max-w-[80vw] rounded-3xl bg-white/95 dark:bg-[#0f1d35]/95 backdrop-blur-xl border border-slate-200 dark:border-white/15 shadow-2xl p-2 pt-3 flex flex-col z-50 overflow-hidden animate-horus-leque">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-2 right-2 z-10 h-7 w-7 text-slate-400 hover:text-white rounded-full"
            >
              <X className="w-4 h-4" />
            </Button>
            <Sidebar 
              currentUser={currentUser}
              onLogout={logout}
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
              selectedStore={selectedStore} 
              setSelectedStore={setSelectedStore} 
              className="flex-1 w-full px-1.5 pb-1.5 bg-transparent border-none rounded-none shadow-none mt-0 min-h-0"
              onItemClick={() => setIsMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}
      
      <main className={`flex-1 min-w-0 flex flex-col gap-3 md:gap-4 w-full min-h-0 ${isFullscreen ? 'h-screen p-2 overflow-y-auto' : 'pb-24 md:pb-6'}`}>
        {/* Top Header */}
        {!isFullscreen && (
          <header className="glass-strong horus-top-header rounded-2xl px-3 md:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 md:gap-3 min-w-0">
              <Button
                onClick={() => setIsMobileMenuOpen(true)}
                variant="ghost"
                size="icon"
                className="text-slate-300 hover:text-white shrink-0 size-9 rounded-xl hover:bg-white/10"
                title="Abrir Menu Completo (24 Módulos)"
              >
                <Menu className="w-5 h-5 text-cyan-400" />
              </Button>
              <button
                type="button"
                onClick={() => setActiveTab("visao-geral")}
                title="Voltar ao Início (Visão Geral)"
                className="flex items-center shrink-0 cursor-pointer hover:opacity-85 transition-opacity text-left"
              >
                <img
                  src="/cybertech_eagle_hd.png"
                  alt="CYBERTECH HORUS"
                  className="h-12 sm:h-14 md:h-16 w-auto object-contain drop-shadow-sm"
                />
              </button>
              <div className="hidden sm:block h-5 w-px bg-white/10 shrink-0" />
              <div className="text-[10px] md:text-xs text-slate-400 flex items-center gap-1.5 mr-1 md:mr-2 shrink-0">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="hidden md:inline">Sincronizado DB2 {lastSyncTime ? `(${lastSyncTime})` : ""}</span>
                <span className="md:hidden">DB2 OK</span>
              </div>

              {/* Global Store Selector in Top Header (Desktop) */}
              <div className="hidden lg:flex items-center gap-2 bg-black/45 px-2 md:px-3 py-1.5 rounded-xl border border-white/10 shadow-inner shrink-0">
                <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <select
                  value={selectedStore}
                  onChange={(e) => {
                    setSelectedStore(e.target.value);
                    const foundLoja = dbLojas.find((l: any) => String(l.IDEMPRESA) === e.target.value);
                    const lojaNome = e.target.value === "todas" 
                      ? "Todas as Lojas" 
                      : String(foundLoja?.DESCREMPRESA || "").trim() || `Filial ${e.target.value}`;
                    toast.success(`Filtrando painel por: ${lojaNome}`);
                  }}
                  className="bg-transparent border-none text-slate-200 focus:outline-none cursor-pointer text-[11px] font-semibold truncate"
                >
                  <option value="todas" className="bg-slate-900 text-slate-200">🏢 Todas as Lojas</option>
                  {dbLojas.map((loja: any) => (
                    <option key={loja.IDEMPRESA} value={loja.IDEMPRESA} className="bg-slate-900 text-slate-200">
                      {loja.IDEMPRESA} - {String(loja.DESCREMPRESA || "").trim()}
                    </option>
                  ))}
                </select>
              </div>

              {/* Global Date Range Selector (Desktop) */}
              <div className="hidden lg:flex items-center gap-2 bg-black/45 px-2.5 py-1 rounded-xl border border-white/10 shadow-inner shrink-0">
                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <input 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => {
                      setDatePreset("personalizado");
                      setStartDate(e.target.value);
                      toast.success(`Data inicial: ${e.target.value}`);
                    }}
                    className="bg-transparent border-none text-slate-200 focus:outline-none cursor-pointer text-[11px] font-semibold [color-scheme:dark]" 
                  />
                  <span className="text-slate-500">até</span>
                  <input 
                    type="date" 
                    value={endDate} 
                    onChange={(e) => {
                      setDatePreset("personalizado");
                      setEndDate(e.target.value);
                      toast.success(`Data final: ${e.target.value}`);
                    }}
                    className="bg-transparent border-none text-slate-200 focus:outline-none cursor-pointer text-[11px] font-semibold [color-scheme:dark]" 
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5 bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-xl text-xs font-semibold text-primary">
                <Database className="w-3.5 h-3.5" />
                <span>DB2</span>
              </div>
              <Button
                onClick={() => setIsWhatsNewOpen(true)}
                variant="outline"
                className="border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs gap-1.5 rounded-xl h-8 px-2 sm:px-2.5 shrink-0"
                title="Ver novidades da versão"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline font-medium">Novidades</span>
                <span className="text-[10px] bg-cyan-400/20 text-cyan-200 px-1.5 py-0.2 rounded-full font-bold">v{SYSTEM_VERSION}</span>
              </Button>
              <ThemeToggle />
              <Button onClick={logout} variant="outline" className="border-white/15 bg-white/5 text-xs h-8 px-2 sm:px-2.5">
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Sair</span>
              </Button>
            </div>
          </header>
        )}

        {/* Mobile Dedicated Control Bar (Loja + Data) */}
        {!isFullscreen && (
          <div className="flex flex-col gap-2 lg:hidden w-full">
            <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 shadow-inner w-full">
              <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <select
                value={selectedStore}
                onChange={(e) => {
                  setSelectedStore(e.target.value);
                  const foundLoja = dbLojas.find((l: any) => String(l.IDEMPRESA) === e.target.value);
                  const lojaNome = e.target.value === "todas" 
                    ? "Todas as Lojas" 
                    : String(foundLoja?.DESCREMPRESA || "").trim() || `Filial ${e.target.value}`;
                  toast.success(`Filtrando painel por: ${lojaNome}`);
                }}
                className="bg-transparent border-none text-slate-100 focus:outline-none cursor-pointer text-xs font-semibold w-full pr-2"
              >
                <option value="todas" className="bg-slate-900 text-slate-100">🏢 Todas as Lojas</option>
                {dbLojas.map((loja: any) => (
                  <option key={loja.IDEMPRESA} value={loja.IDEMPRESA} className="bg-slate-900 text-slate-100">
                    {loja.IDEMPRESA} - {String(loja.DESCREMPRESA || "").trim()}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-xl border border-white/10 shadow-inner w-full">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-cyan-400 shrink-0">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-medium text-slate-300">Período:</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-slate-200">
                  <input 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => {
                      setDatePreset("personalizado");
                      setStartDate(e.target.value);
                      toast.success(`Data inicial: ${e.target.value}`);
                    }}
                    className="bg-black/40 border border-white/10 rounded-lg px-1.5 py-1 text-slate-200 focus:outline-none cursor-pointer text-[11px] font-semibold [color-scheme:dark] max-w-[110px]" 
                  />
                  <span className="text-slate-500 text-[10px]">até</span>
                  <input 
                    type="date" 
                    value={endDate} 
                    onChange={(e) => {
                      setDatePreset("personalizado");
                      setEndDate(e.target.value);
                      toast.success(`Data final: ${e.target.value}`);
                    }}
                    className="bg-black/40 border border-white/10 rounded-lg px-1.5 py-1 text-slate-200 focus:outline-none cursor-pointer text-[11px] font-semibold [color-scheme:dark] max-w-[110px]" 
                  />
                </div>
              </div>
            </div>

            {/* Mobile Breadcrumb: Módulo Ativo */}
            {activeTab !== "visao-geral" && (
              <div className="flex items-center justify-between bg-cyan-950/40 border border-cyan-500/20 px-3 py-1.5 rounded-xl text-xs">
                <div className="flex items-center gap-2 text-cyan-300 font-semibold truncate">
                  <span className="size-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                  <span className="truncate">Módulo: {nav.find(n => n.id === activeTab)?.label || activeTab}</span>
                </div>
                <button 
                  onClick={() => setActiveTab("visao-geral")}
                  className="text-[11px] text-cyan-200 hover:text-white bg-cyan-500/20 hover:bg-cyan-500/30 px-2.5 py-1 rounded-lg shrink-0 font-medium"
                >
                  Voltar ao Início
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab Contents */}
        <Suspense fallback={
          <div className="glass-strong rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-slate-300 min-h-[220px]">
            <Loader2 className="size-5 animate-spin text-cyan-400" />
            Carregando módulo...
          </div>
        }>
        {activeTab === "visao-geral" && (
          <div className="flex flex-col gap-4">
            {/* 1. Topo Executivo: KPIs Principais */}
            <KpiCards selectedStore={selectedStore} startDate={startDate} endDate={endDate} datePreset={datePreset} />

            {/* 2. Caixa & Meios de Pagamento */}
            <PaymentMethodsCard selectedStore={selectedStore} startDate={startDate} endDate={endDate} />

            {/* 3. Rentabilidade por Departamento */}
            <DepartmentMarginPanel mode={viewMode} selectedStore={selectedStore} startDate={startDate} endDate={endDate} />

            {/* 4. Visão Comparativa no Rodapé: Ranking de Lojas + Mix de Categorias */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              <StoreRanking mode={viewMode} selectedStore={selectedStore} startDate={startDate} endDate={endDate} />
              <CategoryBreakdown mode={viewMode} selectedStore={selectedStore} startDate={startDate} endDate={endDate} />
            </div>
          </div>
        )}

        {/* Vendas Atacarejo Tab */}
        {activeTab === "atacarejo" && (
          <AtacarejoModule 
            selectedStore={selectedStore} 
            startDate={startDate} 
            endDate={endDate} 
            dbLojas={dbLojas}
          />
        )}

        {/* Vendas por Bandeira de Cartão Tab */}
        {activeTab === "vendas-bandeira" && (
          <VendasPorBandeiraModule 
            selectedStore={selectedStore} 
            startDate={startDate} 
            endDate={endDate} 
          />
        )}

        {/* Comparativo Diário de Vendas (3 meses) */}
        {activeTab === "comparativo-diario" && (
          <ComparativoDiarioModule selectedStore={selectedStore} />
        )}

        {/* Contas a Pagar / Boletos Tab */}
        {activeTab === "contas-pagar" && (
          <ContasPagarModule selectedStore={selectedStore} />
        )}

        {/* DRE Gerencial, Despesas & Comparativo 3 Meses Tab */}
        {activeTab === "dre-despesas" && (
          <DreDespesasModule selectedStore={selectedStore} />
        )}

        {/* Metas Gerenciais de Vendas Tab */}
        {activeTab === "metas-vendas" && (
          <MetasGerenciaisModule selectedStore={selectedStore} />
        )}

        {/* Consultor Inteligente de Compra */}
        {activeTab === "consultor-compra" && (
          <ConsultorCompraModule selectedStore={selectedStore} />
        )}

        {/* Sugestões de Compras / Estoque Tab */}
        {activeTab === "sugestoes-compras" && (
          <SugestoesComprasModule selectedStore={selectedStore} />
        )}

        {/* Painel Gerente Mobile Tab */}
        {activeTab === "painel-gerente" && (
          <PainelGerenteMobileModule selectedStore={selectedStore} />
        )}

        {/* Estoque Tab */}
        {activeTab === "estoque" && (
          <Estoque />
        )}

        {/* Prevenção de Rupturas Tab */}
        {activeTab === "rupturas" && (
          <RupturasModule />
        )}

        {/* Financeiro Tab */}
        {activeTab === "financeiro" && (
          <FinancialModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Contabilidade Tab */}
        {activeTab === "contabilidade" && (
          <AccountingModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Comercial Tab */}
        {activeTab === "comercial" && (
          <CommercialModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Campanhas Tab */}
        {activeTab === "campanhas" && (
          <SalesCampaignsModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Setor de Compras Tab com Gestão de Orçamentos e Baterias */}
        {activeTab === "compras" && (
          <PedidosCompradoresModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Rastreamento Tab */}
        {activeTab === "rastreamento" && (
          <ProductTracking selectedStore={selectedStore} />
        )}



        {activeTab === "configuracoes" && (
          <div className="flex-1 overflow-auto h-full">
            {isSuperAdmin || username.toLowerCase() === "cristiano" ? (
              <DatabaseSettings />
            ) : (
              <div className="glass-strong rounded-2xl p-6 h-full flex flex-col items-center justify-center text-center gap-4 border border-white/5">
                <Shield className="w-12 h-12 text-rose-500/40" />
                <div>
                  <h3 className="text-lg font-semibold text-rose-400">Acesso Restrito</h3>
                  <p className="text-sm mt-2 max-w-md text-slate-400">Apenas o administrador do sistema (<span className="text-white font-bold">cristiano</span>) tem autorização para alterar as configurações do banco de dados e credenciais de acesso ao datacenter do cliente.</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Gerencial Tab */}
        {activeTab === "gerencial" && (
          <GerencialModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Promoções Tab */}
        {activeTab === "promocoes" && (
          <PromocoesModule 
            selectedStore={selectedStore} 
            globalStartDate={startDate} 
            globalEndDate={endDate} 
          />
        )}

        {/* Validade Crítica Tab */}
        {activeTab === "validade-critica" && (
          <ValidadeCritica selectedStore={selectedStore} />
        )}

        {/* Comparar XML Tab */}
        {activeTab === "comparar-xml" && (
          <XmlCompareModule isFullscreen={isFullscreen} setIsFullscreen={setIsFullscreen} />
        )}

        {activeTab === "cybertech-admin" && (
          <CybertechAdminModule />
        )}

        {/* Auditor Fiscal Tab */}
        {activeTab === "auditor-fiscal" && (
          <AuditorFiscalModule
            selectedStore={selectedStore}
            globalStartDate={startDate}
            globalEndDate={endDate}
            dbLojas={dbLojas}
          />
        )}
        
        {activeTab === "entradas" && (
          <EntradasModule storeId={selectedStore === 'todas' ? undefined : selectedStore} />
        )}

        {/* Gerador de Relatórios IA Tab */}
        {activeTab === "ai-report" && (
          <AiReportModule selectedStore={selectedStore} />
        )}

        {/* SmartCatalog AI Tab */}
        {activeTab === "smartcatalog" && (
          <SmartCatalogAuditor />
        )}

        {/* Gestão de Pedidos & Orçamentos (Compradores) Tab */}
        {/* Gestão de Usuários & Permissões (Exclusivo Cristiano / Super Admin) */}
        {activeTab === "gestao-usuarios" && (
          <UserManagementModule currentUser={currentUser} />
        )}

        {activeTab === "pedidos-compradores" && (
          <PedidosCompradoresModule
            selectedStore={selectedStore}
            globalStartDate={startDate}
            globalEndDate={endDate}
          />
        )}

        {activeTab === "central-relatorios" && (
          <CentralRelatoriosModule
            selectedStore={selectedStore}
            globalStartDate={startDate}
            globalEndDate={endDate}
            dbLojas={dbLojas}
          />
        )}

        {activeTab === "compra-venda-fornecedor" && (
          <FornecedorCompraVendaModule
            selectedStore={selectedStore}
            startDate={startDate}
            endDate={endDate}
            lojas={dbLojas}
          />
        )}

        {activeTab === "calendario-pagamentos" && (
          <CalendarioPagamentosModule
            selectedStore={selectedStore}
            lojas={dbLojas}
          />
        )}

        {activeTab === "avarias" && (
          <AvariasModule
            selectedStore={selectedStore}
            lojas={dbLojas}
          />
        )}

        {/* Other Tabs */}
        {activeTab !== "visao-geral" && activeTab !== "atacarejo" && activeTab !== "vendas-bandeira" && activeTab !== "comparativo-diario" && activeTab !== "contas-pagar" && activeTab !== "calendario-pagamentos" && activeTab !== "avarias" && activeTab !== "dre-despesas" && activeTab !== "gestao-usuarios" && activeTab !== "pedidos-compradores" && activeTab !== "consultor-compra" && activeTab !== "central-relatorios" && activeTab !== "compra-venda-fornecedor" && activeTab !== "sugestoes-compras" && activeTab !== "painel-gerente" && activeTab !== "metas-vendas" && activeTab !== "estoque" && activeTab !== "rastreamento" && activeTab !== "financeiro" && activeTab !== "comercial" && activeTab !== "campanhas" && activeTab !== "compras" && activeTab !== "configuracoes" && activeTab !== "gerencial" && activeTab !== "promocoes" && activeTab !== "validade-critica" && activeTab !== "comparar-xml" && activeTab !== "cybertech-admin" && activeTab !== "contabilidade" && activeTab !== "auditor-fiscal" && activeTab !== "rupturas" && activeTab !== "entradas" && activeTab !== "ai-report" && activeTab !== "smartcatalog" && (
          <div className="glass-strong rounded-2xl p-10 text-center flex flex-col justify-center items-center gap-3 min-h-[300px]">
            <Shield className="w-12 h-12 text-slate-400 animate-pulse" />
            <h3 className="font-serif text-lg font-bold text-slate-200">Aba em Desenvolvimento</h3>
            <p className="text-xs text-slate-400 max-w-sm">
              Mais tabelas do DB2 estão sendo mapeadas para integrar este painel.
            </p>
          </div>
        )}
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation Bar (Fixo para toque com polegar) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-white/10 px-2 py-1.5 flex items-center justify-around md:hidden shadow-[0_-8px_30px_rgba(0,0,0,0.8)]">
        <button 
          onClick={() => setActiveTab("visao-geral")}
          className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${activeTab === "visao-geral" ? "text-cyan-400 font-bold bg-cyan-500/15" : "text-slate-400 hover:text-slate-200"}`}
        >
          <LayoutDashboard className="size-5" />
          <span className="text-[10px] font-medium tracking-tight">Visão Geral</span>
        </button>

        <button 
          onClick={() => setActiveTab("atacarejo")}
          className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${activeTab === "atacarejo" ? "text-indigo-400 font-bold bg-indigo-500/15" : "text-slate-400 hover:text-slate-200"}`}
        >
          <ShoppingBag className="size-5" />
          <span className="text-[10px] font-medium tracking-tight">Atacarejo</span>
        </button>

        <button 
          onClick={() => setActiveTab("vendas-bandeira")}
          className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${activeTab === "vendas-bandeira" ? "text-emerald-400 font-bold bg-emerald-500/15" : "text-slate-400 hover:text-slate-200"}`}
        >
          <CreditCard className="size-5" />
          <span className="text-[10px] font-medium tracking-tight">Bandeiras</span>
        </button>

        <button 
          onClick={() => setActiveTab("contas-pagar")}
          className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-all ${activeTab === "contas-pagar" ? "text-amber-400 font-bold bg-amber-500/15" : "text-slate-400 hover:text-slate-200"}`}
        >
          <Wallet className="size-5" />
          <span className="text-[10px] font-medium tracking-tight">A Pagar</span>
        </button>

        <button 
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl text-slate-300 hover:text-white"
        >
          <Menu className="size-5 text-cyan-400" />
          <span className="text-[10px] font-medium tracking-tight">Mais (24)</span>
        </button>
      </nav>

      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={() => setIsWhatsNewOpen(false)}
        onNavigate={(tab) => setActiveTab(tab)}
      />
      <Toaster position="bottom-right" theme={isDark ? "dark" : "light"} closeButton />
    </div>
  </div>
  );
}

type LoginScreenProps = {
  username: string;
  setUsername: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  loading: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

function LoginScreen({ username, setUsername, password, setPassword, loading, onSubmit }: LoginScreenProps) {
  const { theme, isDark } = useTheme();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [lojas, setLojas] = useState<any[]>([]);
  
  // Campos do formulário de solicitação de cadastro
  const [regNome, setRegNome] = useState("");
  const [regUser, setRegUser] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regLoja, setRegLoja] = useState("todas");
  const [regLoading, setRegLoading] = useState(false);
  const [regSuccessMessage, setRegSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/empresas')
      .then(res => res.json())
      .then(data => { if (Array.isArray(data)) setLojas(data); })
      .catch(() => null);
  }, []);

  const handleRegisterSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!regNome.trim() || !regUser.trim() || !regPassword.trim()) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }
    if (regPassword.length < 4) {
      toast.error("A senha deve ter no mínimo 4 caracteres.");
      return;
    }
    if (regPassword !== regConfirmPassword) {
      toast.error("A confirmação da senha não confere.");
      return;
    }

    setRegLoading(true);
    setRegSuccessMessage(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: regNome.trim(),
          username: regUser.trim().toLowerCase(),
          password: regPassword.trim(),
          idEmpresa: regLoja
        })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Falha ao registrar solicitação");
      }

      setRegSuccessMessage(data.message || "Solicitação enviada com sucesso! Aguarde a aprovação do administrador Cristiano.");
      toast.success("Solicitação enviada com sucesso!");
      setUsername(regUser.trim().toLowerCase());
      setPassword("");
      setRegNome("");
      setRegUser("");
      setRegPassword("");
      setRegConfirmPassword("");
    } catch (err: any) {
      toast.error(err.message || "Erro ao solicitar cadastro");
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#06142e] bg-[url('/login_supermarket_bg.jpg')] bg-cover bg-center text-slate-800 flex flex-col lg:flex-row items-center justify-center lg:justify-between lg:gap-12 lg:px-16 xl:px-28 p-4 sm:p-6 md:p-8 overflow-hidden select-none">
      {/* Camada sutil de contraste para destacar logo e card */}
      <div className="pointer-events-none select-none absolute inset-0 bg-slate-950/25 z-0" />

      {/* Botão de Tema Flutuante no Topo */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Esquerda no Desktop: Nova Logo em Altíssima Definição */}
      <div className="hidden lg:flex flex-1 items-center justify-center relative z-10 animate-in fade-in slide-in-from-left-4 duration-500">
        <img 
          src="/cybertech_eagle_hd.png" 
          alt="CYBERTECH HORUS - SYSTEM AND APP DEVELOP" 
          className="w-full max-w-[540px] xl:max-w-[620px] object-contain drop-shadow-[0_12px_32px_rgba(0,0,0,0.65)]" 
        />
      </div>

      <div className="relative z-10 w-full max-w-[420px] sm:max-w-md my-auto animate-in fade-in zoom-in-95 duration-500">
        {/* Topo no Mobile: A Águia Centralizada em Altíssima Definição */}
        <div className="flex lg:hidden flex-col items-center justify-center text-center pt-4 mb-4">
          <img 
            src="/cybertech_eagle_hd.png" 
            alt="CYBERTECH HORUS - SYSTEM AND APP DEVELOP" 
            className="w-full max-w-[260px] sm:max-w-[300px] object-contain drop-shadow-[0_8px_24px_rgba(0,0,0,0.6)]" 
          />
        </div>

        {/* O Card de Login */}
        <div className="w-full bg-white/95 backdrop-blur-md rounded-[2.5rem] p-6 sm:p-9 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.55)] border border-white/40 flex flex-col gap-5">
          
          {/* Topo do Card no Desktop: Bem-vindo(a) ao + Mini Logo */}
          <div className="hidden lg:flex flex-col items-center justify-center text-center mb-1">
            <span className="text-slate-600 text-sm font-medium">Bem-vindo(a) ao</span>
            <img 
              src="/cybertech_eagle_hd.png" 
              alt="CYBERTECH HORUS - SYSTEM AND APP DEVELOP" 
              className="h-24 w-auto object-contain mt-1" 
            />
          </div>

          {/* Abas Alternadoras no Modo Cadastro */}
          {mode === "register" && (
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 w-full shadow-inner">
              <button
                type="button"
                onClick={() => { setMode("login"); setRegSuccessMessage(null); }}
                className="flex-1 py-1.5 text-xs font-bold rounded-xl transition-all text-slate-600 hover:text-slate-900"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className="flex-1 py-1.5 text-xs font-bold rounded-xl transition-all bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md"
              >
                Solicitar Acesso
              </button>
            </div>
          )}

          {/* Feedback de Sucesso no Cadastro */}
          {regSuccessMessage && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-xs text-emerald-800 flex items-start gap-2.5 animate-in fade-in zoom-in-95">
              <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-900">Solicitação Enviada!</p>
                <p className="text-[11px] text-emerald-700 mt-0.5 leading-relaxed">{regSuccessMessage}</p>
              </div>
            </div>
          )}

          {/* MODO 1: ENTRAR */}
          {mode === "login" ? (
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              {/* Campo Usuário */}
              <div className="relative flex items-center bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all shadow-sm">
                <User className="size-5 text-blue-600 shrink-0 mr-3" />
                <input
                  id="login-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  placeholder="Usuário (ou 'caixa')"
                  className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none"
                />
              </div>

              {/* Campo Senha com Olho */}
              <div className="relative flex items-center bg-white border border-slate-200/90 rounded-2xl px-4 py-3.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 transition-all shadow-sm">
                <Lock className="size-5 text-blue-600 shrink-0 mr-3" />
                <input
                  id="login-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  type={showPassword ? "text" : "password"}
                  placeholder="Senha"
                  autoComplete="current-password"
                  className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none pr-2"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-blue-600 focus:outline-none transition-colors p-1"
                  title={showPassword ? "Ocultar senha" : "Ver senha"}
                >
                  {showPassword ? <EyeOff className="size-5 text-blue-600" /> : <Eye className="size-5" />}
                </button>
              </div>

              {/* Botão Entrar Azul Vibrante */}
              <button
                type="submit"
                disabled={loading || !username || !password}
                className="w-full bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 active:scale-[0.99] !text-white font-bold h-12 rounded-2xl text-base shadow-[0_8px_20px_rgba(0,98,255,0.30)] hover:shadow-[0_10px_25px_rgba(0,98,255,0.40)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-1"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <LogIn className="size-5" />
                    <span>Entrar</span>
                  </>
                )}
              </button>

              {/* Rodapé Decorativo com Frase */}
              <div className="flex items-center gap-3 pt-2">
                <div className="h-px bg-slate-200 flex-1" />
                <span className="text-[11px] text-slate-400 font-medium tracking-tight whitespace-nowrap text-center">
                  Tecnologia que impulsiona o seu negócio
                </span>
                <div className="h-px bg-slate-200 flex-1" />
              </div>

              <div className="text-center pt-0.5">
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold transition-colors"
                >
                  Gerente de loja sem acesso? Solicitar cadastro
                </button>
              </div>
            </form>
          ) : (
            /* MODO 2: SOLICITAR CADASTRO DE GERENTE */
            <form onSubmit={handleRegisterSubmit} className="flex flex-col gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Nome Completo do Gerente *
                </label>
                <input
                  type="text"
                  required
                  value={regNome}
                  onChange={(e) => setRegNome(e.target.value)}
                  placeholder="Ex: Carlos Roberto"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Usuário de Login desejado *
                </label>
                <input
                  type="text"
                  required
                  value={regUser}
                  onChange={(e) => setRegUser(e.target.value)}
                  placeholder="Ex: carlos.gerente"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Sua Loja / Filial *
                </label>
                <select
                  value={regLoja}
                  onChange={(e) => setRegLoja(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 cursor-pointer"
                >
                  <option value="todas">🏢 Todas as Lojas</option>
                  {lojas.map((l: any) => (
                    <option key={l.IDEMPRESA} value={String(l.IDEMPRESA)}>
                      {l.IDEMPRESA} - {String(l.DESCREMPRESA || '').trim()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Senha *
                  </label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Mín. 4 dígitos"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Confirmar Senha *
                  </label>
                  <input
                    type="password"
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Repetir senha"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-2.5 text-[11px] text-blue-800 flex items-center gap-2">
                <Clock className="size-4 text-blue-600 shrink-0" />
                <span>O cadastro ficará pendente até a aprovação de <strong>Cristiano</strong>.</span>
              </div>

              <button 
                type="submit" 
                disabled={regLoading || !regNome || !regUser || !regPassword || !regConfirmPassword} 
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 text-white font-bold h-11 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {regLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                <span>Enviar Solicitação para Cristiano</span>
              </button>

              <div className="text-center pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1 mx-auto font-medium"
                >
                  <ArrowLeft className="size-3.5" /> Voltar para o Login
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <Toaster position="bottom-right" theme={isDark ? "dark" : "light"} closeButton />
    </div>
  );
}

