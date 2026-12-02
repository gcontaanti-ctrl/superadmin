import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, TrendingUp, TrendingDown, CalendarRange, Trophy, ArrowDownCircle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { toast } from "sonner";

interface CelulaDia {
  valor: number;
  notas: number;
  semana: string;
}

interface DiaLinha {
  dia: number;
  celulas: Record<string, CelulaDia | null>;
  media: number;
  maior: string | null;
  menor: string | null;
}

interface MesResumo {
  key: string;
  label: string;
  ano: number;
  mes: number;
  diasNoMes: number;
  parcial: boolean;
  total: number;
  totalAteCorte: number;
  diasComVenda: number;
  mediaDiaria: number;
  notas: number;
  ticketMedio: number;
  melhorDia: { dia: number; valor: number; semana: string } | null;
  piorDia: { dia: number; valor: number; semana: string } | null;
}

interface ApiResponse {
  periodo: { startDate: string; endDate: string };
  idEmpresa: string;
  diaCorte: number;
  mesAtualParcial: boolean;
  meses: MesResumo[];
  dias: DiaLinha[];
}

interface Props {
  selectedStore?: string;
}

const CORES_MESES = ["#64748b", "#38bdf8", "#34d399", "#f59e0b", "#a78bfa", "#f472b6"];

const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v || 0);

const brlCompacto = (v: number) => {
  if (Math.abs(v) >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(2).replace(".", ",")} mi`;
  if (Math.abs(v) >= 1_000) return `R$ ${(v / 1_000).toFixed(1).replace(".", ",")} mil`;
  return brl(v);
};

const pctFmt = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(1).replace(".", ",")}%`;

export function ComparativoDiarioModule({ selectedStore = "todas" }: Props) {
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [qtdMeses, setQtdMeses] = useState<3 | 4 | 6>(3);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append("meses", String(qtdMeses));
      if (selectedStore && selectedStore !== "all" && selectedStore !== "todas") {
        params.append("idEmpresa", selectedStore);
      }
      const res = await fetch(`/api/vendas/comparativo-diario?${params.toString()}`);
      if (!res.ok) throw new Error("Falha ao buscar comparativo diário de vendas");
      setData(await res.json());
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Erro ao consultar comparativo diário");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStore, qtdMeses]);

  const meses = data?.meses ?? [];
  const ultimoKey = meses.length ? meses[meses.length - 1].key : "";

  const chartData = useMemo(() => {
    if (!data) return [];
    return data.dias.map((d) => {
      const row: Record<string, number | string> = { dia: String(d.dia).padStart(2, "0") };
      data.meses.forEach((m) => {
        const c = d.celulas[m.key];
        row[m.label] = c && c.valor > 0 ? Number(c.valor.toFixed(2)) : 0;
      });
      return row;
    });
  }, [data]);

  const variacao = (idx: number) => {
    if (idx === 0) return null;
    const atual = meses[idx].totalAteCorte;
    const anterior = meses[idx - 1].totalAteCorte;
    if (!anterior) return null;
    return ((atual - anterior) / anterior) * 100;
  };

  const emAndamento = (m: MesResumo, dia: number) => !!data && m.parcial && dia > data.diaCorte;

  return (
    <div className="flex flex-col gap-4">
      {/* Cabeçalho */}
      <div className="glass-strong rounded-2xl border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CalendarRange className="size-4 text-sky-400" />
            Comparativo Diário de Vendas
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Mesmo dia do mês lado a lado nos últimos {qtdMeses} meses (venda líquida). O dia em andamento fica fora de maior/menor e das médias.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {[3, 4, 6].map((n) => (
            <button
              key={n}
              onClick={() => setQtdMeses(n as 3 | 4 | 6)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                qtdMeses === n
                  ? "bg-sky-600 text-white shadow-lg shadow-sky-600/30"
                  : "text-slate-400 hover:text-white hover:bg-white/5 border border-white/10"
              }`}
            >
              {n} meses
            </button>
          ))}
          <button
            onClick={fetchData}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white border border-white/10 hover:bg-white/5 flex items-center gap-1.5"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Atualizar
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 glass-strong rounded-2xl border border-white/10 gap-3">
          <Loader2 className="size-8 text-sky-400 animate-spin" />
          <p className="text-sm text-slate-300">Consultando vendas diárias no DB2...</p>
        </div>
      ) : !data || meses.length === 0 ? (
        <div className="p-10 glass-strong rounded-2xl border border-white/10 text-center text-sm text-slate-400">
          Não foi possível carregar as vendas do período.
        </div>
      ) : (
        <>
          {/* Cartões por mês */}
          <div className={`grid gap-3 grid-cols-1 sm:grid-cols-2 ${meses.length >= 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>
            {meses.map((m, idx) => {
              const v = variacao(idx);
              return (
                <div key={m.key} className="glass-strong rounded-2xl border border-white/10 p-4 flex flex-col gap-2" style={{ borderTopColor: CORES_MESES[idx], borderTopWidth: 3 }}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{m.label}</span>
                    {m.parcial && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300">
                        parcial · até dia {data.diaCorte}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-bold text-white font-mono">{brl(m.total)}</div>
                  {v !== null && (
                    <div className={`text-xs font-semibold flex items-center gap-1 ${v >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {v >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
                      {pctFmt(v)} vs {meses[idx - 1].label} (mesmo período, até dia {data.diaCorte})
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 mt-1">
                    <div>
                      Média diária
                      <div className="text-sm text-slate-200 font-mono">{brl(m.mediaDiaria)}</div>
                    </div>
                    <div>
                      Cupons
                      <div className="text-sm text-slate-200 font-mono">{m.notas.toLocaleString("pt-BR")}</div>
                    </div>
                    <div className="flex items-start gap-1">
                      <Trophy className="size-3 text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        Melhor dia
                        <div className="text-slate-200 font-mono">
                          {m.melhorDia ? `${String(m.melhorDia.dia).padStart(2, "0")} (${m.melhorDia.semana}) ${brlCompacto(m.melhorDia.valor)}` : "—"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-1">
                      <ArrowDownCircle className="size-3 text-rose-400 mt-0.5 shrink-0" />
                      <div>
                        Pior dia
                        <div className="text-slate-200 font-mono">
                          {m.piorDia ? `${String(m.piorDia.dia).padStart(2, "0")} (${m.piorDia.semana}) ${brlCompacto(m.piorDia.valor)}` : "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Gráfico */}
          <div className="glass-strong rounded-2xl border border-white/10 p-4">
            <h3 className="text-sm font-bold text-white mb-3">Vendas por dia do mês</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="dia" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} width={42} />
                  <Tooltip
                    contentStyle={{ background: "#0f172a", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, fontSize: 12 }}
                    formatter={(value: number) => brl(value)}
                    labelFormatter={(l) => `Dia ${l}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {meses.map((m, idx) => (
                    <Bar key={m.key} dataKey={m.label} fill={CORES_MESES[idx]} radius={[3, 3, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tabela dia x mês */}
          <div className="glass-strong rounded-2xl border border-white/10 overflow-hidden">
            <div className="p-4 border-b border-white/10">
              <h3 className="text-sm font-bold text-white">Tabela dia a dia</h3>
              <p className="text-xs text-slate-400">
                <span className="text-emerald-400 font-semibold">Verde</span> = melhor venda daquele dia do mês ·{" "}
                <span className="text-rose-400 font-semibold">Vermelho</span> = menor · entre parênteses, o dia da semana.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-white/5 text-slate-300 border-b border-white/10">
                    <th className="py-2.5 px-3 text-left font-bold">Dia</th>
                    {meses.map((m, idx) => (
                      <th key={m.key} className="py-2.5 px-3 text-right font-bold" style={{ color: CORES_MESES[idx] }}>
                        {m.label}
                      </th>
                    ))}
                    <th className="py-2.5 px-3 text-right font-bold text-slate-300">Média</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {data.dias.map((d) => (
                    <tr key={d.dia} className="hover:bg-white/[0.04]">
                      <td className="py-2 px-3 text-slate-300 font-sans font-semibold">{String(d.dia).padStart(2, "0")}</td>
                      {meses.map((m) => {
                        const c = d.celulas[m.key];
                        if (c === null) {
                          return <td key={m.key} className="py-2 px-3 text-right text-slate-700">—</td>;
                        }
                        const andamento = emAndamento(m, d.dia);
                        const semVenda = c.valor <= 0;
                        const cor = semVenda
                          ? "text-slate-600"
                          : andamento
                          ? "text-amber-300"
                          : d.maior === m.key
                          ? "text-emerald-400 font-bold"
                          : d.menor === m.key
                          ? "text-rose-400"
                          : "text-slate-200";
                        return (
                          <td key={m.key} className={`py-2 px-3 text-right ${cor}`}>
                            {semVenda ? "—" : brl(c.valor)}{" "}
                            <span className="text-[10px] text-slate-500 font-sans">({c.semana}){andamento && !semVenda ? "*" : ""}</span>
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-right text-slate-400">{d.media > 0 ? brl(d.media) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="font-mono">
                  <tr className="border-t-2 border-sky-500/40 bg-sky-500/10 font-bold text-white">
                    <td className="py-2.5 px-3 font-sans uppercase text-sky-200">Total mês</td>
                    {meses.map((m) => (
                      <td key={m.key} className="py-2.5 px-3 text-right">{brl(m.total)}</td>
                    ))}
                    <td className="py-2.5 px-3" />
                  </tr>
                  {data.mesAtualParcial && (
                    <tr className="border-t border-white/10 bg-sky-500/5 font-semibold text-sky-200">
                      <td className="py-2 px-3 font-sans uppercase">Até dia {data.diaCorte}</td>
                      {meses.map((m) => (
                        <td key={m.key} className="py-2 px-3 text-right">{brl(m.totalAteCorte)}</td>
                      ))}
                      <td className="py-2 px-3" />
                    </tr>
                  )}
                </tfoot>
              </table>
            </div>
            {data.mesAtualParcial && (
              <p className="px-4 py-2 text-[11px] text-amber-300/80 border-t border-white/10">
                * Dia em andamento em {meses.find((m) => m.key === ultimoKey)?.label}: ainda não fechou, por isso não entra em maior/menor, média diária nem na comparação do mesmo período.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
