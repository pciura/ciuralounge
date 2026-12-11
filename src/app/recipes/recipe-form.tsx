"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { glassIcon, Icon, type IconName } from "@/components/icons";
import { TASTES, type TasteKey } from "@/lib/tastes";
import { TasteChip } from "@/components/tastes";
import { amountInput, ICE_ICON, METHOD_LABEL, parseAmount, type Method, type Unit } from "@/lib/drink";
import { CATEGORIES, field } from "../bar/add-bottle";

/** The bar form field, without its full width, for fields that sit side by side. */
const inline = field.replace("w-full", "");
import { removeRecipe, saveRecipeForm } from "./actions";
import { lookUpDrink } from "./lookup-actions";
import { FoundCard, Searching, WEB_KEY_HELP } from "./found";
import type { FoundDrink } from "@/server/web-lookup";
import { SOURCE_LABEL, SOURCE_TYPES, type SourceType } from "@/lib/source";

type Glass = { id: number; name: string; icon: string; owned: boolean };
type BarIngredient = { name: string; category: string; abv: number; inStock: boolean };

const SOURCE_HINT: Record<SourceType, string> = {
  video: "Channel or person, e.g. Anders Erickson",
  book: "Book title, e.g. Death & Co",
  website: "Site name, e.g. Difford's Guide",
  person: "Who told you, e.g. a friend or a bartender",
};

export type RecipeFormValue = {
  id: number | null;
  name: string;
  glassId: number | null;
  method: Method;
  ice: string;
  rim: string;
  rimNote: string | null;
  garnish: string | null;
  family: string | null;
  tastes: TasteKey[];
  steps: string[];
  about: string | null;
  sourceType: SourceType | null;
  source: string | null;
  sourceUrl: string | null;
  notes: string | null;
  lines: { name: string; amount: number | null; unit: Unit; optional: boolean; note: string | null }[];
};

type Line = { key: number; name: string; amount: string; unit: Unit; optional: boolean; note: string; category: string; abv: string };

const METHOD_KEYS: Method[] = ["shaken", "stirred", "built", "muddled", "blended"];
const ICE_CHOICES: [string, string][] = [
  ["none", "Up"],
  ["cubes", "Cubes"],
  ["crushed", "Crushed"],
  ["large cube", "Big Cube"],
  ["sphere", "Sphere"],
];
const RIM_CHOICES: [string, string, IconName][] = [
  ["none", "None", "norim"],
  ["salt", "Salt", "rim"],
  ["sugar", "Sugar", "rim"],
  ["other", "Other", "rim"],
];
const UNIT_CHOICES: [Unit, string][] = [
  ["oz", "oz"],
  ["dash", "dashes"],
  ["barspoon", "barspoons"],
  ["drop", "drops"],
  ["top", "top up (oz)"],
  ["rinse", "rinse"],
  ["each", "each"],
  ["pinch", "pinch"],
  ["ml", "ml"],
];
export const FAMILIES = ["Sour", "Spirit-forward", "Highball", "Spritz", "Sparkling", "Tiki", "After dinner", "Other"];

let nextKey = 1;
const blankLine = (): Line => ({ key: nextKey++, name: "", amount: "", unit: "oz", optional: false, note: "", category: "spirit", abv: "" });

/** Add or edit a recipe: icon pickers for glass, method, ice and rim; ingredients with bar measures. */
export function RecipeForm({ value, glasses, bar, webReady = false }: { value: RecipeFormValue; glasses: Glass[]; bar: BarIngredient[]; webReady?: boolean }) {
  const [name, setName] = useState(value.name);
  const [glassId, setGlassId] = useState<number | null>(value.glassId);
  const [method, setMethod] = useState<Method>(value.method);
  const [ice, setIce] = useState(value.ice);
  const [rim, setRim] = useState(value.rim);
  const [rimNote, setRimNote] = useState(value.rimNote ?? "");
  const [garnish, setGarnish] = useState(value.garnish ?? "");
  const [family, setFamily] = useState(value.family ?? "");
  const [tastes, setTastes] = useState<TasteKey[]>(value.tastes);
  const [steps, setSteps] = useState(value.steps.join("\n"));
  const [about, setAbout] = useState(value.about ?? "");
  const [sourceType, setSourceType] = useState<SourceType | "">(value.sourceType ?? "");
  const [source, setSource] = useState(value.source ?? "");
  const [sourceUrl, setSourceUrl] = useState(value.sourceUrl ?? "");
  const [notes, setNotes] = useState(value.notes ?? "");
  const [lines, setLines] = useState<Line[]>(() =>
    value.lines.length
      ? value.lines.map((l) => ({
          ...blankLine(),
          name: l.name,
          amount: amountInput(l.amount),
          unit: l.unit,
          optional: l.optional,
          note: l.note ?? "",
        }))
      : [blankLine(), blankLine()],
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [found, setFound] = useState<FoundDrink | null>(null);
  const [lookErr, setLookErr] = useState<string | null>(null);
  const [looking, look] = useTransition();

  const lookUp = () => {
    setLookErr(null);
    setFound(null);
    if (!webReady) return setLookErr(WEB_KEY_HELP);
    if (name.trim().length < 2) return setLookErr("Type the drink's name first.");
    look(async () => {
      const res = await lookUpDrink(name);
      if ("error" in res) setLookErr(res.error);
      else setFound(res.drink);
    });
  };

  /** "Use This Recipe": everything Fill It In found goes into the form, to check before saving. */
  const applyFound = (d: FoundDrink) => {
    setName(d.name);
    setGlassId(glasses.find((g) => g.name === d.glass)?.id ?? null);
    setMethod(d.method);
    setIce(d.ice);
    setRim(d.rim);
    setRimNote(d.rimNote ?? "");
    setGarnish(d.garnish ?? "");
    setFamily(d.family ?? "");
    setTastes(d.tastes as TasteKey[]);
    setSteps(d.steps.join("\n"));
    setAbout(d.about);
    const src = d.sources[0];
    if (src) {
      setSourceType("website");
      setSource(src.title);
      setSourceUrl(src.url);
    }
    setLines(
      d.lines.map((l) => ({
        ...blankLine(),
        name: l.name,
        amount: amountInput(l.amount),
        unit: l.unit,
        optional: l.optional,
        category: l.category,
        abv: l.abv ? String(l.abv) : "",
      })),
    );
    setFound(null);
  };

  const known = new Map(bar.map((b) => [b.name.toLowerCase(), b]));
  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const move = (i: number, by: -1 | 1) =>
    setLines((ls) => {
      const j = i + by;
      if (j < 0 || j >= ls.length) return ls;
      const next = [...ls];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  const save = () => {
    setError(null);
    const out: { name: string; amount: number | null; unit: Unit; optional: boolean; note: string; category: string; abv: number }[] = [];
    for (const l of lines) {
      if (!l.name.trim()) continue;
      const amount = parseAmount(l.amount);
      if (amount === undefined) return setError(`Check the amount for ${l.name.trim()}: try 1½, 1.5 or 3/4.`);
      out.push({
        name: l.name,
        amount,
        unit: l.unit,
        optional: l.optional,
        note: l.note,
        category: l.category,
        abv: l.abv ? Number(l.abv.replace(",", ".")) : 0,
      });
    }
    start(async () => {
      const res = await saveRecipeForm(value.id, {
        name,
        glassId,
        method,
        ice,
        rim,
        rimNote,
        garnish,
        family,
        tastes,
        steps: steps.split("\n"),
        about,
        sourceType: sourceType || null,
        source,
        sourceUrl: sourceType === "video" || sourceType === "website" ? sourceUrl : "",
        notes,
        lines: out,
      });
      if (res?.error) setError(res.error);
    });
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Card title="Name">
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoComplete="off" placeholder="e.g. Paper Plane" aria-label="Name" className={`${inline} min-w-0 flex-1`} />
          <button
            type="button"
            onClick={lookUp}
            disabled={looking}
            className={`flex h-12 flex-none items-center gap-1.5 rounded-full px-4 text-[15px] font-bold whitespace-nowrap ${
              webReady ? "bg-lounge-gold text-lounge-bg" : "border border-lounge-line text-lounge-muted"
            }`}
          >
            <Icon name="globe" size={18} />
            Fill It In
          </button>
        </div>
        {looking ? <Searching /> : null}
        {lookErr ? (
          <p role="alert" className="text-[14px] leading-snug text-lounge-amber">
            {lookErr}
          </p>
        ) : !found && !looking ? (
          <p className="text-[13px] text-lounge-muted">Fill It In looks the drink up on the web.</p>
        ) : null}
      </Card>
      {found ? (
        <div className="-mt-1 flex flex-col gap-2.5">
          <FoundCard drink={found} />
          <button type="button" onClick={() => applyFound(found)} className="flex h-12 items-center justify-center gap-2 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg">
            <Icon name="check" size={18} />
            Use This Recipe
          </button>
          <p className="text-center text-[13px] text-lounge-muted">You can change anything before saving. What we don&apos;t have goes on the Shopping list.</p>
        </div>
      ) : null}

      <Card title="Glass">
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Glass">
          {glasses.map((g) => (
            <Choice key={g.id} on={glassId === g.id} onPick={() => setGlassId(glassId === g.id ? null : g.id)} icon={glassIcon(g.icon)} label={g.name} dim={!g.owned} />
          ))}
        </div>
        <p className="text-[13px] text-lounge-muted">Faded glasses aren&apos;t in our glassware yet.</p>
      </Card>

      <Card title="Method">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Method">
          {METHOD_KEYS.map((m) => (
            <Choice key={m} on={method === m} onPick={() => setMethod(m)} icon={m} label={METHOD_LABEL[m]} />
          ))}
        </div>
      </Card>

      <Card title="Ice in the glass">
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Ice">
          {ICE_CHOICES.map(([k, label]) => (
            <Choice key={k} on={ice === k} onPick={() => setIce(k)} icon={ICE_ICON[k]!} label={label} />
          ))}
        </div>
      </Card>

      <Card title="Rim and garnish">
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Rim">
          {RIM_CHOICES.map(([k, label, icon]) => (
            <Choice key={k} on={rim === k} onPick={() => setRim(k)} icon={icon} label={label} />
          ))}
        </div>
        {rim !== "none" ? (
          <input value={rimNote} onChange={(e) => setRimNote(e.target.value)} maxLength={40} placeholder={rim === "other" ? "What goes on the rim" : "Rim note, e.g. half rim"} aria-label="Rim note" className={field} />
        ) : null}
        <input value={garnish} onChange={(e) => setGarnish(e.target.value)} maxLength={60} placeholder="Garnish, e.g. orange peel" aria-label="Garnish" className={field} />
      </Card>

      <Card title="Taste">
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Taste">
          {TASTES.map((t) => {
            const on = tastes.includes(t.key);
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={on}
                onClick={() => setTastes(on ? tastes.filter((x) => x !== t.key) : [...tastes, t.key])}
                className="flex min-w-0 justify-center [&>span]:w-full [&>span]:justify-center"
              >
                <TasteChip taste={t.key} active={on} tight />
              </button>
            );
          })}
        </div>
        <p className="text-[13px] text-lounge-muted">Pick one to three.</p>
      </Card>

      <Card title="Ingredients">
        <ul className="flex flex-col gap-2.5">
          {lines.map((l, i) => (
            <IngredientRow
              key={l.key}
              line={l}
              isNew={Boolean(l.name.trim()) && !known.has(l.name.trim().toLowerCase())}
              bar={bar}
              first={i === 0}
              last={i === lines.length - 1}
              onChange={(patch) => update(l.key, patch)}
              onRemove={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
              onMove={(by) => move(i, by)}
            />
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setLines((ls) => [...ls, blankLine()])}
          className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-dashed border-lounge-line text-[15px] font-semibold text-lounge-gold"
        >
          <Icon name="plus" size={18} />
          Add ingredient
        </button>
      </Card>

      <Card title="Method steps">
        <textarea
          value={steps}
          onChange={(e) => setSteps(e.target.value)}
          rows={4}
          placeholder={"One step per line, e.g.\nShake everything hard with ice.\nStrain into a chilled coupe."}
          aria-label="Method steps"
          className={`${field} h-auto py-2.5 leading-snug`}
        />
      </Card>

      <Card title="About this drink">
        <select value={family} onChange={(e) => setFamily(e.target.value)} aria-label="Family" className={field}>
          <option value="">Family (optional)</option>
          {[...FAMILIES, ...(family && !FAMILIES.includes(family) ? [family] : [])].map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={3} maxLength={800} placeholder="Where and when it was born, where it's popular" aria-label="About this drink" className={`${field} h-auto py-2.5 leading-snug`} />
        <div className="flex flex-col gap-2 pt-1.5">
          <span className="eyebrow">Where It&apos;s From</span>
          <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Where it's from">
            {SOURCE_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={sourceType === t}
                onClick={() => setSourceType(sourceType === t ? "" : t)}
                className={`flex h-10 items-center justify-center rounded-full text-[14px] font-semibold ${
                  sourceType === t ? "bg-lounge-gold text-lounge-bg" : "border border-lounge-line text-lounge-muted"
                }`}
              >
                {SOURCE_LABEL[t]}
              </button>
            ))}
          </div>
          <input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            maxLength={80}
            placeholder={sourceType ? SOURCE_HINT[sourceType] : "Where it's from (optional)"}
            aria-label="Source name"
            className={field}
          />
          {sourceType === "video" || sourceType === "website" ? (
            <input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              type="text"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              maxLength={500}
              placeholder={sourceType === "video" ? "Paste the video link" : "Paste the page link"}
              aria-label="Source link"
              className={field}
            />
          ) : null}
        </div>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={800} placeholder="Our notes (optional)" aria-label="Notes" className={`${field} h-auto py-2.5 leading-snug`} />
      </Card>

      {error ? (
        <p role="alert" className="rounded-[10px] border border-lounge-amber px-3.5 py-2.5 text-[15px] text-lounge-amber">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5">
        <Link href={value.id ? `/recipes/${value.id}` : "/recipes"} className="flex h-12 items-center justify-center rounded-full border border-lounge-line text-[16px] font-semibold text-lounge-muted">
          Cancel
        </Link>
        <button type="submit" disabled={saving} className="h-12 rounded-full bg-lounge-gold font-display text-[17px] font-semibold text-lounge-bg disabled:opacity-60">
          {saving ? "Saving…" : "Save"}
        </button>
      </div>

      {value.id ? (
        confirmDelete ? (
          <div className="flex flex-col gap-2.5 rounded-[14px] border border-lounge-amber p-4">
            <p className="text-[15px] text-lounge-text">Delete {value.name} and its tasting notes? This can&apos;t be undone.</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={() => setConfirmDelete(false)} className="h-11 rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted">
                Keep it
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => start(() => removeRecipe(value.id!))}
                className="h-11 rounded-full bg-lounge-amber text-[15px] font-bold text-lounge-bg"
              >
                Yes, delete
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="flex h-11 items-center justify-center gap-1.5 self-center px-4 text-[15px] text-lounge-amber">
            <Icon name="trash" size={18} />
            Delete this recipe
          </button>
        )
      ) : null}
    </form>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <h2 className="eyebrow">{title}</h2>
      {children}
    </section>
  );
}

function Choice({ on, onPick, icon, label, dim = false }: { on: boolean; onPick: () => void; icon: IconName; label: string; dim?: boolean }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={`flex h-[68px] min-w-0 flex-col items-center justify-center gap-1 rounded-[10px] border px-0.5 ${
        on ? "border-lounge-gold bg-lounge-gold/10 text-lounge-gold" : `border-lounge-line ${dim ? "text-lounge-muted/60" : "text-lounge-muted"}`
      }`}
    >
      <Icon name={icon} size={24} />
      <span className={`w-full truncate text-center text-[12px] font-semibold ${on ? "text-lounge-gold" : ""}`}>{label}</span>
    </button>
  );
}

function IngredientRow({
  line: l,
  isNew,
  bar,
  first,
  last,
  onChange,
  onRemove,
  onMove,
}: {
  line: Line;
  isNew: boolean;
  bar: BarIngredient[];
  first: boolean;
  last: boolean;
  onChange: (patch: Partial<Line>) => void;
  onRemove: () => void;
  onMove: (by: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const q = l.name.trim().toLowerCase();
  const matches = q
    ? bar
        .filter((b) => b.name.toLowerCase().includes(q) && b.name.toLowerCase() !== q)
        .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)))
        .slice(0, 5)
    : [];
  const noAmount = l.unit === "rinse";

  return (
    <li className="flex flex-col gap-2 rounded-[12px] border border-lounge-line bg-lounge-bg/50 p-2.5">
      <div className="relative flex gap-1.5">
        <input
          value={l.name}
          onChange={(e) => {
            onChange({ name: e.target.value });
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          maxLength={60}
          placeholder="Ingredient"
          aria-label="Ingredient"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={listId}
          className={`${inline} min-w-0 flex-1`}
        />
        <div className="flex flex-none flex-col">
          <button type="button" aria-label="Move up" disabled={first} onClick={() => onMove(-1)} className="flex h-6 w-9 items-center justify-center text-lounge-muted disabled:opacity-30">
            <span className="rotate-90">
              <Icon name="back" size={16} />
            </span>
          </button>
          <button type="button" aria-label="Move down" disabled={last} onClick={() => onMove(1)} className="flex h-6 w-9 items-center justify-center text-lounge-muted disabled:opacity-30">
            <span className="rotate-90">
              <Icon name="next" size={16} />
            </span>
          </button>
        </div>
        <button type="button" aria-label={`Remove ${l.name || "ingredient"}`} onClick={onRemove} className="flex h-12 w-9 flex-none items-center justify-center text-lounge-muted">
          <Icon name="close" size={18} />
        </button>
        {open && matches.length ? (
          <ul id={listId} role="listbox" className="absolute top-[52px] right-0 left-0 z-20 overflow-hidden rounded-[10px] border border-lounge-gold bg-lounge-surface shadow-lg">
            {matches.map((m) => (
              <li key={m.name} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange({ name: m.name });
                    setOpen(false);
                  }}
                  className="flex h-11 w-full items-center gap-2 border-b border-lounge-line px-3 text-left text-[16px] text-lounge-text last:border-b-0"
                >
                  <span className="min-w-0 flex-1 truncate">{m.name}</span>
                  {m.inStock ? (
                    <span className="flex-none text-lounge-gold">
                      <Icon name="check" size={16} />
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="flex gap-1.5">
        <input
          value={noAmount ? "" : l.amount}
          disabled={noAmount}
          onChange={(e) => onChange({ amount: e.target.value })}
          inputMode="decimal"
          placeholder={noAmount ? "–" : "1½"}
          aria-label="Amount"
          className={`${inline} w-[72px] flex-none text-center tabular-nums disabled:opacity-50`}
        />
        <select value={l.unit} onChange={(e) => onChange({ unit: e.target.value as Unit })} aria-label="Measure" className={`${inline} min-w-0 flex-1`}>
          {UNIT_CHOICES.map(([u, label]) => (
            <option key={u} value={u}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={l.optional}
          onClick={() => onChange({ optional: !l.optional })}
          className={`h-12 w-[92px] flex-none rounded-[10px] border text-[14px] font-semibold ${
            l.optional ? "border-lounge-gold text-lounge-gold" : "border-lounge-line text-lounge-muted"
          }`}
        >
          Optional
        </button>
      </div>
      <input value={l.note} onChange={(e) => onChange({ note: e.target.value })} maxLength={40} placeholder="Note, e.g. or rye" aria-label="Note" className={field} />
      {isNew ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] text-lounge-amber">New to the bar: it&apos;s added as &ldquo;don&apos;t have&rdquo;.</p>
          <div className="flex gap-1.5">
            <select value={l.category} onChange={(e) => onChange({ category: e.target.value })} aria-label="Category" className={`${inline} min-w-0 flex-1`}>
              {CATEGORIES.map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
            <label className="flex w-[108px] flex-none items-center rounded-[10px] border border-lounge-line bg-lounge-bg pr-3 focus-within:border-lounge-gold">
              <input
                value={l.abv}
                onChange={(e) => onChange({ abv: e.target.value })}
                inputMode="decimal"
                placeholder="ABV"
                aria-label="ABV percent"
                className="h-12 min-w-0 flex-1 bg-transparent px-3 text-[16px] text-lounge-text outline-none placeholder:text-lounge-muted/70"
              />
              <span className="text-[15px] text-lounge-muted">%</span>
            </label>
          </div>
        </div>
      ) : null}
    </li>
  );
}
