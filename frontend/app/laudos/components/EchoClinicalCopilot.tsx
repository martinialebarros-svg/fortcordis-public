"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrainCircuit, ExternalLink, Loader2 } from "lucide-react";
import api from "@/lib/axios";
import {
  CLINICAL_ECHO_FIELDS, clinicalSourceUrl,
  type ClinicalEchoField, type ClinicalReview, type ClinicalReviewFinding,
  type ClinicalReviewSnapshot, type ClinicalReviewSource,
} from "@/lib/echo-clinical-review";

interface Props {
  snapshot: ClinicalReviewSnapshot;
  contextKey?: string;
  onApply: (field: ClinicalEchoField, text: string) => void;
}

const REVIEW_URL = "/ai/echo-sessions/clinical-review";
const KIND_LABELS = { alert: "Alerta", correction: "Correção", phrase: "Sugestão de frase", conclusion: "Sugestão de conclusão" };
const SEVERITY_LABELS = { info: "Informação", warning: "Atenção", critical: "Prioridade clínica" };

function Source({ source }: { source: ClinicalReviewSource }) {
  const url = clinicalSourceUrl(source.url);
  return (
    <div className="min-w-0 space-y-1 rounded-lg border border-slate-200 bg-white p-3 text-xs">
      {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 break-words font-semibold text-teal-800 underline">
        <span className="min-w-0">{source.title}</span><ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
      </a> : <p className="font-semibold">{source.title}</p>}
      <p>{source.year ? `${source.year} · ` : ""}{source.study_type} · {source.species.join(", ") || "Espécie não informada"}</p>
      {source.summary ? <p>{source.summary}</p> : null}
      {source.limitations ? <p><strong>Aplicabilidade e limites:</strong> {source.limitations}</p> : null}
      {source.doi ? <p className="break-all">DOI: {source.doi}</p> : null}
      <p className="text-slate-500">{source.origin === "curated" ? "Referência selecionada" : "Pesquisa externa"}{source.verified_at ? ` · ${source.origin === "external" ? "Recuperada" : "Verificada"} em ${source.verified_at.slice(0, 10)}` : ""}</p>
    </div>
  );
}

export default function EchoClinicalCopilot({ snapshot, contextKey = "", onApply }: Props) {
  const [config, setConfig] = useState<{ enabled: boolean; observation_interval_seconds: number } | null>(null);
  const [observing, setObserving] = useState(false);
  const [searchLiterature, setSearchLiterature] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<{ review: ClinicalReview; snapshot: string; version: number } | null>(null);
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [edited, setEdited] = useState<Record<string, string>>({});
  const serializedSnapshot = JSON.stringify(snapshot);
  // The local patient/report identity invalidates suggestions without leaving the browser.
  const snapshotIdentity = JSON.stringify([contextKey, serializedSnapshot]);
  const latestSnapshot = useRef(snapshotIdentity);
  const snapshotVersion = useRef(0);
  if (latestSnapshot.current !== snapshotIdentity) snapshotVersion.current += 1;
  latestSnapshot.current = snapshotIdentity;
  const requestRevision = useRef(0);
  const requestController = useRef<AbortController | null>(null);
  const lastStarted = useRef<number>(Number.NEGATIVE_INFINITY);
  const lastReviewedVersion = useRef(-1);
  const retryNotBefore = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`${REVIEW_URL}/config`, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setConfig(data); })
      .catch(() => { if (!controller.signal.aborted) setConfig(null); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    requestRevision.current += 1;
    requestController.current?.abort();
    setBusy(false);
    setError("");
    setNotice("");
    return () => {
      requestRevision.current += 1;
      requestController.current?.abort();
    };
  }, [snapshotIdentity]);

  useEffect(() => {
    setResult(null);
    setEdited({});
    setApplied(new Set());
  }, [contextKey]);

  const reviewSnapshot = useCallback(async (externalSearch: boolean) => {
    if (!config?.enabled) return;
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    const revision = ++requestRevision.current;
    const version = snapshotVersion.current;
    const requestId = globalThis.crypto?.randomUUID?.() || `review-${Date.now()}-${revision}`;
    lastStarted.current = Date.now();
    lastReviewedVersion.current = version;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post<ClinicalReview>(REVIEW_URL, {
        ...JSON.parse(serializedSnapshot), request_id: requestId, search_literature: externalSearch,
      }, { signal: controller.signal, timeout: 115000 });
      if (controller.signal.aborted || revision !== requestRevision.current || latestSnapshot.current !== snapshotIdentity || version !== snapshotVersion.current) return;
      if (data.request_id !== requestId) throw new Error("Resposta de revisão incompatível.");
      setResult({ review: data, snapshot: snapshotIdentity, version });
      setEdited({});
      setApplied(new Set());
    } catch (caught: unknown) {
      if (controller.signal.aborted || revision !== requestRevision.current) return;
      const response = (caught as { response?: { status?: number; data?: { detail?: unknown }; headers?: Record<string, unknown> } })?.response;
      const safeDetail = [403, 404, 422, 429, 503].includes(response?.status || 0) && typeof response?.data?.detail === "string" ? response.data.detail : "Não foi possível concluir a revisão.";
      const retryHeader = response?.headers?.["retry-after"];
      const retrySeconds = typeof retryHeader === "string" || typeof retryHeader === "number" ? Number(retryHeader) : NaN;
      const retryDate = typeof retryHeader === "string" ? Date.parse(retryHeader) : NaN;
      const retryMs = Number.isFinite(retrySeconds) ? Math.max(0, retrySeconds * 1000) : Number.isFinite(retryDate) ? Math.max(0, retryDate - Date.now()) : 0;
      if (response?.status === 429 && retryMs > 0) retryNotBefore.current = Date.now() + retryMs;
      setError(`${safeDetail} Continue editando o laudo.${response?.status === 429 && retryMs > 0 ? ` Tente novamente em ${Math.ceil(retryMs / 1000)} segundos.` : " Tente novamente quando quiser."}`);
    } finally {
      if (revision === requestRevision.current) setBusy(false);
    }
  }, [config?.enabled, serializedSnapshot, snapshotIdentity]);

  useEffect(() => {
    if (!observing || !config?.enabled || lastReviewedVersion.current === snapshotVersion.current) return;
    const minimumInterval = Math.max(45, config.observation_interval_seconds || 45) * 1000;
    const delay = Math.max(2500, minimumInterval - (Date.now() - lastStarted.current), retryNotBefore.current - Date.now());
    const timer = window.setTimeout(() => { void reviewSnapshot(false); }, delay);
    return () => window.clearTimeout(timer);
  }, [observing, config, snapshotIdentity, reviewSnapshot]);

  const toggleObservation = () => {
    requestRevision.current += 1;
    requestController.current?.abort();
    setBusy(false);
    lastReviewedVersion.current = -1;
    setObserving((previous) => !previous);
  };

  const stale = Boolean(result && (result.snapshot !== snapshotIdentity || result.version !== snapshotVersion.current));
  const canApply = (finding: ClinicalReviewFinding): boolean => {
    const key = finding.field_key as ClinicalEchoField;
    return Boolean(result && !stale && !busy && finding.apply_allowed && finding.suggested_text &&
      CLINICAL_ECHO_FIELDS.includes(key) && !applied.has(finding.id) &&
      (snapshot.report_context.structured_active || key === "conclusao") &&
      (snapshot.current_fields[key] || "").trim() === finding.original_text.trim() &&
      finding.source_ids.every((id) => result.review.sources.some((source) => source.source_id === id)));
  };

  const applyFinding = (finding: ClinicalReviewFinding) => {
    if (!canApply(finding) || latestSnapshot.current !== result?.snapshot) return;
    const text = (edited[finding.id] ?? finding.suggested_text ?? "").trim();
    if (!text) return;
    onApply(finding.field_key as ClinicalEchoField, text);
    setApplied((previous) => new Set([...previous, finding.id]));
    setNotice("Texto aplicado ao rascunho. Revise e salve o laudo pelo fluxo habitual.");
  };

  // Discards have their own notice above the findings.
  const limits = (result?.review.limitations || []).filter((item) => !result?.review.discarded?.some((discarded) => discarded.message === item));

  if (!config?.enabled) return null;

  return (
    <section className="fc-report-editor-side-card min-w-0 space-y-4" aria-label="Copiloto clínico">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><BrainCircuit className="h-5 w-5 shrink-0 text-teal-700" />Copiloto clínico</h2>
        <p className="mt-2 text-sm text-slate-600">Revisa os achados e a conclusão com as medidas atuais e referências científicas. Cada sugestão fica disponível para sua revisão.</p>
      </div>
      <label className="flex items-start gap-2 text-sm font-medium">
        <input type="checkbox" checked={observing} onChange={toggleObservation} className="mt-1 h-4 w-4 shrink-0" />
        Observar alterações enquanto elaboro o laudo
      </label>
      {observing ? <p className="text-xs text-slate-500">Observação ativa: revisão após uma pausa na edição, com pelo menos {Math.max(45, config.observation_interval_seconds || 45)} segundos entre revisões automáticas.</p> : null}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={searchLiterature} onChange={(event) => setSearchLiterature(event.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
        Pesquisar literatura externa na próxima revisão manual
      </label>
      <button type="button" onClick={() => void reviewSnapshot(searchLiterature)} disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2 font-semibold text-white disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{busy ? "Revisando o laudo..." : "Revisar agora"}
      </button>
      {error ? <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{error}</p> : null}
      {notice ? <p role="status" className="text-sm text-teal-800">{notice}</p> : null}
      {stale ? <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O laudo mudou desde esta revisão. Revise novamente para aplicar sugestões atualizadas.</p> : null}
      {result ? <div className="min-w-0 space-y-4 break-words">
        <p className="text-sm font-medium">{result.review.summary}</p>
        {result.review.discarded?.length ? <div role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">{result.review.discarded.length === 1 ? "1 sugestão não exibida" : `${result.review.discarded.length} sugestões não exibidas`}</p>
          <p className="mt-1">A IA gerou conteúdo que não passou na conferência automática. Revise estes campos com atenção:</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">{result.review.discarded.map((item, index) => <li key={index}><span className="font-medium">{item.field_key || "geral"}:</span> {item.message}</li>)}</ul>
        </div> : null}
        {result.review.literature.message ? <p className="text-xs text-slate-600">{result.review.literature.message}</p> : null}
        {result.review.findings.map((finding) => <article key={finding.id} className={`min-w-0 space-y-3 rounded-lg border p-3 ${finding.severity === "critical" ? "border-red-200 bg-red-50/40" : finding.severity === "warning" ? "border-amber-200 bg-amber-50/40" : "border-slate-200 bg-slate-50"}`}>
          <div><p className="text-xs font-semibold text-slate-600">{KIND_LABELS[finding.kind]} · {SEVERITY_LABELS[finding.severity]}</p><h3 className="mt-1 font-semibold">{finding.title}</h3></div>
          <p className="text-sm">{finding.message}</p>
          {finding.basis.length ? <div className="text-xs"><p className="font-semibold">Evidências no laudo</p><ul className="mt-1 list-disc space-y-1 pl-4">{finding.basis.map((basis, index) => <li key={`${basis.field}-${index}`}><span className="font-medium">{basis.field}:</span> {basis.value}</li>)}</ul></div> : null}
          {finding.evidence_note ? <p className="text-xs"><strong>Fundamentação:</strong> {finding.evidence_note}</p> : null}
          {finding.source_ids.map((id) => {
            const source = result.review.sources.find((item) => item.source_id === id);
            return source ? <Source key={id} source={source} /> : <p key={id} className="text-xs text-amber-800">Referência indisponível: {id}</p>;
          })}
          {finding.suggested_text ? <div className="space-y-2">
            <div className="text-sm"><p className="text-xs font-semibold text-slate-500">Texto atual</p><p className="mt-1 whitespace-pre-wrap">{finding.original_text || "Campo vazio"}</p></div>
            <label className="block text-xs font-semibold text-slate-600">Texto sugerido para revisão
              <textarea aria-label={`Texto sugerido: ${finding.title}`} value={edited[finding.id] ?? finding.suggested_text} onChange={(event) => setEdited((previous) => ({ ...previous, [finding.id]: event.target.value }))} rows={4} className="mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal text-slate-900" />
            </label>
            <button type="button" onClick={() => applyFinding(finding)} disabled={!canApply(finding) || !(edited[finding.id] ?? finding.suggested_text).trim()} className="min-h-10 rounded-lg border border-teal-300 bg-white px-3 py-2 text-sm font-semibold text-teal-800 disabled:opacity-50">{applied.has(finding.id) ? "Aplicado ao rascunho" : "Aplicar ao rascunho"}</button>
            {!snapshot.report_context.structured_active && finding.field_key !== "conclusao" ? <p className="text-xs text-slate-600">Revise esta frase no campo correspondente. O conteúdo estruturado ainda não está ativo neste laudo.</p> : null}
          </div> : null}
        </article>)}
        {result.review.missing_information.length ? <div className="text-sm"><h3 className="font-semibold">Informações a confirmar</h3><ul className="mt-2 list-disc space-y-1 pl-4">{result.review.missing_information.map((item, index) => <li key={index}>{item}</li>)}</ul></div> : null}
        {limits.length ? <div className="text-xs text-slate-600"><h3 className="font-semibold">Limites desta revisão</h3><ul className="mt-2 list-disc space-y-1 pl-4">{limits.map((item, index) => <li key={index}>{item}</li>)}</ul></div> : null}
        {result.review.sources.some((source) => !result.review.findings.some((finding) => finding.source_ids.includes(source.source_id))) ? <details className="text-sm"><summary className="cursor-pointer font-medium">Bibliografia disponibilizada à revisão</summary><div className="mt-2 space-y-2">{result.review.sources.filter((source) => !result.review.findings.some((finding) => finding.source_ids.includes(source.source_id))).map((source) => <Source key={source.source_id} source={source} />)}</div></details> : null}
      </div> : null}
    </section>
  );
}
