"use client";

import { useEffect, useRef, useState, type SetStateAction } from "react";
import { bountyTagListSchema, modSettingsSchema, osuGradeSchema } from "@marksman/contracts";
import { z } from "zod";

const storageKey = "marksman.creation-draft.v1";
// Drafts may be incomplete or contain conflicting mods while being edited.
const draftSchema = z.object({
  beatmapInput: z.string().max(2048),
  selectedBountyType: z.enum(["full_combo", "pass"]),
  selectedMinimumGrade: osuGradeSchema.exclude(["F", "SH", "XH"]),
  selectedMinimumComboPercentage: z.number(),
  requireMinimumGrade: z.boolean(),
  requireMinimumAccuracy: z.boolean(),
  selectedMinimumAccuracy: z.number(),
  customizeStableComboThreshold: z.boolean(),
  modSettings: z.object({
    required: z.array(modSettingsSchema.shape.required.element).max(7),
    forbidden: z.array(modSettingsSchema.shape.required.element).max(7),
    allowOtherMods: z.boolean(),
  }),
  tags: bountyTagListSchema,
  // JSON encodes an empty numeric input (NaN) as null.
  reward: z.number().nullable().transform(value => value ?? Number.NaN),
  error: z.string().max(2000).nullable(),
});
type CreationDraft = z.infer<typeof draftSchema>;
const storedDraftSchema = z.object({ ownerId: z.uuid(), revision: z.uuid(), draft: draftSchema });

function emptyDraft(): CreationDraft {
  return {
    beatmapInput: "", selectedBountyType: "full_combo", selectedMinimumGrade: "A",
    selectedMinimumComboPercentage: 99, requireMinimumGrade: false,
    requireMinimumAccuracy: false, selectedMinimumAccuracy: 95,
    customizeStableComboThreshold: false,
    modSettings: { required: [], forbidden: [], allowOtherMods: false },
    tags: [], reward: 100, error: null,
  };
}

export function useCreationDraft(ownerId: string | undefined) {
  const [draft, setDraft] = useState(emptyDraft);
  const [loadedOwner, setLoadedOwner] = useState<string>();
  const current = useRef(draft);
  const completed = useRef(false);
  const activeOwner = useRef<string | undefined>(undefined);
  const storedValue = useRef<string | null>(null);

  useEffect(() => {
    if (!ownerId) return;
    activeOwner.current = ownerId;
    storedValue.current = null;
    let restored = emptyDraft();
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const parsed = storedDraftSchema.safeParse(JSON.parse(raw));
        if (parsed.success && parsed.data.ownerId === ownerId) {
          restored = parsed.data.draft;
          storedValue.current = raw;
        } else sessionStorage.removeItem(storageKey);
      }
    } catch {
      // Storage may be unavailable or contain an obsolete/corrupt draft.
      try { sessionStorage.removeItem(storageKey); } catch { /* Keep editing in memory. */ }
    }
    current.current = restored;
    completed.current = false;
    setDraft(restored);
    setLoadedOwner(ownerId);
    return () => { activeOwner.current = undefined; };
  }, [ownerId]);

  function field<K extends keyof CreationDraft>(key: K) {
    return (value: SetStateAction<CreationDraft[K]>) => {
      if (!ownerId || activeOwner.current !== ownerId || loadedOwner !== ownerId || completed.current) return;
      const next = {
        ...current.current,
        [key]: typeof value === "function" ? value(current.current[key]) : value,
      };
      current.current = next;
      // Write before auth refresh can unmount this component, including errors.
      try {
        const raw = JSON.stringify({ ownerId, revision: crypto.randomUUID(), draft: next });
        sessionStorage.setItem(storageKey, raw);
        storedValue.current = raw;
      } catch { /* Keep editing in memory. */ }
      setDraft(next);
    };
  }

  function clearDraft() {
    completed.current = true;
    try {
      const raw = sessionStorage.getItem(storageKey);
      // A late successful response must not erase a newer form's saved draft.
      if (raw && raw === storedValue.current) sessionStorage.removeItem(storageKey);
    } catch { /* Storage is optional. */ }
  }

  return { draft, field, clearDraft, ready: Boolean(ownerId && loadedOwner === ownerId) };
}
