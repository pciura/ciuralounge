"use client";

import { useTransition } from "react";
import { Icon } from "@/components/icons";
import { requestThis, takeBackRequest } from "../actions";

/** "Request This Drink": the other person sees it at the top of Make Now. Tap again to take it back. */
export function RequestButton({
  recipeId,
  requested,
  othersNames,
  replaces,
}: {
  recipeId: number;
  requested: boolean;
  othersNames: string;
  /** My open request for another drink, which this one would replace. */
  replaces: string | null;
}) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={pending}
        aria-pressed={requested}
        onClick={() => start(() => (requested ? takeBackRequest() : requestThis(recipeId)))}
        className={`flex h-12 items-center justify-center gap-2 rounded-full text-[16px] font-bold disabled:opacity-60 ${
          requested ? "bg-lounge-rose text-lounge-bg" : "border border-lounge-rose text-lounge-rose"
        }`}
      >
        <Icon name="send" size={18} />
        {pending ? "One Moment…" : requested ? "Requested" : "Request This Drink"}
      </button>
      {requested ? <p className="text-center text-[13px] font-semibold text-lounge-gold italic">Don&apos;t forget to tip the bartender.</p> : null}
      <p className="text-center text-[13px] text-lounge-muted">
        {requested
          ? `${othersNames} sees it on Make Now. Tap to take it back.`
          : replaces
            ? `Replaces your request for the ${replaces}`
            : `${othersNames} sees it at the top of Make Now`}
      </p>
    </div>
  );
}
