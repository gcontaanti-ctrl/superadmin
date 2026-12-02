import { useState, useEffect, useMemo } from "react";
import {
  FileSpreadsheet, TrendingUp, TrendingDown, DollarSign, Building2,
  Search, Download, AlertTriangle, ChevronRight, ChevronDown, Layers, Receipt,
  Filter, RefreshCw, Eye, EyeOff, ArrowUpRight, ArrowDownRight, X, HelpCircle
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from "recharts";
import { toast } from "sonner";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

interface DreDespesasModuleProps {
  selectedStore: string;
}

type SubTab = "dre" | "comparativo" | "multinivel" | "despesas" | "lancamentos";

export function DreDespesasModule({ selectedStore }: DreDespesasModuleProps) {
  const { isDark } = useTheme();
  const [subTab, setSubTab] = useState<SubTab>(() => {
    try {
      const saved = localStorage.getItem("horus_dre_subtab") as SubTab | null;
      return saved && ["dre", "comparativo", "multinivel", "despesas", "lancamentos"].includes(saved) ? saved : "dre";
    } catch {
      return "dre";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("horus_dre_subtab", subTab);
    } catch {}
  }, [subTab]);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [mostrarAposImpostos, setMostrarAposImpostos] = useState(false);
  const [incluirTransitorias, setIncluirTransitorias] = useState(false);

  // Modo de período da DRE: Mês a Mês (3M / 6M / 1M) ou Filtro Personalizado
  const [dreModoPeriodo, setDreModoPeriodo] = useState<"meses" | "data">("meses");
  const [dreQtdMeses, setDreQtdMeses] = useState<1 | 3 | 6>(3);
  const [dreStartDate, setDreStartDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [dreEndDate, setDreEndDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [dreStoreOverride, setDreStoreOverride] = useState<string>("herdar");
  const [dreBlocoFiltro, setDreBlocoFiltro] = useState<"todos" | "vendas" | "despesas" | "resultados">("todos");
  const [dreBuscaTexto, setDreBuscaTexto] = useState<string>("");

  const effectiveStore = dreStoreOverride === "herdar" ? (selectedStore || "todas") : dreStoreOverride;

  const aplicarAtalhoData = (atalho: "hoje" | "7d" | "15d" | "mes_atual" | "mes_anterior" | "90d") => {
    const hoje = new Date();
    const toIso = (d: Date) => d.toISOString().slice(0, 10);
    let ini = toIso(hoje);
    let fim = toIso(hoje);
    if (atalho === "7d") {
      const d = new Date(hoje); d.setDate(d.getDate() - 6); ini = toIso(d);
    } else if (atalho === "15d") {
      const d = new Date(hoje); d.setDate(d.getDate() - 14); ini = toIso(d);
    } else if (atalho === "mes_atual") {
      ini = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-01`;
    } else if (atalho === "mes_anterior") {
      const d1 = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
      const d2 = new Date(hoje.getFullYear(), hoje.getMonth(), 0);
      ini = toIso(d1); fim = toIso(d2);
    } else if (atalho === "90d") {
      const d = new Date(hoje); d.setDate(d.getDate() - 89); ini = toIso(d);
    }
    setDreModoPeriodo("data");
    setDreStartDate(ini);
    setDreEndDate(fim);
    setTimeout(() => fetchDre(false, ini, fim), 0);
  };

  // Filtros de Lançamentos & Despesas
  const [buscaConta, setBuscaConta] = useState("");
  const [grupoFiltro, setGrupoFiltro] = useState("todos");
  const [anoMesFiltro, setAnoMesFiltro] = useState("todos");
  const [contaSelecionada, setContaSelecionada] = useState<string>("");
  const [buscaLancamento, setBuscaLancamento] = useState("");
  const [lancamentos, setLancamentos] = useState<any[]>([]);
  const [loadingLanc, setLoadingLanc] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, any[]>>({});
  const [loadingAccountKey, setLoadingAccountKey] = useState<string>("");
  const [mesMultinivel, setMesMultinivel] = useState<string>("2026-10");
  const [selectedLanc, setSelectedLanc] = useState<any>(null);
  const [raioX, setRaioX] = useState<any>(null);
  const [loadingRaioX, setLoadingRaioX] = useState(false);

  // Drill-down 3 níveis na própria tabela DRE (para TODOS os campos)
  const [expandedDreL1, setExpandedDreL1] = useState<Record<string, boolean>>({});
  const [expandedDreL2, setExpandedDreL2] = useState<Record<string, boolean>>({});
  const [dreSecoesData, setDreSecoesData] = useState<any[] | null>(null);
  const [loadingDreSecoes, setLoadingDreSecoes] = useState(false);
  const [dreLancMap, setDreLancMap] = useState<Record<string, any[]>>({});
  const [loadingDreLancKey, setLoadingDreLancKey] = useState<string>("");

  useEffect(() => {
    setDreSecoesData(null);
    setDreLancMap({});
    setExpandedDreL2({});
  }, [effectiveStore, dreModoPeriodo, dreQtdMeses]);

  const ensureDreSecoes = async () => {
    if (dreSecoesData !== null || loadingDreSecoes) return;
    setLoadingDreSecoes(true);
    try {
      const qs = new URLSearchParams({
        idEmpresa: effectiveStore,
        meses: String(dreQtdMeses),
        _t: String(Date.now())
      });
      if (dreModoPeriodo === "data" && dreStartDate && dreEndDate) {
        qs.set("startDate", dreStartDate);
        qs.set("endDate", dreEndDate);
      }
      const res = await fetch(`/api/contabilidade/dre-secoes?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setDreSecoesData(json.secoes || []);
    } catch {
      toast.error("Erro ao carregar detalhamento por seção da DRE.");
    } finally {
      setLoadingDreSecoes(false);
    }
  };

  const toggleDreL1 = (lineId: string) => {
    setExpandedDreL1(prev => ({ ...prev, [lineId]: !prev[lineId] }));
  };

  const toggleDreL2 = async (l2Key: string, opts: { kind: "secoes" | "lancamentos" | "composicao"; classificacao?: string }) => {
    const willOpen = !expandedDreL2[l2Key];
    setExpandedDreL2(prev => ({ ...prev, [l2Key]: willOpen }));
    if (!willOpen) return;

    if (opts.kind === "secoes") {
      await ensureDreSecoes();
    } else if (opts.kind === "lancamentos" && opts.classificacao && !dreLancMap[l2Key]) {
      setLoadingDreLancKey(l2Key);
      try {
        const qs = new URLSearchParams({
          idEmpresa: effectiveStore,
          classificacao: opts.classificacao,
          limit: "120",
          _t: String(Date.now())
        });
        if (dreModoPeriodo === "data" && dreStartDate && dreEndDate) {
          qs.set("startDate", dreStartDate);
          qs.set("endDate", dreEndDate);
        } else {
          const pList: any[] = data?.periodos || [];
          if (pList.length > 0 && pList[0]?.anoMes && pList[pList.length - 1]?.anoMes) {
            const firstYm = String(pList[0].anoMes);
            const lastYm = String(pList[pList.length - 1].anoMes);
            const [ly, lm] = lastYm.split("-").map(Number);
            const lastDay = new Date(ly, lm, 0).getDate();
            qs.set("startDate", `${firstYm}-01`);
            qs.set("endDate", `${lastYm}-${String(lastDay).padStart(2, "0")}`);
          } else {
            const now = new Date();
            const sRef = new Date(now.getFullYear(), now.getMonth() - dreQtdMeses, 1);
            const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
            qs.set("startDate", `${sRef.getFullYear()}-${String(sRef.getMonth() + 1).padStart(2, "0")}-01`);
            qs.set("endDate", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`);
          }
        }
        const res = await fetch(`/api/contabilidade/despesas-lancamentos?${qs.toString()}`, { cache: "no-store" });
        const json = await res.json();
        setDreLancMap(prev => ({ ...prev, [l2Key]: json.lista || [] }));
      } catch {
        toast.error("Erro ao carregar lançamentos da conta.");
      } finally {
        setLoadingDreLancKey("");
      }
    }
  };

  const openRaioX = async (lanc: any) => {
    setSelectedLanc(lanc);
    setRaioX(null);
    if (!lanc?.idPlanilha) return;
    setLoadingRaioX(true);
    try {
      const res = await fetch(`/api/contabilidade/planilha-detalhe?idPlanilha=${lanc.idPlanilha}&_t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setRaioX(json);
    } catch (err) {
      console.error("Erro Raio-X:", err);
      toast.error("Erro ao carregar detalhes profundos da planilha.");
    } finally {
      setLoadingRaioX(false);
    }
  };

  const fmtCurrency = (val: number) => {
    const num = Number(val) || 0;
    return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const fmtPct = (val: number) => `${(Number(val) || 0).toFixed(1).replace(".", ",")}%`;

  const fetchDre = async (silent = false, overrideStart?: string, overrideEnd?: string) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams({
        idEmpresa: effectiveStore,
        meses: String(dreQtdMeses),
        _t: String(Date.now())
      });
      const sDate = overrideStart ?? dreStartDate;
      const eDate = overrideEnd ?? dreEndDate;
      if ((overrideStart || dreModoPeriodo === "data") && sDate && eDate) {
        qs.set("startDate", sDate);
        qs.set("endDate", eDate);
      }
      const res = await fetch(`/api/contabilidade/dre-comparativo?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setDreSecoesData(null);
      setDreLancMap({});
      setLastUpdated(new Date().toLocaleTimeString("pt-BR"));
    } catch (err: any) {
      console.error("Erro DRE:", err);
      if (!silent) toast.error("Erro ao carregar DRE e Comparativo.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchLancamentos = async (overrideConta?: string, silent = false) => {
    if (!silent) setLoadingLanc(true);
    try {
      const cls = overrideConta !== undefined ? overrideConta : contaSelecionada;
      const qs = new URLSearchParams({
        idEmpresa: selectedStore || "todas",
        limit: "800",
        _t: String(Date.now())
      });
      if (anoMesFiltro && anoMesFiltro !== "todos") qs.set("anoMes", anoMesFiltro);
      if (cls) qs.set("classificacao", cls);
      if (grupoFiltro && grupoFiltro !== "todos") qs.set("grupo", grupoFiltro);
      if (buscaLancamento.trim()) qs.set("busca", buscaLancamento.trim());

      const res = await fetch(`/api/contabilidade/despesas-lancamentos?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setLancamentos(json.lista || []);
      setLastUpdated(new Date().toLocaleTimeString("pt-BR"));
    } catch (err) {
      console.error("Erro lançamentos:", err);
      if (!silent) toast.error("Erro ao buscar lançamentos de despesas.");
    } finally {
      if (!silent) setLoadingLanc(false);
    }
  };

  useEffect(() => {
    fetchDre();
  }, [effectiveStore, dreModoPeriodo, dreQtdMeses]);

  useEffect(() => {
    if (subTab === "lancamentos") {
      fetchLancamentos();
    }
  }, [subTab, selectedStore, anoMesFiltro, grupoFiltro, contaSelecionada]);

  // Atualização automática em tempo real a cada 60 segundos direto do DB2
  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      fetchDre(true);
      if (subTab === "lancamentos") {
        fetchLancamentos(undefined, true);
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [autoRefresh, subTab, selectedStore, anoMesFiltro, grupoFiltro, contaSelecionada, buscaLancamento, dreModoPeriodo, dreQtdMeses, dreStartDate, dreEndDate]);

  const periodos: any[] = data?.periodos || [];
  const periodosFechados = useMemo(() => periodos.filter(p => !p.isCurrent), [periodos]);
  const drePorPeriodo = data?.drePorPeriodo || {};

  // Alerta de pico em Despesas Financeiras (42105)
  const picoFinanceiro = useMemo(() => {
    const vals = periodosFechados.map(p => ({
      label: p.label,
      val: drePorPeriodo[p.key]?.FINANCEIRAS || 0
    }));
    const maxItem = vals.reduce((acc, cur) => (cur.val > acc.val ? cur : acc), { label: "", val: 0 });
    const minVal = vals.length > 0 ? Math.min(...vals.map(v => v.val)) : 0;
    if (maxItem.val > 150000 && maxItem.val > minVal * 3) {
      return maxItem;
    }
    return null;
  }, [periodosFechados, drePorPeriodo]);

  const contasFiltradas = useMemo(() => {
    const list: any[] = data?.despesasPorConta || [];
    return list.filter(c => {
      if (!incluirTransitorias && c.isTransitoria) return false;
      if (grupoFiltro !== "todos" && c.grpCode !== grupoFiltro) return false;
      if (buscaConta.trim()) {
        const q = buscaConta.toLowerCase();
        return (
          String(c.conta || "").toLowerCase().includes(q) ||
          String(c.classificacao || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, incluirTransitorias, grupoFiltro, buscaConta]);

  const chartData = useMemo(() => {
    return periodos.map(p => {
      const b = drePorPeriodo[p.key] || {};
      return {
        mes: p.label,
        Faturamento: Math.round(b.fatLiquido || 0),
        "Lucro Bruto": Math.round(b.lucroBruto || 0),
        "Desp. Operacionais": Math.round(b.despOperacionais || 0),
        "Desp. Financeiras": Math.round(b.FINANCEIRAS || 0),
        "Res. Operacional": Math.round(b.resultadoOperacional || 0)
      };
    });
  }, [periodos, drePorPeriodo]);

  const openContaLancamentos = (classificacao: string) => {
    setContaSelecionada(classificacao);
    setSubTab("lancamentos");
  };

  const toggleGroup = (grpKey: string) => {
    setExpandedGroups(prev => ({ ...prev, [grpKey]: !prev[grpKey] }));
  };

  const toggleAccountDrill = async (classificacao: string) => {
    const key = `${mesMultinivel}_${classificacao}`;
    if (expandedAccounts[key]) {
      setExpandedAccounts(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    setLoadingAccountKey(key);
    try {
      const qs = new URLSearchParams({
        idEmpresa: selectedStore || "todas",
        classificacao,
        limit: "500",
        _t: String(Date.now())
      });
      if (mesMultinivel !== "todos") qs.set("anoMes", mesMultinivel);
      const res = await fetch(`/api/contabilidade/despesas-lancamentos?${qs.toString()}`, { cache: "no-store" });
      const json = await res.json();
      setExpandedAccounts(prev => ({ ...prev, [key]: json.lista || [] }));
    } catch {
      toast.error("Erro ao carregar lançamentos da conta.");
    } finally {
      setLoadingAccountKey("");
    }
  };

  const multinivelGrupos = useMemo(() => {
    const list: any[] = data?.despesasPorConta || [];
    const mesObj = periodos.find(p => p.anoMes === mesMultinivel);
    const map = new Map<string, { grpCode: string; grupo: string; total: number; contas: any[] }>();

    for (const c of list) {
      if (!incluirTransitorias && c.isTransitoria) continue;
      const val = mesObj ? (c.meses?.[mesObj.key] || 0) : (c.totalGeral || 0);
      if (Math.abs(val) < 0.01 && mesObj) continue;

      if (!map.has(c.grpCode)) {
        map.set(c.grpCode, { grpCode: c.grpCode, grupo: c.grupo, total: 0, contas: [] });
      }
      const g = map.get(c.grpCode)!;
      g.total += val;
      g.contas.push({ ...c, valorMes: val });
    }
    return Array.from(map.values())
      .map(g => ({ ...g, contas: g.contas.sort((a, b) => Math.abs(b.valorMes) - Math.abs(a.valorMes)) }))
      .sort((a, b) => Math.abs(b.total) - Math.abs(a.total));
  }, [data, periodos, mesMultinivel, incluirTransitorias]);

  const exportLancamentosCsv = () => {
    if (!lancamentos.length) return;
    const header = "DATA_MOV;DATA_LANC;LOJA;CLASSIFICACAO;CONTA;GRUPO;D_C;VALOR;ORIGEM;USUARIO;HISTORICO\n";
    const body = lancamentos.map(l => [
      l.dtMovimento,
      l.dtLancamento,
      `"${l.loja}"`,
      `"${l.classificacao}"`,
      `"${l.conta.replace(/"/g, '""')}"`,
      `"${l.grupo}"`,
      l.nat,
      Number(l.valorLiquido || 0).toFixed(2).replace(".", ","),
      `"${l.origem}"`,
      `"${l.usuario.replace(/"/g, '""')}"`,
      `"${l.historico.replace(/"/g, '""')}"`
    ].join(";")).join("\n");

    const blob = new Blob(["\uFEFF" + header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Despesas_Lancamentos_${selectedStore || "todas"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // KPIs do último mês fechado
  const lastClosed = periodosFechados[periodosFechados.length - 1];
  const prevClosed = periodosFechados[periodosFechados.length - 2];
  const bLast = lastClosed ? (drePorPeriodo[lastClosed.key] || {}) : {};
  const bPrev = prevClosed ? (drePorPeriodo[prevClosed.key] || {}) : {};
  const varFatPct = bPrev.fatLiquido > 0 ? ((bLast.fatLiquido - bPrev.fatLiquido) / bPrev.fatLiquido) * 100 : 0;

  // Linhas da DRE (todas com suporte a 3 níveis + explicação didática no hover)
  const dreLines: Array<{
    id: string;
    label: string;
    tip: string;
    tipDetail: string;
    get: (b: any) => number;
    type: string;
    grp?: string;
    secaoKey?: "fatBruto" | "descontos" | "fatLiquido" | "cmv" | "lucroBruto" | "impostosVenda" | "margemAposImp";
    sign?: 1 | -1;
    compGroup?: "despOperacionais" | "resultadoOperacional" | "resultadoLiquido";
  }> = [
    {
      id: "fatBruto",
      label: "1. Faturamento Bruto de Vendas",
      tip: "Tudo o que foi vendido nos caixas antes de tirar os descontos.",
      tipDetail: "Soma total dos cupons/notas de venda emitidos no período.",
      get: (b: any) => b.fatBruto || 0,
      type: "normal",
      secaoKey: "fatBruto",
      sign: 1
    },
    {
      id: "descontos",
      label: "(-) Descontos Concedidos",
      tip: "Total de descontos dados aos clientes na hora da compra.",
      tipDetail: "Reduz o Faturamento Bruto. Quanto menor, mais margem sobra para a loja.",
      get: (b: any) => -(b.descontos || 0),
      type: "neg",
      secaoKey: "descontos",
      sign: -1
    },
    {
      id: "fatLiquido",
      label: "(=) Faturamento Líquido (Receita Bruta)",
      tip: "Valor real que entrou de vendas depois de descontar os descontos.",
      tipDetail: "É a base 100% da DRE: todos os percentuais (AV %) comparam com este valor.",
      get: (b: any) => b.fatLiquido || 0,
      type: "subtotal",
      secaoKey: "fatLiquido",
      sign: 1
    },
    {
      id: "cmv",
      label: "(-) Custo das Mercadorias Vendidas (CMV)",
      tip: "Quanto o supermercado pagou pelas mercadorias que foram vendidas.",
      tipDetail: "Não é o que foi comprado no mês, e sim o custo exato dos produtos que passaram no caixa.",
      get: (b: any) => -(b.cmv || 0),
      type: "neg",
      secaoKey: "cmv",
      sign: -1
    },
    {
      id: "lucroBruto",
      label: "(=) Lucro Bruto (Margem Bruta Gerencial)",
      tip: "Quanto sobrou da venda após pagar o custo da mercadoria (Faturamento Líquido − CMV).",
      tipDetail: "É com esse dinheiro que a loja paga salários, energia, aluguel e despesas. Se for menor que as despesas, fecha negativo.",
      get: (b: any) => b.lucroBruto || 0,
      type: "highlight_green",
      secaoKey: "lucroBruto",
      sign: 1
    },
    ...(mostrarAposImpostos ? [
      {
        id: "impostosVenda",
        label: "(-) Impostos s/ Vendas (ICMS + PIS + COFINS)",
        tip: "Impostos incidentes diretamente sobre as vendas (ICMS, PIS e COFINS).",
        tipDetail: "Calculado sobre os itens vendidos no período.",
        get: (b: any) => -(b.impostosVenda || 0),
        type: "neg",
        secaoKey: "impostosVenda",
        sign: -1
      },
      {
        id: "margemAposImp",
        label: "(=) Margem Líquida após Impostos s/ Venda",
        tip: "Lucro Bruto já descontando os impostos diretos sobre a venda.",
        tipDetail: "Fórmula: Lucro Bruto − (ICMS + PIS + COFINS).",
        get: (b: any) => (b.lucroBruto || 0) - (b.impostosVenda || 0),
        type: "subtotal",
        secaoKey: "margemAposImp",
        sign: 1
      }
    ] : []),
    {
      id: "PESSOAL",
      label: "(-) Despesas com Pessoal (42103)",
      tip: "Gastos com funcionários e sócios: salários, pró-labore, FGTS, INSS, férias e rescisões.",
      tipDetail: "Grupo contábil 42103*. Clique para ver cada conta e os lançamentos.",
      get: (b: any) => -(b.PESSOAL || 0),
      type: "neg",
      grp: "PESSOAL"
    },
    {
      id: "ADMINISTRATIVAS",
      label: "(-) Despesas Gerais e Administrativas (42102)",
      tip: "Despesas do dia a dia da loja: energia, água, aluguel, contabilidade, material de consumo e manutenção.",
      tipDetail: "Grupo contábil 42102*. Clique para auditar conta por conta.",
      get: (b: any) => -(b.ADMINISTRATIVAS || 0),
      type: "neg",
      grp: "ADMINISTRATIVAS"
    },
    {
      id: "COMERCIAIS_MKT",
      label: "(-) Despesas Comerciais e Marketing (42101)",
      tip: "Gastos para vender e operar o comercial: propaganda, panfletos, mensalidades de sistema/PDV e fretes.",
      tipDetail: "Grupo contábil 42101*.",
      get: (b: any) => -(b.COMERCIAIS_MKT || 0),
      type: "neg",
      grp: "COMERCIAIS_MKT"
    },
    {
      id: "TAXAS_IMPOSTOS",
      label: "(-) Impostos e Taxas Operacionais (42104)",
      tip: "Taxas municipais, estaduais, alvarás, IPTU e tributos lançados como despesa operacional.",
      tipDetail: "Grupo contábil 42104*.",
      get: (b: any) => -(b.TAXAS_IMPOSTOS || 0),
      type: "neg",
      grp: "TAXAS_IMPOSTOS"
    },
    {
      id: "PERDAS_QUEBRAS",
      label: "(-) Perdas e Quebras de Estoque (422)",
      tip: "Mercadorias vencidas, avariadas, quebras de açougue/hortifrúti e ajustes de inventário.",
      tipDetail: "Grupo contábil 422*. Mostra quanto se perdeu em estoque.",
      get: (b: any) => -(b.PERDAS_QUEBRAS || 0),
      type: "neg",
      grp: "PERDAS_QUEBRAS"
    },
    {
      id: "despOperacionais",
      label: "(=) Total das Despesas Operacionais",
      tip: "Soma de todas as despesas para manter as lojas abertas (Pessoal + Adm + Comercial + Taxas + Perdas).",
      tipDetail: "Se este valor passar do Lucro Bruto, a operação fecha no prejuízo.",
      get: (b: any) => -(b.despOperacionais || 0),
      type: "highlight_amber",
      compGroup: "despOperacionais"
    },
    {
      id: "resultadoOperacional",
      label: mostrarAposImpostos ? "(=) Resultado Operacional (após Imp. Venda)" : "(=) Resultado Operacional / EBITDA Gerencial",
      tip: "Mostra se a operação da loja deu lucro ou prejuízo antes dos juros/bancos.",
      tipDetail: "Fórmula: Lucro Bruto − Total das Despesas Operacionais. Verde = positivo; Vermelho = negativo.",
      get: (b: any) => mostrarAposImpostos ? (b.resultadoOperacionalAposImp || 0) : (b.resultadoOperacional || 0),
      type: "highlight_blue",
      compGroup: "resultadoOperacional"
    },
    {
      id: "FINANCEIRAS",
      label: "(-) Despesas Financeiras e Bancárias (42105)",
      tip: "Custos financeiros: juros de limite/cheque especial, taxas de cartão, tarifas bancárias e juros pagos a fornecedores.",
      tipDetail: "Grupo contábil 42105*. Atenção especial a juros sobre limite.",
      get: (b: any) => -(b.FINANCEIRAS || 0),
      type: "neg",
      grp: "FINANCEIRAS"
    },
    {
      id: "resultadoLiquido",
      label: "(=) Resultado Líquido Gerencial",
      tip: "Resultado final do mês: diz se a empresa realmente fechou no LUCRO (Positivo) ou PREJUÍZO (Negativo).",
      tipDetail: "Fórmula: Resultado Operacional − Despesas Financeiras.",
      get: (b: any) => mostrarAposImpostos ? (b.resultadoLiquidoAposImp || 0) : (b.resultadoLiquido || 0),
      type: "total",
      compGroup: "resultadoLiquido"
    },
    ...(incluirTransitorias ? [
      {
        id: "TRANSITORIA_NUMERARIO",
        label: "[Informativo] Movimentação Numerários (4220115/425)",
        tip: "Movimentação interna de sangrias, suprimentos e transferências de caixa/cofre.",
        tipDetail: "Não entra no lucro/prejuízo porque é dinheiro trocando de lugar (não é despesa real).",
        get: (b: any) => b.TRANSITORIA_NUMERARIO || 0,
        type: "normal",
        grp: "TRANSITORIA_NUMERARIO"
      }
    ] : [])
  ];

  const fatTotal3M = periodosFechados.reduce((s, p) => s + (drePorPeriodo[p.key]?.fatLiquido || 0), 0);

  return (
    <div className="space-y-6 pb-10">
      {/* Cabeçalho + Sub-abas */}
      <div className={cn(
        "rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4",
        isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm"
      )}>
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 grid place-items-center text-white shadow-lg">
            <FileSpreadsheet className="size-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
              DRE Gerencial, Despesas & Comparativo 3 Meses
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                DB2 TEMPO REAL
              </span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Faturamento & CMV reais (`ESTOQUE_ANALITICO`) cruzados com despesas contábeis (`CONTABIL_MOVIMENTO` 42*)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "dre", label: "DRE Gerencial (3M)", icon: FileSpreadsheet },
            { id: "comparativo", label: "Comparativo Lojas", icon: Building2 },
            { id: "multinivel", label: "Multinível por Mês", icon: Layers },
            { id: "despesas", label: "Despesas por Conta", icon: DollarSign },
            { id: "lancamentos", label: "Lançamentos (Auditoria)", icon: Receipt }
          ].map(t => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as SubTab)}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border",
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow"
                    : isDark
                      ? "bg-slate-800/70 border-white/10 text-slate-300 hover:bg-slate-800"
                      : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                )}
              >
                <Icon className="size-3.5" />
                {t.label}
              </button>
            );
          })}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={cn(
              "px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5",
              autoRefresh
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                : isDark ? "border-white/10 bg-slate-800/70 text-muted-foreground" : "border-slate-200 bg-slate-100 text-slate-600"
            )}
            title="Atualiza automaticamente direto do banco DB2 a cada 60 segundos"
          >
            <span className={cn("size-2 rounded-full", autoRefresh ? "bg-emerald-400 animate-pulse" : "bg-slate-500")} />
            {autoRefresh ? `Ao Vivo (60s)${lastUpdated ? ` · ${lastUpdated}` : ""}` : "Ao Vivo Pausado"}
          </button>
          <button
            onClick={() => { fetchDre(); if (subTab === "lancamentos") fetchLancamentos(); }}
            disabled={loading}
            className={cn(
              "p-2 rounded-xl border text-xs flex items-center gap-1",
              isDark ? "border-white/10 bg-slate-800/70 hover:bg-slate-800" : "border-slate-200 bg-slate-100 hover:bg-slate-200"
            )}
            title="Atualizar dados do DB2"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* KPIs do Último Mês Fechado */}
      {lastClosed && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className={cn("rounded-2xl border p-4", isDark ? "bg-slate-900/60 border-white/10" : "bg-white border-slate-200")}>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Faturamento ({lastClosed.label})
            </span>
            <div className="text-xl font-bold mt-1">{fmtCurrency(bLast.fatLiquido)}</div>
            <div className={cn("text-xs mt-1 flex items-center gap-1", varFatPct >= 0 ? "text-emerald-400" : "text-rose-400")}>
              {varFatPct >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {varFatPct >= 0 ? "+" : ""}{varFatPct.toFixed(1)}% vs {prevClosed?.label}
            </div>
          </div>

          <div className={cn("rounded-2xl border p-4", isDark ? "bg-slate-900/60 border-white/10" : "bg-white border-slate-200")}>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Lucro Bruto ({lastClosed.label})
            </span>
            <div className="text-xl font-bold text-emerald-400 mt-1">{fmtCurrency(bLast.lucroBruto)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              Margem Bruta: <strong className="text-foreground">{fmtPct(bLast.margemBrutaPct)}</strong>
            </div>
          </div>

          <div className={cn("rounded-2xl border p-4", isDark ? "bg-slate-900/60 border-white/10" : "bg-white border-slate-200")}>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Desp. Operacionais ({lastClosed.label})
            </span>
            <div className="text-xl font-bold text-amber-400 mt-1">{fmtCurrency(bLast.despOperacionais)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {bLast.fatLiquido > 0 ? fmtPct((bLast.despOperacionais / bLast.fatLiquido) * 100) : "0,0%"} sobre vendas
            </div>
          </div>

          <div className={cn("rounded-2xl border p-4", isDark ? "bg-slate-900/60 border-white/10" : "bg-white border-slate-200")}>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Resultado Operacional ({lastClosed.label})
            </span>
            <div className={cn("text-xl font-bold mt-1", (bLast.resultadoOperacional || 0) >= 0 ? "text-cyan-400" : "text-rose-400")}>
              {fmtCurrency(bLast.resultadoOperacional)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Antes de Desp. Financeiras</div>
          </div>

          <div className={cn("rounded-2xl border p-4", isDark ? "bg-slate-900/60 border-white/10" : "bg-white border-slate-200")}>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Desp. Financeiras ({lastClosed.label})
            </span>
            <div className="text-xl font-bold text-rose-400 mt-1">{fmtCurrency(bLast.FINANCEIRAS)}</div>
            <div className="text-xs text-muted-foreground mt-1">
              <button
                onClick={() => { setGrupoFiltro("FINANCEIRAS"); setSubTab("lancamentos"); }}
                className="underline hover:text-foreground"
              >
                Ver lançamentos 42105
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alerta se houver pico em Despesas Financeiras */}
      {picoFinanceiro && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="size-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <strong className="text-amber-300">Ponto de atenção em Despesas Financeiras (42105):</strong>{" "}
              Em <strong>{picoFinanceiro.label}</strong> as despesas financeiras somaram{" "}
              <strong>{fmtCurrency(picoFinanceiro.val)}</strong>. Clique para auditar lançamentos de{" "}
              <em>Juros s/ Limite / Cobertura de Saldo</em>.
            </div>
          </div>
          <button
            onClick={() => { setGrupoFiltro("FINANCEIRAS"); setContaSelecionada(""); setSubTab("lancamentos"); }}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold shrink-0 border border-amber-500/30"
          >
            Auditar Lançamentos
          </button>
        </div>
      )}

      {/* ABA 1: DRE GERENCIAL */}
      {subTab === "dre" && (
        <div className="space-y-4">
          {/* PAINEL DE FECHAMENTO E COMPARATIVO: POSITIVO vs NEGATIVO */}
          {periodos.length > 0 && (
            <div className={cn("rounded-2xl border p-4 space-y-3", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <TrendingUp className="size-4 text-emerald-400" />
                    Fechamento & Comparativo (Positivo vs Negativo)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Resultado Líquido Gerencial mês a mês (Lucro Bruto menos Despesas Operacionais e Financeiras) e situação por loja
                  </p>
                </div>
                {lastClosed && (
                  <span className={cn(
                    "px-3 py-1 rounded-full text-xs font-bold border",
                    (mostrarAposImpostos ? (bLast.resultadoLiquidoAposImp || 0) : (bLast.resultadoLiquido || 0)) >= 0
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-rose-500/15 border-rose-500/40 text-rose-300"
                  )}>
                    Último Mês Fechado ({lastClosed.label}): {(mostrarAposImpostos ? (bLast.resultadoLiquidoAposImp || 0) : (bLast.resultadoLiquido || 0)) >= 0 ? "FECHOU POSITIVO" : "FECHOU NEGATIVO"}
                  </span>
                )}
              </div>

              {/* Cards por Mês */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {periodos.map((p, pIdx) => {
                  const b = drePorPeriodo[p.key] || {};
                  const resVal = mostrarAposImpostos ? (b.resultadoLiquidoAposImp || 0) : (b.resultadoLiquido || 0);
                  const fatVal = b.fatLiquido || 0;
                  const margemLiq = fatVal > 0 ? (resVal / fatVal) * 100 : 0;
                  const positivo = resVal >= 0;
                  const prevP = pIdx > 0 ? periodos[pIdx - 1] : null;
                  const prevB = prevP ? (drePorPeriodo[prevP.key] || {}) : null;
                  const prevRes = prevB ? (mostrarAposImpostos ? (prevB.resultadoLiquidoAposImp || 0) : (prevB.resultadoLiquido || 0)) : null;
                  const diffPrev = prevRes !== null && !p.isCurrent ? resVal - prevRes : null;

                  return (
                    <div
                      key={p.key}
                      className={cn(
                        "rounded-xl border p-3.5 flex flex-col gap-1.5",
                        positivo
                          ? (isDark ? "bg-emerald-500/10 border-emerald-500/30" : "bg-emerald-50 border-emerald-200")
                          : (isDark ? "bg-rose-500/10 border-rose-500/30" : "bg-rose-50 border-rose-200")
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{p.label}</span>
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide border",
                          positivo
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                            : "bg-rose-500/20 border-rose-500/40 text-rose-300"
                        )}>
                          {p.isCurrent ? (positivo ? "PARCIAL +" : "PARCIAL -") : (positivo ? "POSITIVO" : "NEGATIVO")}
                        </span>
                      </div>
                      <div className={cn("text-lg font-extrabold font-mono", positivo ? "text-emerald-300" : "text-rose-300")}>
                        {fmtCurrency(resVal)}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Margem Líq.: <strong className={positivo ? "text-emerald-300" : "text-rose-300"}>{fmtPct(margemLiq)}</strong></span>
                        <span>Bruto: <strong>{fmtPct(b.margemBrutaPct || 0)}</strong></span>
                      </div>
                      {diffPrev !== null && prevP && (
                        <div className={cn("text-[11px] font-semibold flex items-center gap-1 pt-0.5", diffPrev >= 0 ? "text-emerald-400" : "text-rose-400")}>
                          {diffPrev >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                          {diffPrev >= 0 ? "Melhorou" : "Piorou"} {fmtCurrency(Math.abs(diffPrev))} vs {prevP.label}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Comparativo rápido por Loja no último mês fechado */}
              {lastClosed && (data?.comparativoLojas || []).filter((l: any) => !l.isTotal).length > 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {(data?.comparativoLojas || []).filter((l: any) => !l.isTotal).map((loja: any) => {
                    const lb = loja.meses?.[lastClosed.key] || {};
                    const lRes = mostrarAposImpostos ? (lb.resultadoLiquidoAposImp || 0) : (lb.resultadoLiquido || 0);
                    const lPos = lRes >= 0;
                    return (
                      <div
                        key={loja.idEmpresa}
                        className={cn(
                          "rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs",
                          isDark ? "bg-slate-950/50 border-white/10" : "bg-slate-50 border-slate-200"
                        )}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{loja.nome}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {lastClosed.label} · Bruto: {fmtCurrency(lb.lucroBruto || 0)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className={cn("font-bold font-mono", lPos ? "text-emerald-400" : "text-rose-400")}>
                            {fmtCurrency(lRes)}
                          </div>
                          <span className={cn(
                            "text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded",
                            lPos ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                          )}>
                            {lPos ? "Positivo" : "Negativo"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        <div className={cn("rounded-2xl border overflow-visible", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
          <div className="p-4 border-b border-white/10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm">
                  Demonstrativo de Resultado (DRE) — {dreModoPeriodo === "data" ? `Período ${dreStartDate} a ${dreEndDate}` : dreQtdMeses === 1 ? "Mês Atual + Anterior" : `Últimos ${dreQtdMeses} Meses + Atual`}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Clique em <strong>qualquer linha</strong> da DRE para abrir em 3 níveis (Loja / Conta → Seção / Lançamento)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setMostrarAposImpostos(!mostrarAposImpostos)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5",
                    mostrarAposImpostos ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-300" : "border-white/10 text-muted-foreground"
                  )}
                >
                  {mostrarAposImpostos ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  Deduzir ICMS/PIS/COFINS
                </button>
                <button
                  onClick={() => setIncluirTransitorias(!incluirTransitorias)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5",
                    incluirTransitorias ? "bg-purple-500/20 border-purple-500/40 text-purple-300" : "border-white/10 text-muted-foreground"
                  )}
                >
                  {incluirTransitorias ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  Mostrar Numerários (4220115/425)
                </button>
              </div>
            </div>

            {/* Seletor Mês a Mês vs Filtro Personalizado */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mr-1">Período:</span>
                <button
                  onClick={() => setDreModoPeriodo("meses")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all",
                    dreModoPeriodo === "meses" ? "bg-sky-500/20 border-sky-500/40 text-sky-300" : "border-white/10 text-muted-foreground hover:bg-white/5"
                  )}
                >
                  Mês a Mês
                </button>
                {dreModoPeriodo === "meses" && (
                  <div className="flex items-center gap-1">
                    {([1, 3, 6] as const).map(n => (
                      <button
                        key={n}
                        onClick={() => setDreQtdMeses(n)}
                        className={cn(
                          "px-2 py-1 rounded-lg text-[11px] font-semibold border",
                          dreQtdMeses === n ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300" : "border-white/10 text-muted-foreground hover:bg-white/5"
                        )}
                      >
                        {n === 1 ? "1 Mês" : `${n} Meses`}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => setDreModoPeriodo("data")}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1",
                    dreModoPeriodo === "data" ? "bg-amber-500/20 border-amber-500/40 text-amber-300" : "border-white/10 text-muted-foreground hover:bg-white/5"
                  )}
                >
                  <Filter className="size-3" />
                  Filtro Personalizado
                </button>

                {dreModoPeriodo === "data" && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="date"
                      value={dreStartDate}
                      onChange={(e) => setDreStartDate(e.target.value)}
                      className={cn("px-2.5 py-1 rounded-lg border text-xs", isDark ? "bg-slate-950 border-white/15 text-white" : "bg-white border-slate-300")}
                    />
                    <span className="text-xs text-muted-foreground">até</span>
                    <input
                      type="date"
                      value={dreEndDate}
                      onChange={(e) => setDreEndDate(e.target.value)}
                      className={cn("px-2.5 py-1 rounded-lg border text-xs", isDark ? "bg-slate-950 border-white/15 text-white" : "bg-white border-slate-300")}
                    />
                    <button
                      onClick={() => fetchDre()}
                      disabled={loading}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                    >
                      Aplicar
                    </button>
                  </div>
                )}
              </div>

              {/* Linha 2 do Filtro Personalizado: Atalhos rápidos + Loja + Bloco + Busca */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {[
                    { id: "hoje", label: "Hoje" },
                    { id: "7d", label: "7 dias" },
                    { id: "15d", label: "15 dias" },
                    { id: "mes_atual", label: "Mês Atual" },
                    { id: "mes_anterior", label: "Mês Anterior" },
                    { id: "90d", label: "90 dias" },
                  ].map((at) => (
                    <button
                      key={at.id}
                      onClick={() => aplicarAtalhoData(at.id as any)}
                      className={cn(
                        "px-2 py-1 rounded-md text-[11px] font-medium border transition-colors",
                        isDark ? "border-white/10 bg-slate-950/60 text-slate-300 hover:bg-white/10" : "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                      )}
                    >
                      {at.label}
                    </button>
                  ))}
                </div>

                <select
                  value={dreStoreOverride}
                  onChange={(e) => setDreStoreOverride(e.target.value)}
                  className={cn("px-2.5 py-1 rounded-lg border text-xs", isDark ? "bg-slate-950 border-white/15 text-white" : "bg-white border-slate-300")}
                >
                  <option value="herdar">Loja: Filtro Global ({selectedStore === "todas" || !selectedStore ? "Todas" : `Loja ${selectedStore}`})</option>
                  <option value="todas">Todas as Lojas</option>
                  {(data?.lojas || []).map((l: any) => (
                    <option key={l.idEmpresa} value={String(l.idEmpresa)}>{l.nome}</option>
                  ))}
                </select>

                <select
                  value={dreBlocoFiltro}
                  onChange={(e) => setDreBlocoFiltro(e.target.value as any)}
                  className={cn("px-2.5 py-1 rounded-lg border text-xs", isDark ? "bg-slate-950 border-white/15 text-white" : "bg-white border-slate-300")}
                >
                  <option value="todos">Exibir: DRE Completa</option>
                  <option value="vendas">Somente Vendas, CMV e Lucro Bruto</option>
                  <option value="despesas">Somente Despesas</option>
                  <option value="resultados">Somente Resultados (Positivo/Negativo)</option>
                </select>

                <div className="relative min-w-[190px] flex-1 max-w-xs">
                  <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={dreBuscaTexto}
                    onChange={(e) => setDreBuscaTexto(e.target.value)}
                    placeholder="Buscar conta, seção ou linha..."
                    className={cn("w-full pl-8 pr-7 py-1 rounded-lg border text-xs", isDark ? "bg-slate-950 border-white/15 text-white placeholder:text-slate-500" : "bg-white border-slate-300")}
                  />
                  {dreBuscaTexto && (
                    <button onClick={() => setDreBuscaTexto("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white">
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-visible">
            <table className="w-full text-xs">
              <thead>
                <tr className={cn("border-b text-left", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}>
                  <th className="py-3 px-4 font-semibold min-w-[300px]">
                    <span className="inline-flex items-center gap-1.5">
                      Conta / Estrutura DRE (3 Níveis)
                      <span className="text-[10px] font-normal text-sky-400/90">(passe o mouse no ? para entender)</span>
                    </span>
                  </th>
                  {periodos.map(p => (
                    <th key={p.key} className="py-3 px-3 text-right font-semibold whitespace-nowrap">{p.label}</th>
                  ))}
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    {dreModoPeriodo === "data" ? "Total Período" : `Acumulado ${dreQtdMeses}M`}
                  </th>
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                    <span className="relative inline-flex items-center justify-end gap-1 group/av cursor-help">
                      <span>AV %</span>
                      <HelpCircle className="size-3 text-slate-400" />
                      <div className="pointer-events-none opacity-0 group-hover/av:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 z-50 w-64 p-2.5 rounded-xl bg-slate-950 border border-sky-500/30 shadow-2xl text-left font-normal text-[11px] text-slate-200 whitespace-normal">
                        <div className="font-bold text-sky-300 mb-0.5">Análise Vertical (AV %)</div>
                        Mostra quanto % esta linha representa sobre o <strong>Faturamento Líquido</strong> (que vale 100%). Nos subníveis, mostra o % dentro da loja.
                      </div>
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center font-semibold whitespace-nowrap">
                    <span className="relative inline-flex items-center justify-center gap-1 group/st cursor-help">
                      <span>Status / Var.</span>
                      <HelpCircle className="size-3 text-slate-400" />
                      <div className="pointer-events-none opacity-0 group-hover/st:opacity-100 transition-opacity absolute right-0 top-full mt-1.5 z-50 w-64 p-2.5 rounded-xl bg-slate-950 border border-sky-500/30 shadow-2xl text-left font-normal text-[11px] text-slate-200 whitespace-normal">
                        <div className="font-bold text-sky-300 mb-0.5">Fechamento & Variação</div>
                        Nos <strong>Resultados</strong> mostra se fechou <strong>POSITIVO</strong> ou <strong>NEGATIVO</strong>. Nas demais linhas, mostra se subiu (+) ou caiu (-) vs mês anterior.
                      </div>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {dreLines.filter((line) => {
                  if (dreBlocoFiltro === "vendas" && !line.secaoKey) return false;
                  if (dreBlocoFiltro === "despesas" && !line.grp && line.id !== "despOperacionais") return false;
                  if (dreBlocoFiltro === "resultados" && !line.compGroup && line.id !== "lucroBruto") return false;
                  if (dreBuscaTexto.trim()) {
                    const q = dreBuscaTexto.toLowerCase();
                    const matchLabel = line.label.toLowerCase().includes(q);
                    const matchConta = line.grp && (data?.despesasPorConta || []).some((c: any) => c.grpCode === line.grp && (String(c.conta || "").toLowerCase().includes(q) || String(c.classificacao || "").toLowerCase().includes(q)));
                    return matchLabel || matchConta;
                  }
                  return true;
                }).map((line) => {
                  const sum3M = periodosFechados.reduce((s, p) => s + line.get(drePorPeriodo[p.key] || {}), 0);
                  const av = fatTotal3M > 0 ? (sum3M / fatTotal3M) * 100 : 0;
                  const isL1Open = !!expandedDreL1[line.id];
                  const isResultLine = line.id === "resultadoOperacional" || line.id === "resultadoLiquido";
                  const valLastClosed = lastClosed ? line.get(drePorPeriodo[lastClosed.key] || {}) : sum3M;
                  const valPrevClosed = prevClosed ? line.get(drePorPeriodo[prevClosed.key] || {}) : null;
                  const varPctLine = valPrevClosed && Math.abs(valPrevClosed) > 0.01
                    ? ((valLastClosed - valPrevClosed) / Math.abs(valPrevClosed)) * 100
                    : null;

                  const rowClass =
                    line.type === "total"
                      ? (isDark ? "bg-indigo-500/15 font-bold border-t border-indigo-500/30" : "bg-indigo-50 font-bold border-t border-indigo-200")
                      : line.type === "highlight_green"
                      ? (isDark ? "bg-emerald-500/10 font-bold text-emerald-300" : "bg-emerald-50 font-bold text-emerald-800")
                      : line.type === "highlight_amber"
                      ? (isDark ? "bg-amber-500/10 font-bold text-amber-300" : "bg-amber-50 font-bold text-amber-800")
                      : line.type === "highlight_blue"
                      ? (isDark ? "bg-cyan-500/10 font-bold text-cyan-300" : "bg-cyan-50 font-bold text-cyan-800")
                      : line.type === "subtotal"
                      ? (isDark ? "bg-white/5 font-semibold" : "bg-slate-100 font-semibold")
                      : "hover:bg-white/5";

                  const lojasL2 = (data?.comparativoLojas || []).filter((l: any) => !l.isTotal);
                  const contasL2 = line.grp
                    ? (data?.despesasPorConta || [])
                        .filter((c: any) => c.grpCode === line.grp && (incluirTransitorias || !c.isTransitoria))
                        .sort((a: any, b: any) => Math.abs(b.totalGeral || 0) - Math.abs(a.totalGeral || 0))
                    : [];

                  return (
                    <>
                      {/* NÍVEL 1: Linha principal da DRE */}
                      <tr
                        key={line.id}
                        onClick={() => toggleDreL1(line.id)}
                        className={cn("border-b border-white/5 transition-colors cursor-pointer", rowClass)}
                      >
                        <td className="py-2.5 px-4">
                          <div className="relative inline-flex items-center gap-1.5 group/line">
                            {isL1Open ? <ChevronDown className="size-3.5 text-sky-400 shrink-0" /> : <ChevronRight className="size-3.5 opacity-60 shrink-0" />}
                            <span className="border-b border-dotted border-white/25">{line.label}</span>
                            <span
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center text-slate-400 hover:text-sky-300 cursor-help shrink-0"
                            >
                              <HelpCircle className="size-3.5" />
                            </span>
                            <div className="pointer-events-none opacity-0 group-hover/line:opacity-100 transition-opacity duration-150 absolute left-5 top-full mt-1.5 z-50 w-72 sm:w-80 p-3 rounded-xl bg-slate-950 border border-sky-500/40 shadow-2xl text-left font-normal whitespace-normal">
                              <div className="text-[11px] font-bold text-sky-300 mb-1">{line.label}</div>
                              <div className="text-[11px] text-slate-100 leading-snug mb-1">{line.tip}</div>
                              <div className="text-[10px] text-slate-400 leading-snug border-t border-white/10 pt-1">{line.tipDetail}</div>
                            </div>
                          </div>
                        </td>
                        {periodos.map(p => {
                          const v = line.get(drePorPeriodo[p.key] || {});
                          const valColor = isResultLine
                            ? (v >= 0 ? "text-emerald-400 font-bold" : "text-rose-400 font-bold")
                            : (v < 0 ? "text-slate-300" : "");
                          return (
                            <td key={p.key} className={cn("py-2.5 px-3 text-right tabular-nums whitespace-nowrap", valColor)}>
                              {fmtCurrency(v)}
                            </td>
                          );
                        })}
                        <td className={cn("py-2.5 px-3 text-right tabular-nums font-semibold whitespace-nowrap", isResultLine ? (sum3M >= 0 ? "text-emerald-400" : "text-rose-400") : (sum3M < 0 ? "text-slate-300" : ""))}>
                          {fmtCurrency(sum3M)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                          {fmtPct(av)}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {isResultLine ? (
                            <span className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-extrabold border",
                              valLastClosed >= 0
                                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                                : "bg-rose-500/20 border-rose-500/40 text-rose-300"
                            )}>
                              {valLastClosed >= 0 ? "POSITIVO" : "NEGATIVO"}
                            </span>
                          ) : varPctLine !== null ? (
                            <span className={cn("text-[11px] font-semibold font-mono", varPctLine >= 0 ? "text-emerald-400" : "text-rose-400")}>
                              {varPctLine >= 0 ? "+" : ""}{varPctLine.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>

                      {/* NÍVEL 2: Contas Contábeis (para despesas) */}
                      {isL1Open && line.grp && contasL2.map((c: any) => {
                        const l2Key = `${line.id}_cta_${c.classificacao}`;
                        const isL2Open = !!expandedDreL2[l2Key];
                        const sumCta = periodosFechados.reduce((s, p) => s - (c.meses?.[p.key] || 0), 0);
                        const avCta = fatTotal3M > 0 ? (sumCta / fatTotal3M) * 100 : 0;
                        const lancs = dreLancMap[l2Key] || [];
                        const isLoadingL3 = loadingDreLancKey === l2Key;

                        return (
                          <>
                            <tr
                              key={l2Key}
                              onClick={() => toggleDreL2(l2Key, { kind: "lancamentos", classificacao: c.classificacao })}
                              className={cn("border-b border-white/5 cursor-pointer text-[11px]", isDark ? "bg-slate-950/40 hover:bg-slate-900/70" : "bg-slate-50/80 hover:bg-slate-100")}
                            >
                              <td className="py-2 pl-9 pr-4 flex items-center gap-1.5">
                                {isL2Open ? <ChevronDown className="size-3 text-amber-400 shrink-0" /> : <ChevronRight className="size-3 opacity-50 shrink-0" />}
                                <span className="font-mono text-[10px] text-amber-400">{c.classificacao}</span>
                                <span className="truncate max-w-[230px]" title={c.conta}>{c.conta}</span>
                              </td>
                              {periodos.map(p => {
                                const v = -(c.meses?.[p.key] || 0);
                                return (
                                  <td key={p.key} className={cn("py-2 px-3 text-right tabular-nums whitespace-nowrap", v < 0 && "text-rose-300")}>
                                    {fmtCurrency(v)}
                                  </td>
                                );
                              })}
                              <td className={cn("py-2 px-3 text-right tabular-nums font-semibold whitespace-nowrap", sumCta < 0 && "text-rose-300")}>
                                {fmtCurrency(sumCta)}
                              </td>
                              <td className="py-2 px-3 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                                {fmtPct(avCta)}
                              </td>
                              <td className="py-2 px-3 text-center text-[10px] text-muted-foreground">—</td>
                            </tr>

                            {/* NÍVEL 3: Lançamentos individuais da conta */}
                            {isL2Open && (
                              <tr key={`${l2Key}_l3`} className={cn("border-b border-white/10", isDark ? "bg-black/30" : "bg-slate-100/60")}>
                                <td colSpan={periodos.length + 4} className="py-2 pl-14 pr-4">
                                  {isLoadingL3 ? (
                                    <div className="text-[11px] text-muted-foreground py-1">Carregando lançamentos do DB2...</div>
                                  ) : lancs.length === 0 ? (
                                    <div className="text-[11px] text-muted-foreground py-1">Nenhum lançamento encontrado no período.</div>
                                  ) : (
                                    <div className="max-h-56 overflow-y-auto rounded-lg border border-white/10">
                                      <table className="w-full text-[11px]">
                                        <thead>
                                          <tr className="border-b border-white/10 text-muted-foreground bg-white/5">
                                            <th className="py-1.5 px-2 text-left">Data</th>
                                            <th className="py-1.5 px-2 text-left">Loja</th>
                                            <th className="py-1.5 px-2 text-left">Histórico / Documento</th>
                                            <th className="py-1.5 px-2 text-center">D/C</th>
                                            <th className="py-1.5 px-2 text-right">Valor</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {lancs.slice(0, 40).map((l: any, li: number) => (
                                            <tr
                                              key={li}
                                              onClick={() => openRaioX(l)}
                                              className="border-b border-white/5 hover:bg-white/5 cursor-pointer"
                                            >
                                              <td className="py-1 px-2 whitespace-nowrap font-mono">{l.dtMovimento}</td>
                                              <td className="py-1 px-2 whitespace-nowrap">{l.loja}</td>
                                              <td className="py-1 px-2 truncate max-w-[360px]" title={l.historico}>{l.historico || l.origem}</td>
                                              <td className="py-1 px-2 text-center">{l.nat}</td>
                                              <td className="py-1 px-2 text-right font-mono text-rose-300">{fmtCurrency(-(l.valorLiquido || 0))}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}

                      {/* NÍVEL 2: Lojas (para Faturamento, Descontos, CMV, Lucro, Impostos e Resultados) */}
                      {isL1Open && !line.grp && lojasL2.map((loja: any) => {
                        const l2Key = `${line.id}_emp_${loja.idEmpresa}`;
                        const isL2Open = !!expandedDreL2[l2Key];
                        const sumLoja = periodosFechados.reduce((s, p) => s + line.get(loja.meses?.[p.key] || {}), 0);
                        const avLoja = fatTotal3M > 0 ? (sumLoja / fatTotal3M) * 100 : 0;

                        const secoesLoja = line.secaoKey && dreSecoesData
                          ? dreSecoesData
                              .filter((sc: any) => Number(sc.idEmpresa) === Number(loja.idEmpresa))
                              .map((sc: any) => {
                                const sign = line.sign || 1;
                                const totalSec = periodosFechados.reduce((s, p) => s + sign * (sc.meses?.[p.key]?.[line.secaoKey!] || 0), 0);
                                return { ...sc, totalSec };
                              })
                              .filter((sc: any) => Math.abs(sc.totalSec) > 0.01)
                              .sort((a: any, b: any) => Math.abs(b.totalSec) - Math.abs(a.totalSec))
                          : [];

                        const compItems = line.compGroup
                          ? (line.compGroup === "despOperacionais"
                              ? [
                                  { nome: "Despesas com Pessoal (42103)", get: (b: any) => -(b.PESSOAL || 0) },
                                  { nome: "Despesas Administrativas (42102)", get: (b: any) => -(b.ADMINISTRATIVAS || 0) },
                                  { nome: "Despesas Comerciais/Mkt (42101)", get: (b: any) => -(b.COMERCIAIS_MKT || 0) },
                                  { nome: "Impostos e Taxas Operac. (42104)", get: (b: any) => -(b.TAXAS_IMPOSTOS || 0) },
                                  { nome: "Perdas e Quebras (422)", get: (b: any) => -(b.PERDAS_QUEBRAS || 0) },
                                ]
                              : [
                                  { nome: "Faturamento Líquido", get: (b: any) => b.fatLiquido || 0 },
                                  { nome: "(-) CMV", get: (b: any) => -(b.cmv || 0) },
                                  { nome: "(=) Lucro Bruto", get: (b: any) => b.lucroBruto || 0 },
                                  ...(mostrarAposImpostos ? [{ nome: "(-) Impostos s/ Venda", get: (b: any) => -(b.impostosVenda || 0) }] : []),
                                  { nome: "(-) Desp. Operacionais", get: (b: any) => -(b.despOperacionais || 0) },
                                  ...(line.compGroup === "resultadoLiquido" ? [{ nome: "(-) Desp. Financeiras", get: (b: any) => -(b.FINANCEIRAS || 0) }] : []),
                                ])
                          : [];

                        return (
                          <>
                            <tr
                              key={l2Key}
                              onClick={() => toggleDreL2(l2Key, { kind: line.secaoKey ? "secoes" : "composicao" })}
                              className={cn("border-b border-white/5 cursor-pointer text-[11px]", isDark ? "bg-slate-950/40 hover:bg-slate-900/70" : "bg-slate-50/80 hover:bg-slate-100")}
                            >
                              <td className="py-2 pl-9 pr-4 flex items-center gap-1.5 font-medium">
                                {isL2Open ? <ChevronDown className="size-3 text-sky-400 shrink-0" /> : <ChevronRight className="size-3 opacity-50 shrink-0" />}
                                <Building2 className="size-3 text-sky-400 shrink-0" />
                                <span>{loja.nome}</span>
                              </td>
                              {periodos.map(p => {
                                const v = line.get(loja.meses?.[p.key] || {});
                                return (
                                  <td key={p.key} className={cn("py-2 px-3 text-right tabular-nums whitespace-nowrap", v < 0 && "text-rose-300")}>
                                    {fmtCurrency(v)}
                                  </td>
                                );
                              })}
                              <td className={cn("py-2 px-3 text-right tabular-nums font-semibold whitespace-nowrap", sumLoja < 0 ? "text-rose-300" : isResultLine && "text-emerald-300")}>
                                {fmtCurrency(sumLoja)}
                              </td>
                              <td className="py-2 px-3 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                                {fmtPct(avLoja)}
                              </td>
                              <td className="py-2 px-3 text-center whitespace-nowrap">
                                {isResultLine ? (
                                  <span className={cn(
                                    "px-1.5 py-0.5 rounded text-[9px] font-bold border",
                                    (lastClosed ? line.get(loja.meses?.[lastClosed.key] || {}) : sumLoja) >= 0
                                      ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-300"
                                      : "bg-rose-500/20 border-rose-500/30 text-rose-300"
                                  )}>
                                    {(lastClosed ? line.get(loja.meses?.[lastClosed.key] || {}) : sumLoja) >= 0 ? "POSITIVO" : "NEGATIVO"}
                                  </span>
                                ) : <span className="text-[10px] text-muted-foreground">—</span>}
                              </td>
                            </tr>

                            {/* NÍVEL 3 (Seções da Loja para Faturamento/CMV/Lucro/Impostos) */}
                            {isL2Open && line.secaoKey && (
                              loadingDreSecoes && !dreSecoesData ? (
                                <tr key={`${l2Key}_loading`} className="bg-black/25 border-b border-white/5">
                                  <td colSpan={periodos.length + 4} className="py-2 pl-14 text-[11px] text-muted-foreground">
                                    Carregando seções / departamentos de {loja.nome}...
                                  </td>
                                </tr>
                              ) : secoesLoja.map((sc: any) => {
                                const sign = line.sign || 1;
                                const avSec = Math.abs(sumLoja) > 0 ? (sc.totalSec / sumLoja) * 100 : 0;
                                return (
                                  <tr
                                    key={`${l2Key}_sec_${sc.idSecao}`}
                                    className={cn("border-b border-white/5 text-[11px]", isDark ? "bg-black/30 hover:bg-white/[0.03]" : "bg-slate-100/70")}
                                  >
                                    <td className="py-1.5 pl-14 pr-4 text-slate-300 flex items-center gap-1.5">
                                      <span className="size-1.5 rounded-full bg-emerald-400 shrink-0" />
                                      <span>{sc.secao}</span>
                                    </td>
                                    {periodos.map(p => {
                                      const v = sign * (sc.meses?.[p.key]?.[line.secaoKey!] || 0);
                                      return (
                                        <td key={p.key} className={cn("py-1.5 px-3 text-right tabular-nums whitespace-nowrap", v < 0 ? "text-rose-300/90" : "text-slate-300")}>
                                          {fmtCurrency(v)}
                                        </td>
                                      );
                                    })}
                                    <td className={cn("py-1.5 px-3 text-right tabular-nums font-medium whitespace-nowrap", sc.totalSec < 0 ? "text-rose-300" : "text-emerald-300")}>
                                      {fmtCurrency(sc.totalSec)}
                                    </td>
                                    <td className="py-1.5 px-3 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                                      {fmtPct(avSec)}
                                    </td>
                                    <td />
                                  </tr>
                                );
                              })
                            )}

                            {/* NÍVEL 3 (Composição da Loja para Resultados / Total Despesas Operacionais) */}
                            {isL2Open && line.compGroup && compItems.map((ci, cIdx) => {
                              const sumCi = periodosFechados.reduce((s, p) => s + ci.get(loja.meses?.[p.key] || {}), 0);
                              const avCi = fatTotal3M > 0 ? (sumCi / fatTotal3M) * 100 : 0;
                              return (
                                <tr
                                  key={`${l2Key}_cmp_${cIdx}`}
                                  className={cn("border-b border-white/5 text-[11px]", isDark ? "bg-black/30" : "bg-slate-100/70")}
                                >
                                  <td className="py-1.5 pl-14 pr-4 text-slate-300 flex items-center gap-1.5">
                                    <span className="size-1.5 rounded-full bg-sky-400 shrink-0" />
                                    <span>{ci.nome}</span>
                                  </td>
                                  {periodos.map(p => {
                                    const v = ci.get(loja.meses?.[p.key] || {});
                                    return (
                                      <td key={p.key} className={cn("py-1.5 px-3 text-right tabular-nums whitespace-nowrap", v < 0 ? "text-rose-300/90" : "text-slate-300")}>
                                        {fmtCurrency(v)}
                                      </td>
                                    );
                                  })}
                                  <td className={cn("py-1.5 px-3 text-right tabular-nums font-medium whitespace-nowrap", sumCi < 0 ? "text-rose-300" : "text-sky-300")}>
                                    {fmtCurrency(sumCi)}
                                  </td>
                                  <td className="py-1.5 px-3 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                                    {fmtPct(avCi)}
                                  </td>
                                  <td />
                                </tr>
                              );
                            })}
                          </>
                        );
                      })}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* ABA 2: COMPARATIVO 3 MESES POR LOJA */}
      {subTab === "comparativo" && (
        <div className="space-y-6">
          <div className={cn("rounded-2xl border p-5", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
            <h3 className="font-bold text-sm mb-4">Evolução Mensal: Faturamento x Lucro Bruto x Despesas Operacionais</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#334155" : "#e2e8f0"} />
                  <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: any) => fmtCurrency(Number(val))} />
                  <Legend />
                  <Bar dataKey="Faturamento" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Lucro Bruto" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Desp. Operacionais" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Desp. Financeiras" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={cn("rounded-2xl border overflow-visible", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
            <div className="p-4 border-b border-white/10">
              <h3 className="font-bold text-sm">Comparativo Detalhado por Loja (Últimos 3 Meses + Mês Atual)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className={cn("border-b text-left", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}>
                    <th className="py-3 px-4 font-semibold">Unidade / Loja</th>
                    <th className="py-3 px-3 font-semibold">Mês</th>
                    <th className="py-3 px-3 text-right font-semibold">Faturamento</th>
                    <th className="py-3 px-3 text-right font-semibold">CMV</th>
                    <th className="py-3 px-3 text-right font-semibold">Lucro Bruto</th>
                    <th className="py-3 px-3 text-right font-semibold">Margem Bruta</th>
                    <th className="py-3 px-3 text-right font-semibold">Desp. Operac.</th>
                    <th className="py-3 px-3 text-right font-semibold">Res. Operac.</th>
                    <th className="py-3 px-3 text-right font-semibold">Desp. Financ.</th>
                    <th className="py-3 px-3 text-right font-semibold">Res. Gerencial</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.comparativoLojas || []).map((loja: any) =>
                    periodos.map((p, pIdx) => {
                      const b = loja.meses?.[p.key] || {};
                      return (
                        <tr
                          key={`${loja.idEmpresa}_${p.key}`}
                          className={cn(
                            "border-b border-white/5",
                            loja.isTotal ? (isDark ? "bg-indigo-500/10 font-bold" : "bg-indigo-50 font-bold") : "hover:bg-white/5",
                            pIdx === periodos.length - 1 && "border-b-2 border-white/15"
                          )}
                        >
                          <td className="py-2 px-4 whitespace-nowrap">{pIdx === 0 ? loja.nome : ""}</td>
                          <td className="py-2 px-3 whitespace-nowrap text-muted-foreground">{p.label}</td>
                          <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">{fmtCurrency(b.fatLiquido)}</td>
                          <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">{fmtCurrency(b.cmv)}</td>
                          <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap text-emerald-400">{fmtCurrency(b.lucroBruto)}</td>
                          <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">{fmtPct(b.margemBrutaPct)}</td>
                          <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap text-amber-400">{fmtCurrency(b.despOperacionais)}</td>
                          <td className={cn("py-2 px-3 text-right tabular-nums whitespace-nowrap font-semibold", (b.resultadoOperacional || 0) >= 0 ? "text-cyan-400" : "text-rose-400")}>
                            {fmtCurrency(b.resultadoOperacional)}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap text-rose-400">{fmtCurrency(b.FINANCEIRAS)}</td>
                          <td className={cn("py-2 px-3 text-right tabular-nums whitespace-nowrap font-semibold", (b.resultadoLiquido || 0) >= 0 ? "text-emerald-400" : "text-rose-400")}>
                            {fmtCurrency(b.resultadoLiquido)}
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

      {/* ABA 2.5: RELATÓRIO MULTINÍVEL (MÊS -> GRUPO -> CONTA -> LANÇAMENTOS) */}
      {subTab === "multinivel" && (
        <div className={cn("rounded-2xl border overflow-visible", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
          <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm">Relatório Multinível de Despesas (Mês → Grupo → Conta → Lançamentos)</h3>
              <p className="text-xs text-muted-foreground">Selecione o mês e clique nos grupos e contas para abrir os lançamentos individuais que estão dentro</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {periodos.map(p => (
                <button
                  key={p.anoMes}
                  onClick={() => { setMesMultinivel(p.anoMes); setExpandedAccounts({}); }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                    mesMultinivel === p.anoMes
                      ? "bg-primary text-primary-foreground border-primary"
                      : isDark ? "bg-slate-800/70 border-white/10 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-700"
                  )}
                >
                  {p.label}
                </button>
              ))}
              <button
                onClick={() => { setMesMultinivel("todos"); setExpandedAccounts({}); }}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all",
                  mesMultinivel === "todos"
                    ? "bg-primary text-primary-foreground border-primary"
                    : isDark ? "bg-slate-800/70 border-white/10 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-700"
                )}
              >
                Todos os Meses
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/10">
            {multinivelGrupos.map(g => {
              const isGrpOpen = expandedGroups[g.grpCode] !== false;
              return (
                <div key={g.grpCode}>
                  <button
                    onClick={() => toggleGroup(g.grpCode)}
                    className={cn(
                      "w-full px-4 py-3 flex items-center justify-between text-left transition-colors",
                      isDark ? "bg-slate-950/60 hover:bg-slate-900" : "bg-slate-100 hover:bg-slate-200/70"
                    )}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs">
                      <ChevronRight className={cn("size-4 transition-transform", isGrpOpen && "rotate-90")} />
                      <span>{g.grupo}</span>
                      <span className="text-[11px] font-normal text-muted-foreground">({g.contas.length} contas)</span>
                    </div>
                    <span className="font-bold text-sm text-rose-400 tabular-nums">{fmtCurrency(g.total)}</span>
                  </button>

                  {isGrpOpen && (
                    <div className="divide-y divide-white/5">
                      {g.contas.map((c: any) => {
                        const accKey = `${mesMultinivel}_${c.classificacao}`;
                        const lancs = expandedAccounts[accKey];
                        const isAccOpen = !!lancs;
                        const isLoadingAcc = loadingAccountKey === accKey;

                        return (
                          <div key={c.classificacao}>
                            <button
                              onClick={() => toggleAccountDrill(c.classificacao)}
                              className="w-full pl-9 pr-4 py-2.5 flex items-center justify-between text-left hover:bg-white/5 transition-colors text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <ChevronRight className={cn("size-3.5 text-cyan-400 transition-transform", isAccOpen && "rotate-90")} />
                                <span className="font-mono text-muted-foreground">{c.classificacao}</span>
                                <span className="font-semibold text-cyan-400">{c.conta}</span>
                                {isLoadingAcc && <RefreshCw className="size-3 animate-spin text-muted-foreground" />}
                              </div>
                              <span className="font-semibold tabular-nums">{fmtCurrency(c.valorMes)}</span>
                            </button>

                            {isAccOpen && (
                              <div className={cn("pl-14 pr-4 pb-3 pt-1 overflow-x-auto", isDark ? "bg-black/25" : "bg-slate-50")}>
                                {lancs.length === 0 ? (
                                  <div className="text-xs text-muted-foreground py-2">Nenhum lançamento individual encontrado neste filtro.</div>
                                ) : (
                                  <table className="w-full text-[11px]">
                                    <thead>
                                      <tr className="border-b border-white/10 text-muted-foreground text-left">
                                        <th className="py-1.5 pr-3">Data</th>
                                        <th className="py-1.5 pr-3">Loja</th>
                                        <th className="py-1.5 pr-3">D/C</th>
                                        <th className="py-1.5 pr-3 text-right">Valor</th>
                                        <th className="py-1.5 pr-3">Usuário</th>
                                        <th className="py-1.5">Histórico / Complemento</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {lancs.map((l: any, i: number) => (
                                        <tr
                                          key={i}
                                          onClick={() => openRaioX(l)}
                                          className="border-b border-white/5 hover:bg-cyan-500/10 cursor-pointer transition-colors"
                                          title="Clique para ver partidas D/C, nota fiscal, título e baixas"
                                        >
                                          <td className="py-1.5 pr-3 whitespace-nowrap tabular-nums">{l.dtMovimento}</td>
                                          <td className="py-1.5 pr-3 whitespace-nowrap">{l.loja}</td>
                                          <td className="py-1.5 pr-3 font-mono">{l.nat}</td>
                                          <td className="py-1.5 pr-3 text-right tabular-nums font-semibold text-rose-400 whitespace-nowrap">
                                            {fmtCurrency(l.valorLiquido)}
                                          </td>
                                          <td className="py-1.5 pr-3 whitespace-nowrap">{l.usuario}</td>
                                          <td className="py-1.5 text-muted-foreground whitespace-normal break-words">
                                            <span>{l.historico || "-"}</span>
                                            {l.idPlanilha && (
                                              <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] text-cyan-400 font-semibold">
                                                <Eye className="size-3" /> Raio-X
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 3: DESPESAS DETALHADAS POR CONTA E LOJA */}
      {subTab === "despesas" && (
        <div className={cn("rounded-2xl border overflow-visible", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
          <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={buscaConta}
                  onChange={e => setBuscaConta(e.target.value)}
                  placeholder="Buscar conta ou código (ex: 42105, salario)..."
                  className={cn(
                    "pl-8 pr-3 py-1.5 rounded-lg text-xs border w-64",
                    isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200"
                  )}
                />
              </div>
              <select
                value={grupoFiltro}
                onChange={e => setGrupoFiltro(e.target.value)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs border",
                  isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200"
                )}
              >
                <option value="todos">Todos os Grupos</option>
                <option value="PESSOAL">Pessoal (42103)</option>
                <option value="ADMINISTRATIVAS">Gerais e Adm (42102)</option>
                <option value="COMERCIAIS_MKT">Comerciais / Mkt (42101)</option>
                <option value="TAXAS_IMPOSTOS">Taxas e Impostos (42104)</option>
                <option value="FINANCEIRAS">Financeiras (42105)</option>
                <option value="PERDAS_QUEBRAS">Perdas e Quebras (422)</option>
              </select>
            </div>
            <button
              onClick={() => setIncluirTransitorias(!incluirTransitorias)}
              className="px-3 py-1.5 rounded-lg text-xs border border-white/10 text-muted-foreground hover:text-foreground"
            >
              {incluirTransitorias ? "Ocultar Numerários" : "Incluir Numerários"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className={cn("border-b text-left", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}>
                  <th className="py-3 px-3 font-semibold">Código</th>
                  <th className="py-3 px-3 font-semibold">Conta Contábil</th>
                  <th className="py-3 px-3 font-semibold">Grupo</th>
                  {periodos.map(p => (
                    <th key={p.key} className="py-3 px-3 text-right font-semibold whitespace-nowrap">{p.label}</th>
                  ))}
                  {(data?.lojas || []).map((l: any) => (
                    <th key={l.idEmpresa} className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                      L{l.idEmpresa}
                    </th>
                  ))}
                  <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">Total Período</th>
                  <th className="py-3 px-3 text-center font-semibold">Lanç.</th>
                </tr>
              </thead>
              <tbody>
                {contasFiltradas.map((c: any) => (
                  <tr
                    key={c.classificacao}
                    onClick={() => openContaLancamentos(c.classificacao)}
                    className="border-b border-white/5 hover:bg-white/5 cursor-pointer"
                    title="Clique para ver os lançamentos desta conta"
                  >
                    <td className="py-2 px-3 font-mono text-muted-foreground">{c.classificacao}</td>
                    <td className="py-2 px-3 font-medium text-cyan-400 hover:underline">{c.conta}</td>
                    <td className="py-2 px-3 text-muted-foreground">{c.grupo}</td>
                    {periodos.map(p => (
                      <td key={p.key} className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        {fmtCurrency(c.meses?.[p.key] || 0)}
                      </td>
                    ))}
                    {(data?.lojas || []).map((l: any) => (
                      <td key={l.idEmpresa} className="py-2 px-3 text-right tabular-nums whitespace-nowrap text-muted-foreground">
                        {fmtCurrency(c.porLoja?.[l.idEmpresa] || 0)}
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right tabular-nums font-bold whitespace-nowrap">{fmtCurrency(c.totalGeral)}</td>
                    <td className="py-2 px-3 text-center tabular-nums">{c.qtdLanc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 4: LANÇAMENTOS INDIVIDUAIS DE DESPESAS */}
      {subTab === "lancamentos" && (
        <div className={cn("rounded-2xl border overflow-visible", isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200 shadow-sm")}>
          <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={anoMesFiltro}
                onChange={e => setAnoMesFiltro(e.target.value)}
                className={cn("px-3 py-1.5 rounded-lg text-xs border", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}
              >
                <option value="todos">Todos os Meses (Últimos 4)</option>
                {periodos.map(p => (
                  <option key={p.anoMes} value={p.anoMes}>{p.label}</option>
                ))}
              </select>

              <select
                value={grupoFiltro}
                onChange={e => setGrupoFiltro(e.target.value)}
                className={cn("px-3 py-1.5 rounded-lg text-xs border", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}
              >
                <option value="todos">Todos os Grupos</option>
                <option value="PESSOAL">Pessoal (42103)</option>
                <option value="ADMINISTRATIVAS">Gerais e Adm (42102)</option>
                <option value="COMERCIAIS_MKT">Comerciais / Mkt (42101)</option>
                <option value="TAXAS_IMPOSTOS">Taxas e Impostos (42104)</option>
                <option value="FINANCEIRAS">Financeiras (42105)</option>
                <option value="PERDAS_QUEBRAS">Perdas e Quebras (422)</option>
                <option value="TRANSITORIA_NUMERARIO">Numerários (4220115/425)</option>
              </select>

              {contaSelecionada && (
                <button
                  onClick={() => setContaSelecionada("")}
                  className="px-2.5 py-1.5 rounded-lg text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                >
                  Conta: {contaSelecionada} ×
                </button>
              )}

              <div className="relative">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={buscaLancamento}
                  onChange={e => setBuscaLancamento(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && fetchLancamentos()}
                  placeholder="Buscar histórico, usuário ou conta (Enter)..."
                  className={cn("pl-8 pr-3 py-1.5 rounded-lg text-xs border w-64", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}
                />
              </div>

              <button
                onClick={() => fetchLancamentos()}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground flex items-center gap-1"
              >
                <Filter className="size-3.5" /> Filtrar
              </button>
            </div>

            <button
              onClick={exportLancamentosCsv}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/30 bg-emerald-500/15 text-emerald-300 flex items-center gap-1.5"
            >
              <Download className="size-3.5" /> Exportar CSV ({lancamentos.length})
            </button>
          </div>

          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10">
                <tr className={cn("border-b text-left", isDark ? "bg-slate-950 border-white/10" : "bg-slate-100 border-slate-200")}>
                  <th className="py-3 px-3 font-semibold">Data Mov.</th>
                  <th className="py-3 px-3 font-semibold">Loja</th>
                  <th className="py-3 px-3 font-semibold">Conta Contábil</th>
                  <th className="py-3 px-3 font-semibold">D/C</th>
                  <th className="py-3 px-3 text-right font-semibold">Valor (R$)</th>
                  <th className="py-3 px-3 font-semibold">Usuário</th>
                  <th className="py-3 px-3 font-semibold">Histórico / Complemento</th>
                </tr>
              </thead>
              <tbody>
                {loadingLanc ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">Carregando lançamentos no DB2...</td>
                  </tr>
                ) : lancamentos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">Nenhum lançamento encontrado para os filtros selecionados.</td>
                  </tr>
                ) : (
                  lancamentos.map((l, idx) => (
                    <tr
                      key={idx}
                      onClick={() => openRaioX(l)}
                      className="border-b border-white/5 hover:bg-cyan-500/10 cursor-pointer transition-colors"
                      title="Clique para abrir o Raio-X completo (Partidas D/C, Nota, Contas a Pagar e Baixas)"
                    >
                      <td className="py-2 px-3 whitespace-nowrap tabular-nums">
                        <div>{l.dtMovimento}</div>
                        {l.dtHoraAlteracao && (
                          <div className="text-[10px] text-muted-foreground font-mono">{l.dtHoraAlteracao.slice(11, 16)}</div>
                        )}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">{l.loja}</td>
                      <td className="py-2 px-3">
                        <div className="font-medium">{l.conta}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{l.classificacao} · {l.grupo}</div>
                      </td>
                      <td className="py-2 px-3 font-mono">{l.nat}</td>
                      <td className={cn("py-2 px-3 text-right tabular-nums font-semibold whitespace-nowrap", l.valorLiquido < 0 ? "text-emerald-400" : "text-rose-400")}>
                        {fmtCurrency(l.valorLiquido)}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <div>{l.usuario}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{l.origem || "-"} {l.idPlanilha ? `· #${l.idPlanilha}` : ""}</div>
                      </td>
                      <td className="py-2 px-3 text-muted-foreground min-w-[280px] whitespace-normal break-words leading-relaxed">
                        <div className="text-foreground/90">{l.historico || "-"}</div>
                        {l.idPlanilha && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-cyan-400 font-semibold mt-0.5">
                            <Eye className="size-3" /> Ver detalhes completos (Partidas / Título / Nota)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Raio-X Profundo da Planilha / Lançamento */}
      {selectedLanc && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedLanc(null)}
        >
          <div
            className={cn(
              "w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl border shadow-2xl p-5 space-y-5",
              isDark ? "bg-slate-950 border-white/15 text-slate-100" : "bg-white border-slate-200 text-slate-900"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono">
                  <span>RAIO-X DO LANÇAMENTO</span>
                  {selectedLanc.idPlanilha && <span>· PLANILHA #{selectedLanc.idPlanilha}</span>}
                  {selectedLanc.origem && <span>· ORIGEM: {selectedLanc.origem}</span>}
                </div>
                <h3 className="text-lg font-bold mt-0.5">
                  {selectedLanc.conta} ({selectedLanc.classificacao})
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {selectedLanc.loja} · Mov: {selectedLanc.dtMovimento}
                  {selectedLanc.dtHoraAlteracao ? ` · Alt: ${selectedLanc.dtHoraAlteracao}` : ""} · Usuário: <strong>{selectedLanc.usuario}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedLanc(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className={cn("rounded-xl border p-3.5", isDark ? "bg-slate-900/70 border-white/10" : "bg-slate-50 border-slate-200")}>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                Descrição / Motivo Completo Digitado
              </div>
              <div className="text-sm font-medium whitespace-normal break-words">
                {selectedLanc.historico || "Sem descrição/complemento informado."}
              </div>
            </div>

            {loadingRaioX ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Buscando partidas contábeis, títulos, baixas e nota fiscal no DB2...
              </div>
            ) : raioX ? (
              <div className="space-y-5">
                {/* Nível 2: Partidas Contábeis D/C */}
                <div>
                  <h4 className="text-xs uppercase tracking-wider font-bold text-cyan-400 mb-2">
                    Nível 2 · Partidas Contábeis da Planilha (Débito x Crédito)
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-white/10">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className={cn("border-b text-left", isDark ? "bg-slate-900 border-white/10" : "bg-slate-100 border-slate-200")}>
                          <th className="py-2 px-3">D/C</th>
                          <th className="py-2 px-3">Conta Contábil</th>
                          <th className="py-2 px-3 text-right">Valor</th>
                          <th className="py-2 px-3">Usuário / Data Hora</th>
                          <th className="py-2 px-3">Complemento</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(raioX.partidas || []).map((p: any, i: number) => (
                          <tr key={i} className="border-b border-white/5">
                            <td className={cn("py-2 px-3 font-mono font-bold", p.nat === "D" ? "text-rose-400" : "text-emerald-400")}>
                              {p.nat === "D" ? "D (Débito)" : "C (Crédito)"}
                            </td>
                            <td className="py-2 px-3">
                              <div className="font-medium">{p.conta}</div>
                              <div className="text-[10px] text-muted-foreground font-mono">{p.classificacao}</div>
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums font-semibold">{fmtCurrency(p.valor)}</td>
                            <td className="py-2 px-3 whitespace-nowrap text-[11px]">
                              <div>{p.usuario}</div>
                              <div className="text-muted-foreground font-mono">{p.dtHoraAlteracao || p.dtMovimento}</div>
                            </td>
                            <td className="py-2 px-3 text-muted-foreground whitespace-normal break-words">{p.complemento || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Nível 3: Contas a Pagar / Títulos / Observação */}
                {(raioX.titulos?.length > 0 || raioX.notas?.length > 0) && (
                  <div className="space-y-4">
                    {raioX.titulos?.length > 0 && (
                      <div>
                        <h4 className="text-xs uppercase tracking-wider font-bold text-amber-400 mb-2">
                          Nível 3 · Título no Contas a Pagar & Observações
                        </h4>
                        <div className="space-y-2">
                          {raioX.titulos.map((t: any, i: number) => (
                            <div key={i} className={cn("rounded-xl border p-3 text-xs space-y-1.5", isDark ? "bg-slate-900/50 border-white/10" : "bg-slate-50 border-slate-200")}>
                              <div className="flex flex-wrap justify-between gap-2">
                                <span><strong>Credor / Fornecedor:</strong> {t.idClifor} - {t.credor}</span>
                                <span className={cn("px-2 py-0.5 rounded font-semibold", t.baixada ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300")}>
                                  {t.baixada ? "PAGO / BAIXADO" : "EM ABERTO"}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-4 text-muted-foreground">
                                <span>Título: <strong className="text-foreground">{t.idTitulo}{t.serie ? `/${t.serie}` : ""}</strong></span>
                                <span>Emissão: <strong className="text-foreground">{t.dtEmissao || "-"}</strong></span>
                                <span>Vencimento: <strong className="text-foreground">{t.dtVencimento || "-"}</strong></span>
                                <span>Val. Título: <strong className="text-foreground">{fmtCurrency(t.valTitulo)}</strong></span>
                                <span>Pago: <strong className="text-emerald-400">{fmtCurrency(t.valPago)}</strong></span>
                                {t.dtUltimoPagamento && <span>Dt. Pagto: <strong className="text-foreground">{t.dtUltimoPagamento}</strong></span>}
                              </div>
                              {t.obsTitulo && (
                                <div className="pt-1 border-t border-white/10">
                                  <strong>Observação digitada no Título:</strong> <span className="text-amber-300">{t.obsTitulo}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {raioX.baixas?.length > 0 && (
                      <div>
                        <h4 className="text-xs uppercase tracking-wider font-bold text-emerald-400 mb-2">
                          Nível 3 · Pagamentos / Baixas Realizadas
                        </h4>
                        <div className="overflow-x-auto rounded-xl border border-white/10">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className={cn("border-b text-left", isDark ? "bg-slate-900 border-white/10" : "bg-slate-100 border-slate-200")}>
                                <th className="py-1.5 px-3">Data Pagto</th>
                                <th className="py-1.5 px-3">Título</th>
                                <th className="py-1.5 px-3">Origem</th>
                                <th className="py-1.5 px-3 text-right">Valor Pago</th>
                                <th className="py-1.5 px-3 text-right">Juros</th>
                                <th className="py-1.5 px-3 text-right">Desconto</th>
                              </tr>
                            </thead>
                            <tbody>
                              {raioX.baixas.map((b: any, i: number) => (
                                <tr key={i} className="border-b border-white/5">
                                  <td className="py-1.5 px-3">{b.dtPagamento}</td>
                                  <td className="py-1.5 px-3 font-mono">{b.idTitulo}</td>
                                  <td className="py-1.5 px-3">{b.origem}</td>
                                  <td className="py-1.5 px-3 text-right font-semibold text-emerald-400">{fmtCurrency(b.valPago)}</td>
                                  <td className="py-1.5 px-3 text-right">{fmtCurrency(b.valJuros)}</td>
                                  <td className="py-1.5 px-3 text-right">{fmtCurrency(b.valDesc)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {raioX.notas?.length > 0 && (
                      <div>
                        <h4 className="text-xs uppercase tracking-wider font-bold text-indigo-400 mb-2">
                          Nível 3 · Nota Fiscal Vinculada
                        </h4>
                        <div className="space-y-1.5">
                          {raioX.notas.map((n: any, i: number) => (
                            <div key={i} className={cn("rounded-xl border p-3 text-xs flex flex-wrap gap-4", isDark ? "bg-slate-900/50 border-white/10" : "bg-slate-50 border-slate-200")}>
                              <span>Nota: <strong>{n.numNota}{n.serie ? `/${n.serie}` : ""}</strong></span>
                              <span>Tipo: <strong>{n.tipo}</strong></span>
                              <span>Fornecedor/Cliente: <strong>{n.fornecedor || "-"}</strong></span>
                              <span>Movimento: <strong>{n.dtMovimento}</strong></span>
                              <span>Usuário Nota: <strong>{n.usuario}</strong></span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
