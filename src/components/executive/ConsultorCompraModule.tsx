import { useState, useEffect, useMemo } from "react";
import {
  Search, ShoppingCart, CheckCircle2, AlertTriangle, XCircle, HelpCircle,
  TrendingUp, DollarSign, Package, Building2, FileText, RefreshCw, ArrowRight, Layers
} from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

interface ConsultorCompraModuleProps {
  selectedStore: string;
}

export function ConsultorCompraModule({ selectedStore }: ConsultorCompraModuleProps) {
  const { isDark } = useTheme();
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [storeFilter, setStoreFilter] = useState<string>(selectedStore || "todas");
  const [selectedProdId, setSelectedProdId] = useState<number | null>(null);
  const [analise, setAnalise] = useState<any>(null);
  const [loadingAnalise, setLoadingAnalise] = useState(false);

  // Aba 2: Lista por Seção + Filtros globais do módulo (Data, Loja, Fornecedor, Seção)
  const [subTab, setSubTab] = useState<"produto" | "secao">("produto");
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    const ref = new Date(d.getFullYear(), d.getMonth() - 3, 1);
    return `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [secoes, setSecoes] = useState<{ idSecao: number; nome: string }[]>([]);
  const [secaoFiltro, setSecaoFiltro] = useState<string>("todas");
  const [fornecedores, setFornecedores] = useState<{ idFornecedor: number; nome: string }[]>([]);
  const [fornecedorFiltro, setFornecedorFiltro] = useState<string>("todas");
  const [diasCobertura, setDiasCobertura] = useState<number>(15);
  const [statusFiltro, setStatusFiltro] = useState<string>("todos");
  const [buscaLista, setBuscaLista] = useState<string>("");
  const [listaItens, setListaItens] = useState<any[]>([]);
  const [loadingLista, setLoadingLista] = useState(false);

  const aplicarAtalhoData = (tipo: "30d" | "60d" | "90d" | "3m") => {
    const hoje = new Date();
    const fim = hoje.toISOString().slice(0, 10);
    let ini = fim;
    if (tipo === "3m") {
      const ref = new Date(hoje.getFullYear(), hoje.getMonth() - 3, 1);
      ini = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}-01`;
    } else {
      const dias = tipo === "30d" ? 29 : tipo === "60d" ? 59 : 89;
      const d = new Date(hoje);
      d.setDate(d.getDate() - dias);
      ini = d.toISOString().slice(0, 10);
    }
    setStartDate(ini);
    setEndDate(fim);
  };

  const carregarListaSecao = async (
    emp = storeFilter,
    sec = secaoFiltro,
    forn = fornecedorFiltro,
    sDate = startDate,
    eDate = endDate,
    dias = diasCobertura
  ) => {
    setLoadingLista(true);
    try {
      const qs = new URLSearchParams({
        idEmpresa: emp,
        idSecao: sec,
        idFornecedor: forn,
        startDate: sDate,
        endDate: eDate,
        dias: String(dias),
        _t: String(Date.now()),
      });
      const res = await fetch(`/api/compras/consultor-lista-secao?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.secoes) setSecoes(json.secoes);
      if (json.fornecedores) setFornecedores(json.fornecedores);
      setListaItens(json.items || []);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao carregar lista por seção.");
    } finally {
      setLoadingLista(false);
    }
  };

  useEffect(() => {
    if (subTab === "secao") {
      carregarListaSecao(storeFilter, secaoFiltro, fornecedorFiltro, startDate, endDate, diasCobertura);
    }
  }, [subTab, storeFilter, secaoFiltro, fornecedorFiltro, startDate, endDate, diasCobertura]);

  const listaFiltrada = useMemo(() => {
    const t = buscaLista.trim().toUpperCase();
    return listaItens.filter((it) => {
      if (statusFiltro !== "todos" && it.status !== statusFiltro) return false;
      if (t && !it.descricao.toUpperCase().includes(t) && !String(it.idProduto).includes(t)) return false;
      return true;
    });
  }, [listaItens, statusFiltro, buscaLista]);

  const resumoLista = useMemo(() => {
    let comprar = 0, cautela = 0, segurar = 0, valorSugerido = 0;
    for (const it of listaFiltrada) {
      if (it.status === "COMPRAR") comprar++;
      else if (it.status === "CAUTELA") cautela++;
      else if (it.status === "NAO_COMPRAR" || it.status === "SEM_MOVIMENTO") segurar++;
      valorSugerido += Number(it.custoEstimado || 0);
    }
    return { total: listaFiltrada.length, comprar, cautela, segurar, valorSugerido };
  }, [listaFiltrada]);

  useEffect(() => {
    setStoreFilter(selectedStore || "todas");
  }, [selectedStore]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/compras/consultor-buscar?q=${encodeURIComponent(q)}&_t=${Date.now()}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setSearchResults(json.items || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  const carregarAnalise = async (idProduto: number, emp = storeFilter, sDate = startDate, eDate = endDate) => {
    setSelectedProdId(idProduto);
    setSearchResults([]);
    setLoadingAnalise(true);
    try {
      const qs = new URLSearchParams({
        idProduto: String(idProduto),
        idEmpresa: emp,
        startDate: sDate,
        endDate: eDate,
        _t: String(Date.now()),
      });
      const res = await fetch(`/api/compras/consultor-analise?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setAnalise(json);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao analisar produto para compra.");
    } finally {
      setLoadingAnalise(false);
    }
  };

  useEffect(() => {
    if (selectedProdId && subTab === "produto") {
      carregarAnalise(selectedProdId, storeFilter, startDate, endDate);
    }
  }, [storeFilter, startDate, endDate]);

  const fmtMoney = (v: number) =>
    (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const fmtNum = (v: number, dec = 0) =>
    (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const fmtPct = (v: number) => `${(Number(v) || 0).toFixed(1).replace(".", ",")}%`;

  const cardBg = isDark ? "bg-[#0d1526] border-white/10" : "bg-white border-slate-200 shadow-sm";
  const subCardBg = isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200";
  const textMuted = isDark ? "text-slate-400" : "text-slate-500";

  const statusConfig: Record<string, { box: string; badge: string; icon: any }> = {
    COMPRAR: {
      box: isDark ? "bg-emerald-500/10 border-emerald-500/40" : "bg-emerald-50 border-emerald-300",
      badge: "bg-emerald-500 text-white",
      icon: CheckCircle2,
    },
    CAUTELA: {
      box: isDark ? "bg-amber-500/10 border-amber-500/40" : "bg-amber-50 border-amber-300",
      badge: "bg-amber-500 text-slate-950",
      icon: AlertTriangle,
    },
    NAO_COMPRAR: {
      box: isDark ? "bg-rose-500/10 border-rose-500/40" : "bg-rose-50 border-rose-300",
      badge: "bg-rose-600 text-white",
      icon: XCircle,
    },
    SEM_MOVIMENTO: {
      box: isDark ? "bg-slate-500/10 border-slate-500/30" : "bg-slate-100 border-slate-300",
      badge: "bg-slate-500 text-white",
      icon: HelpCircle,
    },
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (searchResults.length > 0) {
        carregarAnalise(searchResults[0].idProduto);
      } else if (/^\d+$/.test(query.trim())) {
        carregarAnalise(parseInt(query.trim(), 10));
      }
    }
  };

  const dec = analise?.decisao;
  const stCfg = dec ? statusConfig[dec.status] || statusConfig.SEM_MOVIMENTO : null;
  const StatusIcon = stCfg?.icon || HelpCircle;

  return (
    <div className="space-y-5">
      {/* Cabeçalho + Busca */}
      <div className={cn("rounded-2xl border p-5", cardBg)}>
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold tracking-tight">Consultor Inteligente de Compra</h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                ENTRADA × VENDA (3 MESES)
              </span>
            </div>
            <p className={cn("text-xs mt-1", textMuted)}>
              Digite o código ou nome do produto para avaliar na hora se vale a pena comprar, com histórico mês a mês de custo, venda e margem real.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={cn("inline-flex rounded-xl border p-1", isDark ? "bg-[#090f1d] border-white/15" : "bg-slate-100 border-slate-200")}>
              <button
                onClick={() => setSubTab("produto")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer",
                  subTab === "produto" ? "bg-cyan-600 text-white shadow" : textMuted
                )}
              >
                <Search className="w-3.5 h-3.5" /> Consultar Produto
              </button>
              <button
                onClick={() => setSubTab("secao")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer",
                  subTab === "secao" ? "bg-cyan-600 text-white shadow" : textMuted
                )}
              >
                <Layers className="w-3.5 h-3.5" /> Lista por Seção (Sugestão)
              </button>
            </div>
          </div>
        </div>

        {/* Barra de Filtros Unificada: Data, Loja, Fornecedor e Seção */}
        <div className={cn("mt-4 pt-3 border-t flex flex-wrap items-end gap-2.5", isDark ? "border-white/10" : "border-slate-200")}>
          <div className="flex flex-col gap-1">
            <label className={cn("text-[10px] font-semibold uppercase", textMuted)}>Data Inicial</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={cn(
                "h-9 px-2.5 rounded-xl border text-xs outline-none",
                isDark ? "bg-[#090f1d] border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-800"
              )}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className={cn("text-[10px] font-semibold uppercase", textMuted)}>Data Final</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={cn(
                "h-9 px-2.5 rounded-xl border text-xs outline-none",
                isDark ? "bg-[#090f1d] border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-800"
              )}
            />
          </div>

          <div className="flex items-center gap-1 pb-0.5">
            {[
              { id: "30d", label: "30d" },
              { id: "60d", label: "60d" },
              { id: "90d", label: "90d" },
              { id: "3m", label: "3M + Atual" },
            ].map((at) => (
              <button
                key={at.id}
                onClick={() => aplicarAtalhoData(at.id as any)}
                className={cn(
                  "h-8 px-2.5 rounded-lg border text-[11px] font-medium transition cursor-pointer",
                  isDark ? "bg-white/5 border-white/10 hover:border-cyan-500/50 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-700"
                )}
              >
                {at.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1 min-w-[165px]">
            <label className={cn("text-[10px] font-semibold uppercase", textMuted)}>Loja</label>
            <select
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              className={cn(
                "h-9 px-2.5 rounded-xl border text-xs font-medium outline-none",
                isDark ? "bg-[#090f1d] border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-800"
              )}
            >
              <option value="todas">Todas as Lojas (Rede)</option>
              <option value="1">Loja 1 - Itapuã</option>
              <option value="2">Loja 2 - Canafístula</option>
              <option value="3">Loja 3 - Primavera</option>
            </select>
          </div>

          {subTab === "secao" && (
            <>
              <div className="flex flex-col gap-1 min-w-[180px] max-w-[240px]">
                <label className={cn("text-[10px] font-semibold uppercase", textMuted)}>Fornecedor</label>
                <select
                  value={fornecedorFiltro}
                  onChange={(e) => setFornecedorFiltro(e.target.value)}
                  className={cn(
                    "h-9 px-2.5 rounded-xl border text-xs font-medium outline-none",
                    isDark ? "bg-[#090f1d] border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                  )}
                >
                  <option value="todas">Todos os Fornecedores</option>
                  {fornecedores.map((f) => (
                    <option key={f.idFornecedor} value={String(f.idFornecedor)}>
                      {f.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 min-w-[170px]">
                <label className={cn("text-[10px] font-semibold uppercase", textMuted)}>Seção</label>
                <select
                  value={secaoFiltro}
                  onChange={(e) => setSecaoFiltro(e.target.value)}
                  className={cn(
                    "h-9 px-2.5 rounded-xl border text-xs font-medium outline-none",
                    isDark ? "bg-[#090f1d] border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                  )}
                >
                  <option value="todas">Todas as Seções (Top 350)</option>
                  {secoes.map((s) => (
                    <option key={s.idSecao} value={String(s.idSecao)}>
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        {/* Barra de pesquisa (apenas na aba Consultar Produto) */}
        {subTab === "produto" && (
        <div className="relative mt-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Digite o código (ex: 103754) ou nome do produto (ex: OLEO SOJA) e pressione Enter..."
                className={cn(
                  "w-full h-11 pl-10 pr-4 rounded-xl border text-sm outline-none transition",
                  isDark
                    ? "bg-[#090f1d] border-white/15 text-white placeholder:text-slate-500 focus:border-cyan-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-cyan-600"
                )}
              />
            </div>
            {selectedProdId && (
              <button
                onClick={() => carregarAnalise(selectedProdId)}
                disabled={loadingAnalise}
                className="h-11 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
              >
                <RefreshCw className={cn("w-4 h-4", loadingAnalise && "animate-spin")} />
                Atualizar
              </button>
            )}
          </div>

          {/* Dropdown de resultados */}
          {(searchResults.length > 0 || searching) && (
            <div
              className={cn(
                "absolute z-30 left-0 right-0 mt-1.5 rounded-xl border shadow-2xl max-h-72 overflow-y-auto",
                isDark ? "bg-[#0b1324] border-white/15" : "bg-white border-slate-200"
              )}
            >
              {searching ? (
                <div className="p-3 text-xs text-slate-400">Buscando produtos no DB2...</div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.idProduto}
                    onClick={() => {
                      setQuery(`${item.idProduto} - ${item.descricao}`);
                      carregarAnalise(item.idProduto);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 border-b last:border-b-0 transition cursor-pointer",
                      isDark
                        ? "border-white/5 hover:bg-white/5 text-slate-200"
                        : "border-slate-100 hover:bg-slate-50 text-slate-800"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        <span className="text-cyan-400 mr-2">#{item.idProduto}</span>
                        {item.descricao}
                      </div>
                      <div className={cn("text-[11px]", textMuted)}>
                        Seção: {item.secao} • Unid: {item.unidade}
                      </div>
                    </div>
                    {item.inativo && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-semibold">
                        INATIVO
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        )}

        {/* Atalhos rápidos de teste */}
        {subTab === "produto" && !analise && !loadingAnalise && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={textMuted}>Exemplos rápidos:</span>
            {[
              { id: 103754, label: "103754 Óleo Soya" },
              { id: 103163, label: "103163 Leite Camponesa" },
              { id: 125949, label: "125949 Feijão Extra Special" },
              { id: 401012, label: "401012 Coca-Cola 2L" },
            ].map((ex) => (
              <button
                key={ex.id}
                onClick={() => {
                  setQuery(ex.label);
                  carregarAnalise(ex.id);
                }}
                className={cn(
                  "px-2.5 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer",
                  isDark
                    ? "bg-white/5 border-white/10 hover:border-cyan-500/50 text-slate-300"
                    : "bg-slate-100 border-slate-200 hover:border-cyan-500 text-slate-700"
                )}
              >
                {ex.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {subTab === "secao" && (
        <div className="space-y-4">
          {/* Controles da Lista por Seção */}
          <div className={cn("rounded-2xl border p-4 flex flex-wrap items-center gap-3", cardBg)}>

            <div className="flex flex-col gap-1">
              <label className={cn("text-[11px] font-semibold", textMuted)}>Cobertura Sugerida</label>
              <div className={cn("inline-flex rounded-xl border p-0.5", isDark ? "bg-[#090f1d] border-white/15" : "bg-slate-100 border-slate-200")}>
                {[7, 15, 30].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDiasCobertura(d)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer",
                      diasCobertura === d ? "bg-cyan-600 text-white" : textMuted
                    )}
                  >
                    {d} dias
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className={cn("text-[11px] font-semibold", textMuted)}>Situação</label>
              <select
                value={statusFiltro}
                onChange={(e) => setStatusFiltro(e.target.value)}
                className={cn(
                  "h-9 px-3 rounded-xl border text-xs font-medium outline-none",
                  isDark ? "bg-[#090f1d] border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                )}
              >
                <option value="todos">Todos os Itens</option>
                <option value="COMPRAR">🟢 Só Comprar</option>
                <option value="CAUTELA">🟡 Comprar com Cautela</option>
                <option value="NAO_COMPRAR">🔴 Segurar Pedido</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
              <label className={cn("text-[11px] font-semibold", textMuted)}>Filtrar na lista</label>
              <input
                type="text"
                value={buscaLista}
                onChange={(e) => setBuscaLista(e.target.value)}
                placeholder="Buscar código ou descrição..."
                className={cn(
                  "h-9 px-3 rounded-xl border text-xs outline-none",
                  isDark ? "bg-[#090f1d] border-white/15 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                )}
              />
            </div>

            <button
              onClick={() => carregarListaSecao()}
              disabled={loadingLista}
              className="h-9 px-3.5 mt-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", loadingLista && "animate-spin")} />
              Atualizar
            </button>
          </div>

          {/* Mini-cards resumo da lista */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={cn("rounded-xl border p-3.5", cardBg)}>
              <div className={cn("text-[11px]", textMuted)}>Itens na Lista</div>
              <div className="text-lg font-bold mt-0.5">{fmtNum(resumoLista.total)}</div>
              <div className={cn("text-[10px] mt-1", textMuted)}>Produtos com giro nos últimos 3 meses</div>
            </div>
            <div className={cn("rounded-xl border p-3.5", cardBg)}>
              <div className={cn("text-[11px]", textMuted)}>🟢 Interessante Comprar</div>
              <div className="text-lg font-bold text-emerald-400 mt-0.5">{fmtNum(resumoLista.comprar)} itens</div>
              <div className={cn("text-[10px] mt-1", textMuted)}>Entrada acompanhando a saída</div>
            </div>
            <div className={cn("rounded-xl border p-3.5", cardBg)}>
              <div className={cn("text-[11px]", textMuted)}>🔴 Segurar Pedido</div>
              <div className="text-lg font-bold text-rose-400 mt-0.5">{fmtNum(resumoLista.segurar)} itens</div>
              <div className={cn("text-[10px] mt-1", textMuted)}>Entrou acima do que vendeu (economia)</div>
            </div>
            <div className={cn("rounded-xl border p-3.5", cardBg)}>
              <div className={cn("text-[11px]", textMuted)}>Valor Estimado do Pedido ({diasCobertura}d)</div>
              <div className="text-lg font-bold text-sky-400 mt-0.5">{fmtMoney(resumoLista.valorSugerido)}</div>
              <div className={cn("text-[10px] mt-1", textMuted)}>Soma das quantidades sugeridas × último custo</div>
            </div>
          </div>

          {/* Tabela por Seção */}
          <div className={cn("rounded-2xl border overflow-hidden", cardBg)}>
            <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold">Lista de Produtos e Quantia Sugerida de Compra</h3>
              <span className={cn("text-[11px]", textMuted)}>Clique em qualquer produto para abrir a análise mês a mês</span>
            </div>
            <div className="overflow-x-auto max-h-[560px]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 z-10">
                  <tr className={isDark ? "bg-[#0a1120] text-slate-300" : "bg-slate-100 text-slate-700"}>
                    <th className="text-left px-3 py-2.5">Código</th>
                    <th className="text-left px-3 py-2.5">Produto</th>
                    <th className="text-left px-3 py-2.5">Seção</th>
                    <th className="text-right px-2 py-2.5">Entrou (3M)</th>
                    <th className="text-right px-2 py-2.5">Vendeu (3M)</th>
                    <th className="text-right px-2 py-2.5">Comp/Vend</th>
                    <th className="text-right px-2 py-2.5">Margem</th>
                    <th className="text-right px-2 py-2.5">Últ. Custo</th>
                    <th className="text-center px-3 py-2.5">Situação</th>
                    <th className="text-right px-3 py-2.5">Qtd Sugerida ({diasCobertura}d)</th>
                    <th className="text-right px-3 py-2.5">Custo Est.</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingLista ? (
                    <tr>
                      <td colSpan={11} className={cn("px-4 py-8 text-center", textMuted)}>
                        Calculando sugestões de compra por seção...
                      </td>
                    </tr>
                  ) : listaFiltrada.length === 0 ? (
                    <tr>
                      <td colSpan={11} className={cn("px-4 py-8 text-center", textMuted)}>
                        Nenhum produto encontrado com esses filtros.
                      </td>
                    </tr>
                  ) : (
                    listaFiltrada.map((it) => {
                      const badge =
                        it.status === "COMPRAR"
                          ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                          : it.status === "CAUTELA"
                          ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                          : "bg-rose-500/20 text-rose-400 border-rose-500/30";
                      const labelSt =
                        it.status === "COMPRAR" ? "COMPRAR" : it.status === "CAUTELA" ? "CAUTELA" : "SEGURAR";
                      return (
                        <tr
                          key={it.idProduto}
                          onClick={() => {
                            setQuery(`${it.idProduto} - ${it.descricao}`);
                            setSubTab("produto");
                            carregarAnalise(it.idProduto);
                          }}
                          className="border-t border-white/5 hover:bg-cyan-500/5 cursor-pointer transition"
                        >
                          <td className="px-3 py-2 font-mono text-cyan-400">{it.idProduto}</td>
                          <td className="px-3 py-2 font-medium max-w-[230px] truncate">{it.descricao}</td>
                          <td className={cn("px-3 py-2 text-[11px]", textMuted)}>{it.secao}</td>
                          <td className="px-2 py-2 text-right">{fmtNum(it.qtdCompra)}</td>
                          <td className="px-2 py-2 text-right">{fmtNum(it.qtdVenda)}</td>
                          <td className={cn("px-2 py-2 text-right font-semibold", it.ratio > 1.3 ? "text-rose-400" : "text-emerald-400")}>
                            {it.ratio}x
                          </td>
                          <td className="px-2 py-2 text-right">{fmtPct(it.margemPct)}</td>
                          <td className="px-2 py-2 text-right">{fmtMoney(it.custoUnit)}</td>
                          <td className="px-3 py-2 text-center">
                            <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border", badge)}>
                              {labelSt}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-emerald-400">
                            {it.qtdSugerida > 0 ? `${fmtNum(it.qtdSugerida)} ${it.unidade}` : "0"}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-sky-400">
                            {it.custoEstimado > 0 ? fmtMoney(it.custoEstimado) : "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === "produto" && loadingAnalise && (
        <div className={cn("rounded-2xl border p-8 text-center text-sm", cardBg, textMuted)}>
          Consultando entradas, vendas, custos e margem dos últimos 3 meses...
        </div>
      )}

      {subTab === "produto" && analise && !loadingAnalise && (
        <>
          {/* Veredito Automático */}
          <div className={cn("rounded-2xl border p-5", stCfg?.box)}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <StatusIcon className="w-8 h-8 shrink-0 mt-0.5" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("text-xs font-bold px-3 py-1 rounded-full", stCfg?.badge)}>
                      {dec.titulo}
                    </span>
                    <span className="text-xs font-semibold opacity-80">
                      #{analise.produto.idProduto} — {analise.produto.descricao} ({analise.produto.secao})
                    </span>
                  </div>
                  <p className="text-sm mt-2 font-medium">{dec.motivo}</p>
                </div>
              </div>

              <div className={cn("rounded-xl border px-4 py-3 shrink-0 min-w-[240px]", subCardBg)}>
                <div className={cn("text-[11px] uppercase font-semibold", textMuted)}>
                  Sugestão de Pedido
                </div>
                {dec.status === "NAO_COMPRAR" || dec.status === "SEM_MOVIMENTO" ? (
                  <div className="text-base font-bold text-rose-500 mt-0.5">
                    0 {analise.produto.unidade} (Segurar compra)
                  </div>
                ) : (
                  <div className="mt-1 space-y-0.5">
                    <div className="text-sm font-bold text-emerald-500">
                      15 dias: {fmtNum(dec.sugestao15d)} {analise.produto.unidade}
                    </div>
                    <div className="text-xs font-semibold opacity-85">
                      30 dias: {fmtNum(dec.sugestao30d)} {analise.produto.unidade}
                    </div>
                  </div>
                )}
                <div className={cn("text-[11px] mt-1", textMuted)}>
                  Giro médio: {fmtNum(dec.mediaMensalVenda, 1)} {analise.produto.unidade}/mês ({fmtNum(dec.vendaDiaria, 1)}/dia)
                </div>
                <p className={cn("text-[10px] mt-1.5 leading-snug opacity-80", textMuted)}>
                  Calculado pela saída média dos 3 meses fechados, descontando eventuais sobras de entrada.
                </p>
              </div>
            </div>
          </div>

          {/* 4 KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={cn("rounded-2xl border p-4 flex flex-col justify-between", cardBg)}>
              <div>
                <div className={cn("text-xs font-medium flex items-center gap-1.5", textMuted)}>
                  <Package className="w-4 h-4 text-sky-400" /> Total Comprado (3M + Atual)
                </div>
                <div className="text-xl font-bold mt-1.5">
                  {fmtNum(analise.resumo.totCompraQtd)} {analise.produto.unidade}
                </div>
                <div className={cn("text-xs mt-1", textMuted)}>
                  Custo total: <strong className="text-sky-400">{fmtMoney(analise.resumo.totCompraVal)}</strong>
                </div>
              </div>
              <p className={cn("text-[11px] mt-2.5 pt-2 border-t border-white/5 leading-snug", textMuted)}>
                Tudo que entrou por notas fiscais de compra nos últimos 3 meses + mês atual e quanto foi gasto.
              </p>
            </div>

            <div className={cn("rounded-2xl border p-4 flex flex-col justify-between", cardBg)}>
              <div>
                <div className={cn("text-xs font-medium flex items-center gap-1.5", textMuted)}>
                  <TrendingUp className="w-4 h-4 text-emerald-400" /> Total Vendido (3M + Atual)
                </div>
                <div className="text-xl font-bold mt-1.5">
                  {fmtNum(analise.resumo.totVendaQtd)} {analise.produto.unidade}
                </div>
                <div className={cn("text-xs mt-1", textMuted)}>
                  Faturado: <strong className="text-emerald-400">{fmtMoney(analise.resumo.totVendaVal)}</strong>
                </div>
              </div>
              <p className={cn("text-[11px] mt-2.5 pt-2 border-t border-white/5 leading-snug", textMuted)}>
                Quantidade que realmente passou no caixa (PDV) no período e o valor total vendido ao cliente.
              </p>
            </div>

            <div className={cn("rounded-2xl border p-4 flex flex-col justify-between", cardBg)}>
              <div>
                <div className={cn("text-xs font-medium flex items-center gap-1.5", textMuted)}>
                  <DollarSign className="w-4 h-4 text-amber-400" /> Lucro Bruto & Margem Real
                </div>
                <div className="text-xl font-bold mt-1.5 text-emerald-400">
                  {fmtMoney(analise.resumo.totLucro)}
                </div>
                <div className={cn("text-xs mt-1", textMuted)}>
                  Margem média: <strong>{fmtPct(analise.resumo.margemGeralPct)}</strong> (CMV {fmtMoney(analise.resumo.totCmv)})
                </div>
              </div>
              <p className={cn("text-[11px] mt-2.5 pt-2 border-t border-white/5 leading-snug", textMuted)}>
                Dinheiro que sobrou das vendas após descontar o custo da mercadoria vendida (CMV).
              </p>
            </div>

            <div className={cn("rounded-2xl border p-4 flex flex-col justify-between", cardBg)}>
              <div>
                <div className={cn("text-xs font-medium flex items-center gap-1.5", textMuted)}>
                  <ArrowRight className="w-4 h-4 text-violet-400" /> Preço Atual & Relação Entrada/Saída
                </div>
                <div className="text-xl font-bold mt-1.5">
                  {fmtMoney(analise.produto.precoVarejoAtual)}
                </div>
                <div className={cn("text-xs mt-1", textMuted)}>
                  Compra ÷ Venda: <strong className={dec.ratioCompraVenda > 1.3 ? "text-rose-400" : "text-emerald-400"}>{dec.ratioCompraVenda}x</strong> • Últ. custo: {fmtMoney(analise.produto.custoUltimaCompra)}
                </div>
              </div>
              <p className={cn("text-[11px] mt-2.5 pt-2 border-t border-white/5 leading-snug", textMuted)}>
                Preço na gôndola. Se Compra ÷ Venda passar de 1,05x, está entrando mais mercadoria do que sai.
              </p>
            </div>
          </div>

          {/* Tabela Mês a Mês */}
          <div className={cn("rounded-2xl border overflow-hidden", cardBg)}>
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold">Histórico Mês a Mês (Compras × Vendas × Custo × Margem)</h3>
              <span className={cn("text-xs", textMuted)}>Últimos 3 meses fechados + mês atual</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className={isDark ? "bg-white/[0.03] text-slate-300" : "bg-slate-100 text-slate-700"}>
                    <th className="text-left px-4 py-2.5 font-semibold">Mês</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Qtd Comprada</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Custo Total</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Custo Unit.</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Qtd Vendida</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Faturamento</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Preço Venda</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Lucro Bruto</th>
                    <th className="text-right px-3 py-2.5 font-semibold">Margem %</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Saldo (Ent − Sai)</th>
                  </tr>
                </thead>
                <tbody>
                  {analise.meses.map((m: any) => (
                    <tr key={m.key} className="border-t border-white/5 hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-semibold">{m.label}</td>
                      <td className="px-3 py-2.5 text-right">{fmtNum(m.qtdCompra)}</td>
                      <td className="px-3 py-2.5 text-right text-sky-400 font-medium">{fmtMoney(m.valCompra)}</td>
                      <td className="px-3 py-2.5 text-right">{m.custoMedioUnit > 0 ? fmtMoney(m.custoMedioUnit) : "—"}</td>
                      <td className="px-3 py-2.5 text-right font-medium">{fmtNum(m.qtdVenda)}</td>
                      <td className="px-3 py-2.5 text-right text-emerald-400 font-medium">{fmtMoney(m.fatVenda)}</td>
                      <td className="px-3 py-2.5 text-right">{m.precoMedioVenda > 0 ? fmtMoney(m.precoMedioVenda) : "—"}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{fmtMoney(m.lucroBruto)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold">{fmtPct(m.margemPct)}</td>
                      <td
                        className={cn(
                          "px-4 py-2.5 text-right font-bold",
                          m.saldoQtd > 0 ? "text-amber-400" : "text-emerald-400"
                        )}
                      >
                        {m.saldoQtd > 0 ? `+${fmtNum(m.saldoQtd)}` : fmtNum(m.saldoQtd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Por Loja + Últimas Notas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={cn("rounded-2xl border overflow-hidden", cardBg)}>
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold">Comparativo por Loja (3M + Atual)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={isDark ? "bg-white/[0.03] text-slate-300" : "bg-slate-100 text-slate-700"}>
                      <th className="text-left px-4 py-2.5">Loja</th>
                      <th className="text-right px-3 py-2.5">Entrou</th>
                      <th className="text-right px-3 py-2.5">Vendeu</th>
                      <th className="text-right px-3 py-2.5">Saldo</th>
                      <th className="text-right px-3 py-2.5">Margem</th>
                      <th className="text-right px-4 py-2.5">Comp/Vend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analise.porLoja.map((l: any) => (
                      <tr key={l.idEmpresa} className="border-t border-white/5">
                        <td className="px-4 py-2.5 font-medium">{l.loja}</td>
                        <td className="px-3 py-2.5 text-right">{fmtNum(l.qtdCompra)}</td>
                        <td className="px-3 py-2.5 text-right">{fmtNum(l.qtdVenda)}</td>
                        <td className={cn("px-3 py-2.5 text-right font-semibold", l.saldoQtd > 0 ? "text-amber-400" : "text-emerald-400")}>
                          {l.saldoQtd > 0 ? `+${fmtNum(l.saldoQtd)}` : fmtNum(l.saldoQtd)}
                        </td>
                        <td className="px-3 py-2.5 text-right">{fmtPct(l.margemPct)}</td>
                        <td className={cn("px-4 py-2.5 text-right font-bold", l.ratioCompraVenda > 1.3 ? "text-rose-400" : "text-emerald-400")}>
                          {l.ratioCompraVenda}x
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={cn("rounded-2xl border overflow-hidden", cardBg)}>
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-bold">Últimas Notas de Entrada</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className={isDark ? "bg-white/[0.03] text-slate-300" : "bg-slate-100 text-slate-700"}>
                      <th className="text-left px-3 py-2.5">Data</th>
                      <th className="text-left px-2 py-2.5">Loja</th>
                      <th className="text-left px-2 py-2.5">NF</th>
                      <th className="text-left px-2 py-2.5">Fornecedor</th>
                      <th className="text-right px-2 py-2.5">Qtd</th>
                      <th className="text-right px-3 py-2.5">Custo Unit.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analise.ultimasNotas.length === 0 ? (
                      <tr>
                        <td colSpan={6} className={cn("px-4 py-4 text-center", textMuted)}>
                          Nenhuma entrada nos últimos 3 meses.
                        </td>
                      </tr>
                    ) : (
                      analise.ultimasNotas.map((n: any, idx: number) => (
                        <tr key={idx} className="border-t border-white/5">
                          <td className="px-3 py-2 whitespace-nowrap">{n.dataEntrada}</td>
                          <td className="px-2 py-2">L{n.idEmpresa}</td>
                          <td className="px-2 py-2">{n.numNota}</td>
                          <td className="px-2 py-2 max-w-[140px] truncate">{n.fornecedor}</td>
                          <td className="px-2 py-2 text-right">{fmtNum(n.qtd)}</td>
                          <td className="px-3 py-2 text-right font-semibold text-sky-400">{fmtMoney(n.custoUnit)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
