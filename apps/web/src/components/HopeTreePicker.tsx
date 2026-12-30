"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { TreeSprite } from "@/components/HopeTree";
import {
  TREE_SPECIES,
  TREE_STAGES,
  type TreeSpecies,
  type TreeStats,
} from "@/lib/treeProgress";

export default function HopeTreePicker({
  currentSpecies,
  onClose,
  onSave,
}: {
  currentSpecies: TreeSpecies | null;
  onClose: () => void;
  onSave: (stats: TreeStats) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const savingRef = useRef(false);
  const [selected, setSelected] = useState(currentSpecies);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      node?.close();
    };
  }, []);

  async function saveSpecies() {
    if (!selected || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/hope-tree", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species: selected }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Tree selection could not be saved");
      const { treeStats } = (await response.json()) as { treeStats: TreeStats };
      onSave(treeStats);
      onClose();
    } catch {
      setError("Pilihan belum dapat dikonfirmasi. Coba simpan lagi.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="tree-picker-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!savingRef.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-5xl overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-0 text-left text-fg shadow-xl backdrop:bg-black/45 sm:max-h-[88dvh]"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void saveSpecies();
        }}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface px-4 pb-3.5 pt-4 sm:px-6 sm:pb-4 sm:pt-5">
          <div>
            <h2 id="tree-picker-title" className="text-xl sm:text-2xl font-bold">
              Pilih Pohonmu
            </h2>
            <p className="mt-1 text-sm text-fg-muted">
              Pilih jenis pohon dan lihat cara pohonmu tumbuh di setiap level.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup pemilih pohon"
            disabled={saving}
            onClick={onClose}
            className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-sunken"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <fieldset
          className="grid gap-3 px-3 py-3 sm:px-6 sm:py-4"
          disabled={saving}
          aria-labelledby="tree-picker-title"
        >
          {TREE_SPECIES.map((tree) => (
            <label
              key={tree.id}
              className="grid cursor-pointer items-center gap-2 rounded-2xl border-2 border-transparent bg-[var(--tree-tint)] p-3 text-[#23342c] has-checked:border-[var(--tree-accent)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-action md:grid-cols-[minmax(12rem,1fr)_minmax(0,3fr)] md:gap-4 md:py-2"
              style={
                {
                  "--tree-tint": tree.color,
                  "--tree-accent": tree.accent,
                } as CSSProperties
              }
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="tree-species"
                  checked={selected === tree.id}
                  onChange={() => setSelected(tree.id)}
                  className="size-5 shrink-0 accent-[var(--tree-accent)]"
                  aria-label={tree.name}
                />
                <span>
                  <strong className="block text-base text-[var(--tree-accent)]">
                    Pohon {tree.name}
                  </strong>
                  <span className="block text-sm leading-snug">
                    {tree.description}
                  </span>
                </span>
              </span>
              <span
                className="grid grid-cols-5 items-end gap-1 sm:gap-1.5 text-center"
                aria-hidden="true"
              >
                {TREE_STAGES.map((stage, index) => (
                  <span
                    key={stage}
                    className="block min-w-0 text-[9px] min-[375px]:text-[10px] leading-tight sm:text-xs break-words"
                  >
                    <span className="mx-auto block max-w-20">
                      <TreeSprite species={tree.id} level={index + 1} eager />
                    </span>
                    <span className="block font-bold">Lv {index + 1}</span>
                    <span className="block min-h-6 sm:min-h-4">{stage}</span>
                  </span>
                ))}
              </span>
            </label>
          ))}
        </fieldset>

        <footer className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface px-4 py-3 sm:px-6">
          {error && (
            <p role="alert" className="mr-auto text-sm text-error">
              {error}
            </p>
          )}
          <button
            className="min-h-11 rounded-lg px-4 text-sm font-semibold hover:bg-sunken"
            type="button"
            onClick={onClose}
            disabled={saving}
          >
            Batal
          </button>
          <button
            className="min-h-11 rounded-lg bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover disabled:opacity-50"
            type="submit"
            disabled={!selected || saving}
          >
            {saving
              ? "Menyimpan…"
              : error
                ? "Coba simpan lagi"
                : "Simpan pilihan"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
