"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import type { KeyStatus } from "@/server/web-lookup";
import { clearWebKey, setWebKey } from "./actions";

/** Bartender only: the Claude key for Fill It In and Inspire Me. Pasted once, never shown again. */
export function WebKeyCard({ status }: { status: KeyStatus }) {
  const router = useRouter();
  const [editing, setEditing] = useState(!status.set);
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      setError(null);
      const res = await setWebKey(key);
      setKey("");
      if ("error" in res) setError(res.error);
      else {
        setEditing(false);
        router.refresh();
      }
    });

  return (
    <section className="flex flex-col gap-3 rounded-[14px] border border-lounge-line bg-lounge-surface p-4">
      <h2 className="eyebrow">Web Lookup Key</h2>
      <p className="text-[15px] leading-relaxed text-balance text-lounge-muted">
        Fill It In and Inspire Me use their own Claude key. It goes straight to our server and is never shown again.
      </p>
      {status.set && !editing ? (
        <div className="flex items-center gap-3">
          <span className="flex size-9 flex-none items-center justify-center rounded-full border border-lounge-mint text-lounge-mint">
            <Icon name="check" size={18} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[16px] font-semibold text-lounge-text">Key Set</span>
            <span className="truncate font-mono text-[13px] text-lounge-muted">sk-ant-…{status.last4}</span>
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex h-9 flex-none items-center rounded-full border border-lounge-gold px-3.5 text-[14px] font-semibold text-lounge-gold"
          >
            Replace
          </button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="sk-ant-…"
            aria-label="Paste the API key"
            className="h-12 w-full rounded-[12px] border border-lounge-line bg-lounge-bg px-3.5 font-mono text-[16px] text-lounge-text placeholder:text-lounge-muted focus:border-lounge-gold focus:outline-none"
          />
          <div className={`grid gap-2.5 ${status.set ? "grid-cols-2" : "grid-cols-1"}`}>
            {status.set ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setKey("");
                  setError(null);
                }}
                className="flex h-11 items-center justify-center rounded-full border border-lounge-line text-[15px] font-semibold text-lounge-muted"
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              disabled={pending || !key.trim()}
              className="flex h-11 items-center justify-center rounded-full bg-lounge-gold text-[15px] font-bold whitespace-nowrap text-lounge-bg disabled:opacity-50"
            >
              {pending ? "Checking…" : "Save Key"}
            </button>
          </div>
          {status.from === "app" && status.set ? (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await clearWebKey();
                  setEditing(false);
                  router.refresh();
                })
              }
              className="self-center text-[14px] text-lounge-muted underline underline-offset-4"
            >
              Remove the key
            </button>
          ) : null}
        </form>
      )}
      {error ? (
        <p role="alert" className="text-[14px] leading-snug text-balance text-lounge-amber">
          {error}
        </p>
      ) : null}
    </section>
  );
}
