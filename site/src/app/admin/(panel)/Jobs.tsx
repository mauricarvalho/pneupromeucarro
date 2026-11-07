"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
/** Tarefas longas do admin num toast fixo, fora da página: o layout do admin fica montado nas navegações internas, então
 *  a sequência de fetches segue rodando enquanto você troca de tela. Um reload da aba perde o acompanhamento (não a
 *  operação, que continua no servidor). */
export type JobStep = { label: string; url: string; method?: string; summarize?: (j: Record<string, unknown>) => string };
type Job = { id: number; title: string; steps: JobStep[]; cur: number; started: number; ended?: number; results: string[]; status: "running" | "done" | "error"; elapsed: number };
type Ctx = { run: (title: string, steps: JobStep[]) => Promise<boolean>; jobs: Job[] };
const JobsCtx = createContext<Ctx>({ run: async () => false, jobs: [] });
export const useJobs = () => useContext(JobsCtx);

export function JobsProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const seq = useRef(0);
  const patch = (id: number, f: (j: Job) => Job) => setJobs((js) => js.map((j) => (j.id === id ? f(j) : j)));
  useEffect(() => { // cronômetro dos jobs em andamento
    if (!jobs.some((j) => j.status === "running")) return;
    const t = setInterval(() => setJobs((js) => js.map((j) => (j.status === "running" ? { ...j, elapsed: Math.round((Date.now() - j.started) / 1000) } : j))), 1000);
    return () => clearInterval(t);
  }, [jobs]);
  const run = useCallback(async (title: string, steps: JobStep[]) => {
    const id = ++seq.current;
    setJobs((js) => [...js.filter((j) => j.status === "running").slice(-2), { id, title, steps, cur: 0, started: Date.now(), results: [], status: "running", elapsed: 0 }]);
    let ok = true;
    for (let i = 0; i < steps.length; i++) {
      patch(id, (j) => ({ ...j, cur: i }));
      const s = steps[i];
      try {
        const r = await fetch(s.url, { method: s.method || "POST" });
        const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
        const out = r.ok ? (s.summarize ? s.summarize(j) : "✓") : `Erro ${r.status}${r.status === 504 ? " (a Vercel cortou em 60 s; o que já foi gravado fica)" : ""}`;
        patch(id, (x) => ({ ...x, results: [...x.results, out] }));
        if (!r.ok) { ok = false; break; }
      } catch (e) { patch(id, (x) => ({ ...x, results: [...x.results, `Falhou: ${String((e as Error).message)}`] })); ok = false; break; }
    }
    patch(id, (j) => ({ ...j, status: ok ? "done" : "error", ended: Date.now(), cur: steps.length }));
    return ok;
  }, []);
  const dismiss = (id: number) => setJobs((js) => js.filter((j) => j.id !== id));
  return (
    <JobsCtx.Provider value={{ run, jobs }}>
      {children}
      {jobs.length ? (
        <div className="jobs" role="status" aria-live="polite">
          {jobs.map((j) => (
            <div key={j.id} className={`job ${j.status}`}>
              <div className="job-head">
                {j.status === "running" ? <span className="spin" aria-hidden="true" /> : <span className="job-ico">{j.status === "done" ? "✓" : "!"}</span>}
                <b>{j.title}{j.status === "running" ? <small className="job-now">passo {j.cur + 1}/{j.steps.length}: {j.steps[j.cur]?.label}</small> : <small className="job-now">{j.status === "done" ? "concluído" : "parou com erro"}</small>}</b>
                <span className="muted">{j.status === "running" ? `${j.elapsed}s` : `${Math.round(((j.ended || 0) - j.started) / 1000)}s`}</span>
                {j.status !== "running" ? <button type="button" className="job-x" aria-label="fechar" onClick={() => dismiss(j.id)}>×</button> : null}
              </div>
              <ol className="job-steps">
                {j.steps.map((s, i) => <li key={i} className={i < j.cur ? "ok" : i === j.cur && j.status === "running" ? "now" : ""}>{s.label}{j.results[i] ? <small>{j.results[i]}</small> : i === j.cur && j.status === "running" ? <small>executando…</small> : null}</li>)}
              </ol>
            </div>
          ))}
        </div>
      ) : null}
    </JobsCtx.Provider>
  );
}
