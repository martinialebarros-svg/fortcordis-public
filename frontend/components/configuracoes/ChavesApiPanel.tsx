"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import api from "@/lib/axios";
import { extractApiErrorMessageSync } from "@/lib/api-error";

type Escopo = "leitura" | "escrita";

export type ChaveApiItem = {
  id: number;
  nome: string;
  escopo: Escopo;
  prefixo: string;
  usuario_nome?: string | null;
  criada_em?: string | null;
  expira_em?: string | null;
  revogada_em?: string | null;
  ultimo_uso_em?: string | null;
  situacao: "ativa" | "revogada" | "expirada";
};

type Opcoes = {
  escrita_permitida: boolean;
  validade_padrao_dias: Record<Escopo, number>;
  validade_maxima_dias: Record<Escopo, number>;
};

const inputClass = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900";
const ESCOPO_ROTULO: Record<Escopo, string> = { leitura: "Só leitura", escrita: "Leitura e escrita" };
const SITUACAO_ROTULO = { ativa: "Ativa", revogada: "Revogada", expirada: "Expirada" } as const;

const dataLabel = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("pt-BR", { timeZone: "America/Fortaleza" });
};

export default function ChavesApiPanel() {
  const [chaves, setChaves] = useState<ChaveApiItem[]>([]);
  const [opcoes, setOpcoes] = useState<Opcoes | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [nome, setNome] = useState("");
  const [escopo, setEscopo] = useState<Escopo>("leitura");
  const [validade, setValidade] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [segredoNovo, setSegredoNovo] = useState<{ nome: string; chave: string } | null>(null);
  const [copiado, setCopiado] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      const [lista, op] = await Promise.all([
        api.get<ChaveApiItem[]>("/admin/chaves-api"),
        api.get<Opcoes>("/admin/chaves-api/opcoes"),
      ]);
      setChaves(lista.data);
      setOpcoes(op.data);
    } catch (error) {
      setErro(extractApiErrorMessageSync(error, "Não foi possível carregar as chaves de API."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const escritaPermitida = Boolean(opcoes?.escrita_permitida);
  const validadePadrao = opcoes?.validade_padrao_dias?.[escopo] ?? 90;
  const validadeMaxima = opcoes?.validade_maxima_dias?.[escopo] ?? 365;

  const criar = async (event: FormEvent) => {
    event.preventDefault();
    if (!nome.trim()) {
      setErro("Informe um nome para a chave.");
      return;
    }
    const dias = validade.trim() ? Number(validade) : validadePadrao;
    if (!Number.isInteger(dias) || dias < 1 || dias > validadeMaxima) {
      setErro(`A validade precisa ficar entre 1 e ${validadeMaxima} dias.`);
      return;
    }
    setSalvando(true);
    setErro("");
    try {
      const { data } = await api.post<ChaveApiItem & { chave: string }>("/admin/chaves-api", {
        nome: nome.trim(),
        escopo,
        validade_dias: dias,
      });
      setSegredoNovo({ nome: data.nome, chave: data.chave });
      setCopiado(false);
      setNome("");
      setValidade("");
      await carregar();
    } catch (error) {
      setErro(extractApiErrorMessageSync(error, "Não foi possível criar a chave."));
    } finally {
      setSalvando(false);
    }
  };

  const revogar = async (chave: ChaveApiItem) => {
    if (!window.confirm(`Revogar a chave "${chave.nome}"? Quem a usa perde o acesso na hora.`)) return;
    setErro("");
    try {
      await api.delete(`/admin/chaves-api/${chave.id}`);
      await carregar();
    } catch (error) {
      setErro(extractApiErrorMessageSync(error, "Não foi possível revogar a chave."));
    }
  };

  const copiar = async () => {
    if (!segredoNovo) return;
    try {
      await navigator.clipboard.writeText(segredoNovo.chave);
      setCopiado(true);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <section className="fc-settings-card xl:col-span-3" aria-labelledby="chaves-api-titulo">
      <h3 id="chaves-api-titulo" className="text-lg font-semibold text-gray-900 mb-1">
        Chaves de API
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        Uma chave dá acesso à API sem login, com as permissões de quem a criou. A de só leitura apenas consulta.
        A de leitura e escrita também grava e só funciona no Stage. Nenhuma chave mexe em usuários,
        permissões ou outras chaves.
      </p>

      {erro && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </div>
      )}

      {segredoNovo && (
        <div role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <p className="font-semibold text-amber-900">Chave &quot;{segredoNovo.nome}&quot; criada</p>
          <p className="mt-1 text-amber-900">
            Copie agora: ela não aparece de novo. Guarde num lugar seguro e não cole em conversas.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-white px-2 py-1 text-gray-900" data-testid="chave-api-segredo">
              {segredoNovo.chave}
            </code>
            <button type="button" onClick={copiar} className="rounded-lg border px-3 py-2 text-sm">
              {copiado ? "Copiada" : "Copiar"}
            </button>
            <button type="button" onClick={() => setSegredoNovo(null)} className="rounded-lg border px-3 py-2 text-sm">
              Já guardei
            </button>
          </div>
        </div>
      )}

      <form onSubmit={criar} className="grid gap-4 md:grid-cols-4 items-end mb-6">
        <label className="block text-sm font-medium text-gray-700 md:col-span-2">
          Nome
          <input
            className={inputClass}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={120}
            placeholder="Ex.: Conferências do Claude no Stage"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Acesso
          <select className={inputClass} value={escopo} onChange={(e) => setEscopo(e.target.value as Escopo)}>
            <option value="leitura">{ESCOPO_ROTULO.leitura}</option>
            <option value="escrita" disabled={!escritaPermitida}>
              {ESCOPO_ROTULO.escrita}
              {escritaPermitida ? "" : " (só no Stage)"}
            </option>
          </select>
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Validade (dias)
          <input
            className={inputClass}
            inputMode="numeric"
            value={validade}
            onChange={(e) => setValidade(e.target.value.replace(/\D/g, ""))}
            placeholder={`${validadePadrao} (máx. ${validadeMaxima})`}
          />
        </label>
        <div className="md:col-span-4">
          <button
            type="submit"
            disabled={salvando || carregando}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando ? "Criando..." : "Criar chave"}
          </button>
        </div>
      </form>

      {carregando ? (
        <p className="text-sm text-gray-600">Carregando chaves...</p>
      ) : chaves.length === 0 ? (
        <p className="text-sm text-gray-600">Nenhuma chave criada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2">Nome</th>
                <th className="p-2">Acesso</th>
                <th className="p-2">Início</th>
                <th className="p-2">Criada por</th>
                <th className="p-2">Vence em</th>
                <th className="p-2">Último uso</th>
                <th className="p-2">Situação</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {chaves.map((chave) => (
                <tr key={chave.id} className="border-b">
                  <td className="p-2">{chave.nome}</td>
                  <td className="p-2">{ESCOPO_ROTULO[chave.escopo] ?? chave.escopo}</td>
                  <td className="p-2"><code>{chave.prefixo}…</code></td>
                  <td className="p-2">{chave.usuario_nome || "—"}</td>
                  <td className="p-2">{dataLabel(chave.expira_em)}</td>
                  <td className="p-2">{dataLabel(chave.ultimo_uso_em)}</td>
                  <td className="p-2">{SITUACAO_ROTULO[chave.situacao] ?? chave.situacao}</td>
                  <td className="p-2 text-right">
                    {chave.situacao === "ativa" && (
                      <button
                        type="button"
                        onClick={() => void revogar(chave)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Revogar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
