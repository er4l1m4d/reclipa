"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Check, Sparkle } from "@phosphor-icons/react";
import { SectionHeader } from "@/components/section-header";

const VM_URL = process.env.NEXT_PUBLIC_VM_URL ?? "http://127.0.0.1:8000";

interface StyleEntry {
  id: string;
  style: { name: string; [key: string]: unknown };
}

export function ReferencesSection() {
  const [styles, setStyles] = useState<StyleEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [guide, setGuide] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${VM_URL}/styles`);
      if (res.ok) setStyles(await res.json());
    } catch {
      /* VM unreachable */
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const extract = useCallback(async () => {
    if (!name.trim()) { setMessage("Give the style a name first."); return; }
    if (!file && !url.trim()) { setMessage("Drop a reference clip or paste a link."); return; }
    setBusy(true); setMessage("");
    try {
      let source: string;
      if (file) {
        const form = new FormData();
        form.append("file", file);
        const up = await fetch(`${VM_URL}/upload`, { method: "POST", body: form });
        if (!up.ok) throw new Error("Upload failed");
        source = (await up.json()).path;
      } else {
        source = url.trim();
      }
      const res = await fetch(`${VM_URL}/style/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, name: name.trim() }),
      });
      if (!res.ok) throw new Error(`Extraction failed (${res.status})`);
      const data = await res.json();
      setGuide(data.guide ?? "");
      setMessage(`Style "${name.trim()}" extracted.`);
      setName(""); setUrl(""); setFile(null);
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [name, file, url, load]);

  const activate = useCallback(async (id: string) => {
    try {
      const res = await fetch(`${VM_URL}/styles/${id}/activate`, { method: "POST" });
      if (res.ok) setActiveId(id);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div>
      <SectionHeader
        step="04 · Style"
        title="References"
        description="Feed it a clip or a link. Reclipa measures the pacing, framing and captions, then writes a style you can render with."
        right={
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-faint" role="status">
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${busy ? "animate-pulse bg-body" : "bg-blue-bright"}`} />
            {busy ? "Measuring" : "Ready"}
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="panel anim-fade-up rounded-2xl p-6 lg:col-span-7" style={{ animationDelay: "0.06s" }}>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-container text-blue-bright">
              <Sparkle size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink">Extract a style</h2>
              <p className="text-xs text-muted">Upload a clip or paste a link</p>
            </div>
          </div>

          <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="ref-name">Style name</label>
          <input
            id="ref-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. MrBeast fast cuts"
            className="mb-4 w-full rounded-xl border border-line bg-base/70 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-faint focus:border-blue-bright/50"
          />

          <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="ref-link">Reference link</label>
          <input
            id="ref-link"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://youtube.com/watch?v=..."
            className="mb-4 w-full rounded-xl border border-line bg-base/70 px-4 py-2.5 text-sm text-ink outline-none placeholder:text-faint focus:border-blue-bright/50"
          />

          <label className="mb-1.5 block text-xs font-medium text-muted" htmlFor="ref-file">Or upload a clip</label>
          <input
            id="ref-file"
            type="file"
            accept="video/*"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mb-4 w-full cursor-pointer rounded-xl border border-line bg-base/70 px-4 py-2.5 text-sm text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-container file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink"
          />

          <button
            onClick={extract}
            disabled={busy}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue/30 bg-blue/10 px-4 py-2.5 text-sm font-semibold text-blue-soft transition-colors hover:border-blue/50 hover:bg-blue/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Measuring…" : "Extract style"}
            <ArrowUpRight size={14} weight="bold" />
          </button>
          {message ? <p className="mt-3 text-xs text-muted">{message}</p> : null}
        </section>

        <section className="panel anim-fade-up rounded-2xl p-6 lg:col-span-5" style={{ animationDelay: "0.12s" }}>
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-container text-blue-bright">
              <Check size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-ink">Your styles</h2>
              <p className="text-xs text-muted">The checked one renders your clips</p>
            </div>
          </div>

          {styles.length === 0 ? (
            <p className="text-sm text-muted">No styles yet. Extract one from a reference clip.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {styles.map((s) => {
                const active = activeId === s.id;
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => activate(s.id)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        active
                          ? "border-blue/40 bg-blue/10 text-ink"
                          : "border-line bg-base/60 text-body hover:border-blue/30"
                      }`}
                    >
                      <span>{s.style?.name ?? s.id}</span>
                      {active ? <Check size={16} weight="bold" className="text-blue-bright" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {guide ? (
            <pre className="mt-4 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-base/70 p-3 font-mono text-[11px] text-muted">
              {guide}
            </pre>
          ) : null}
        </section>
      </div>
    </div>
  );
}
