"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { Ornament } from "@/components/page-header";
import { PhotoViewer } from "@/components/photo-viewer";
import { photoSrc, shrinkPhoto, uploadStoryPhoto } from "@/lib/photo-upload";
import { STORY_ASPECT, storyParts, type Story, type StoryPhoto, type StoryStage } from "@/lib/story-text";
import { PhotoCrop } from "@/components/photo-crop";
import { Sheet } from "./add-by-photo";
import { field } from "./add-bottle";
import { arrangeStoryPhotos, deleteStoryPhoto, frameStoryPhoto, moveStoryPhoto, saveStoryForm } from "./story-actions";

const pill =
  "flex h-10 flex-none items-center gap-1.5 rounded-full border border-lounge-line px-4 text-[14px] font-semibold text-lounge-text disabled:opacity-50";

const LABEL: Record<StoryStage, string> = { progress: "In the Workshop", finished: "The Finished Bar" };

/** Story text with its [links](http://…) as real links. */
function Text({ text }: { text: string }) {
  return storyParts(text).map((p, i) =>
    p.href ? (
      <a key={i} href={p.href} target="_blank" rel="noreferrer" className="font-semibold text-lounge-gold underline decoration-lounge-gold/50 underline-offset-2">
        {p.text}
      </a>
    ) : (
      <span key={i}>{p.text}</span>
    ),
  );
}

/**
 * "Our Story": photos of building the bar and the finished bar (swipe through them), the story,
 * a line about Paul, the fun fact, and Edit. Short enough for one phone screen.
 */
export function OurStory({
  story,
  photos,
  max,
  canArrange = false,
}: {
  story: Story;
  photos: StoryPhoto[];
  max: { body: number; about: number; fact: number; ps: number };
  /** The bartender can change the order and framing of the photos. */
  canArrange?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [arranging, setArranging] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const ordered = photos;
  const open = ordered.find((p) => p.id === viewing) ?? null;

  return (
    <>
      <Carousel photos={ordered} onOpen={setViewing} onArrange={canArrange && photos.length ? () => setArranging(true) : null} />
      {arranging ? <ArrangePhotos photos={photos} onClose={() => setArranging(false)} /> : null}
      <section
        aria-label="Our story"
        className="flex flex-col gap-2.5 rounded-[14px] border border-lounge-gold bg-lounge-surface px-4 pt-3.5 pb-4 shadow-[inset_0_0_0_4px_var(--color-lounge-surface),inset_0_0_0_5px_var(--color-lounge-line)]"
      >
        <div className="flex flex-col items-center gap-1.5">
          <Ornament />
          <h2 className="font-display text-[20px] font-semibold tracking-[0.08em] text-lounge-text">Our Story</h2>
        </div>
        {[...story.body.split("\n\n"), ...(story.about ? story.about.split("\n\n") : [])].map((p, i) => (
          <p key={i} className="text-[15px] leading-relaxed text-pretty text-lounge-text/90">
            <Text text={p} />
          </p>
        ))}
        {story.fact ? (
          <div className="flex flex-col gap-1 rounded-[10px] border border-lounge-line bg-lounge-bg px-3.5 py-3">
            <span className="eyebrow flex items-center gap-1.5">
              <Icon name="wine" size={16} />
              Fun Fact
            </span>
            <p className="text-[14px] leading-snug text-lounge-muted italic">
              <Text text={story.fact} />
            </p>
          </div>
        ) : null}
        {story.ps ? (
          <p className="text-center text-[14px] leading-snug text-balance text-lounge-gold italic">
            <span className="font-semibold not-italic">P.S.</span> <Text text={story.ps} />
          </p>
        ) : null}
        <button type="button" onClick={() => setEditing(true)} className={`${pill} mt-0.5 self-center`}>
          Edit Story
        </button>
      </section>

      {editing ? <EditStory story={story} max={max} onClose={() => setEditing(false)} /> : null}
      {open ? <StoryViewer photo={open} list={ordered} onGo={setViewing} onClose={() => setViewing(null)} /> : null}
    </>
  );
}

/** Swipe through the photos; the last card adds more. */
function Carousel({ photos, onOpen, onArrange }: { photos: StoryPhoto[]; onOpen: (id: number) => void; onArrange: (() => void) | null }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<StoryStage>("progress");
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const count = photos.length + 1;

  const pick = (s: StoryStage) => {
    setStage(s);
    setChoosing(false);
    input.current?.click();
  };
  const onFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []).slice(0, 12);
    if (input.current) input.current.value = "";
    if (!files.length) return;
    setError(null);
    try {
      for (const [i, f] of files.entries()) {
        setBusy(files.length > 1 ? `Adding ${i + 1} of ${files.length}…` : "Adding…");
        await uploadStoryPhoto(await shrinkPhoto(f), stage);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(null);
      router.refresh();
    }
  };
  const onScroll = () => {
    const el = strip.current;
    if (el) setAt(Math.round(el.scrollLeft / el.clientWidth));
  };

  const add = (
    <button
      type="button"
      onClick={() => setChoosing(true)}
      disabled={!!busy}
      className={`flex size-full flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-lounge-line bg-lounge-surface text-lounge-muted ${busy ? "animate-pulse" : ""}`}
    >
      <Icon name="camera" size={28} />
      <span className="text-[15px] font-semibold text-lounge-text">{busy ?? "Add Photos"}</span>
      {photos.length ? null : <span className="text-[13px]">Building the bar, and the bar today</span>}
    </button>
  );

  return (
    <section aria-label="Photos of the bar" className="flex flex-col gap-2">
      {photos.length ? (
        <>
          <div ref={strip} onScroll={onScroll} className="flex aspect-[16/9] snap-x snap-mandatory overflow-x-auto rounded-[14px] [scrollbar-width:none]">
            {photos.map((p) => (
              <button key={p.id} type="button" onClick={() => onOpen(p.id)} aria-label={`Open photo: ${LABEL[p.stage]}`} className="relative size-full flex-none snap-center bg-lounge-bg">
                <StoryImage photo={p} />
                <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/65 px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap text-lounge-text">
                  {LABEL[p.stage]}
                </span>
              </button>
            ))}
            <div className="size-full flex-none snap-center">{add}</div>
          </div>
          <div className="flex justify-center gap-1.5" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className={`size-1.5 rounded-full ${i === at ? "bg-lounge-gold" : "bg-lounge-line"}`} />
            ))}
          </div>
          {onArrange ? (
            <button type="button" onClick={onArrange} className={`${pill} self-center`}>
              <Icon name="crop" size={18} />
              Arrange and Frame
            </button>
          ) : null}
        </>
      ) : (
        <div className="h-[132px]">{add}</div>
      )}
      {error ? <p className="text-[14px] text-lounge-danger">{error}</p> : null}
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      {choosing ? (
        <Sheet title="Add Photos" onClose={() => setChoosing(false)}>
          <p className="text-[15px] text-lounge-muted">Which part of the story? You can pick several photos at once.</p>
          <button type="button" onClick={() => pick("progress")} className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg">
            Building the Bar
          </button>
          <button type="button" onClick={() => pick("finished")} className="h-12 rounded-full border border-lounge-gold text-[16px] font-bold text-lounge-gold">
            The Finished Bar
          </button>
        </Sheet>
      ) : null}
    </section>
  );
}

function StoryViewer({
  photo,
  list,
  onGo,
  onClose,
}: {
  photo: StoryPhoto;
  list: StoryPhoto[];
  onGo: (id: number) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sure, setSure] = useState(false);
  const at = list.findIndex((p) => p.id === photo.id);
  const go = (step: number) => {
    setSure(false);
    const next = list[(at + step + list.length) % list.length];
    if (next) onGo(next.id);
  };
  const other = photo.stage === "progress" ? "finished" : "progress";
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      await fn();
      onClose();
      router.refresh();
    });

  return (
    <PhotoViewer
      src={photoSrc(photo.photo, "full")}
      alt={LABEL[photo.stage]}
      caption={`${LABEL[photo.stage]} · ${at + 1} of ${list.length}`}
      onClose={onClose}
      onPrev={list.length > 1 ? () => go(-1) : undefined}
      onNext={list.length > 1 ? () => go(1) : undefined}
      actions={
        <>
          {list.length > 1 ? (
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${pill} px-2.5`}>
              <Icon name="back" size={18} />
            </button>
          ) : null}
          <button type="button" disabled={pending} onClick={() => run(() => moveStoryPhoto(photo.id, other))} className={pill}>
            {other === "finished" ? "Move to Finished" : "Move to Workshop"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => (sure ? run(() => deleteStoryPhoto(photo.id)) : setSure(true))}
            aria-label={sure ? "Tap again to remove" : "Remove photo"}
            className={`${pill} ${sure ? "border-lounge-danger text-lounge-danger" : "px-3"}`}
          >
            <Icon name="trash" size={18} />
            {sure ? "Remove?" : null}
          </button>
          {list.length > 1 ? (
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${pill} px-2.5`}>
              <Icon name="next" size={18} />
            </button>
          ) : null}
        </>
      }
    />
  );
}

function EditStory({ story, max, onClose }: { story: Story; max: { body: number; about: number; fact: number; ps: number }; onClose: () => void }) {
  const router = useRouter();
  const [body, setBody] = useState(story.body);
  const [about, setAbout] = useState(story.about);
  const [fact, setFact] = useState(story.fact);
  const [ps, setPs] = useState(story.ps);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      const res = await saveStoryForm(body, about, fact, ps);
      if (res.error) return setError(res.error);
      onClose();
      router.refresh();
    });

  return (
    <Sheet title="Edit Our Story" onClose={onClose}>
      <label className="flex flex-col gap-1.5">
        <span className="flex justify-between text-[13px] font-semibold text-lounge-muted">
          The story <span className="font-normal">{body.length}/{max.body}</span>
        </span>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={max.body} className={`${field} h-auto py-2.5 leading-snug`} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="flex justify-between text-[13px] font-semibold text-lounge-muted">
          About Paul (optional) <span className="font-normal">{about.length}/{max.about}</span>
        </span>
        <textarea value={about} onChange={(e) => setAbout(e.target.value)} rows={4} maxLength={max.about} className={`${field} h-auto py-2.5 leading-snug`} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="flex justify-between text-[13px] font-semibold text-lounge-muted">
          Fun fact (optional) <span className="font-normal">{fact.length}/{max.fact}</span>
        </span>
        <textarea value={fact} onChange={(e) => setFact(e.target.value)} rows={3} maxLength={max.fact} className={`${field} h-auto py-2.5 leading-snug`} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="flex justify-between text-[13px] font-semibold text-lounge-muted">
          P.S. (optional) <span className="font-normal">{ps.length}/{max.ps}</span>
        </span>
        <input value={ps} onChange={(e) => setPs(e.target.value)} maxLength={max.ps} className={field} />
      </label>
      <p className="text-[13px] text-lounge-muted">A link looks like [DJ by night](http://djpaul.local). Keep it short enough to fit one screen.</p>
      {error ? <p className="text-[14px] text-lounge-danger">{error}</p> : null}
      <button type="button" onClick={save} disabled={pending} className="h-12 rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg disabled:opacity-60">
        {pending ? "Saving…" : "Save"}
      </button>
    </Sheet>
  );
}

/** One photo in the carousel's 16:9 frame, as the bartender framed it (the photo file itself is untouched). */
export function StoryImage({ photo }: { photo: StoryPhoto }) {
  const src = photoSrc(photo.photo, "full");
  const f = photo.framing;
  if (f && "whole" in f)
    return (
      <span className="absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP, blurred to fill the sides */}
        <img src={src} alt="" loading="lazy" aria-hidden="true" className="absolute inset-0 size-full scale-110 object-cover opacity-45 blur-xl" />
        {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP */}
        <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" />
      </span>
    );
  if (f)
    return (
      <span className="absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- resized WebP, framed by the bartender */}
        <img
          src={src}
          alt=""
          loading="lazy"
          className="absolute max-w-none"
          style={{ width: `${100 / f.w}%`, height: `${100 / f.h}%`, left: `${(-f.x / f.w) * 100}%`, top: `${(-f.y / f.h) * 100}%` }}
        />
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element -- resized WebP
  return <img src={src} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />;
}

/** Bartender only: put the photos in order (arrows) and frame each one for the 16:9 carousel. */
function ArrangePhotos({ photos, onClose }: { photos: StoryPhoto[]; onClose: () => void }) {
  const router = useRouter();
  const [list, setList] = useState(photos);
  const [framing, setFraming] = useState<StoryPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const move = (i: number, by: -1 | 1) => {
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setList(next);
    setError(null);
    start(async () => {
      try {
        await arrangeStoryPhotos(next.map((p) => p.id));
        router.refresh();
      } catch {
        setError("That didn't save. Close and try again.");
      }
    });
  };
  const frame = (p: StoryPhoto, value: string) =>
    start(async () => {
      try {
        await frameStoryPhoto(p.id, value);
        const parsed = value ? (JSON.parse(value) as StoryPhoto["framing"]) : null;
        setList((l) => l.map((x) => (x.id === p.id ? { ...x, framing: parsed } : x)));
        setFraming(null);
        router.refresh();
      } catch {
        setError("That didn't save. Try again.");
      }
    });

  const arrow = "flex size-10 flex-none items-center justify-center rounded-full border border-lounge-line text-lounge-text disabled:opacity-30";
  return (
    <>
      <Sheet title="Arrange and Frame" onClose={onClose}>
        <p className="text-[15px] text-lounge-muted">Use the arrows to change the order. Frame a photo to choose what shows, or show the whole photo.</p>
        <ol className="flex flex-col gap-2.5">
          {list.map((p, i) => (
            <li key={p.id} className="flex items-center gap-2.5">
              <span className="relative aspect-[16/9] w-[88px] flex-none overflow-hidden rounded-[8px] bg-lounge-bg">
                <StoryImage photo={p} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14px] font-semibold text-lounge-text">{i + 1}</span>
                <span className="truncate text-[13px] text-lounge-muted">{p.stage === "progress" ? "Workshop" : "Finished"}</span>
              </span>
              <button type="button" onClick={() => setFraming(p)} disabled={pending} aria-label={`Frame photo ${i + 1}`} className={arrow}>
                <Icon name="crop" size={18} />
              </button>
              <button type="button" onClick={() => move(i, -1)} disabled={pending || i === 0} aria-label={`Move photo ${i + 1} earlier`} className={arrow}>
                <span className="rotate-90">
                  <Icon name="back" size={18} />
                </span>
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={pending || i === list.length - 1} aria-label={`Move photo ${i + 1} later`} className={arrow}>
                <span className="rotate-90">
                  <Icon name="next" size={18} />
                </span>
              </button>
            </li>
          ))}
        </ol>
        {error ? <p className="text-[14px] text-lounge-amber">{error}</p> : null}
        <button type="button" onClick={onClose} className="h-12 flex-none rounded-full bg-lounge-gold text-[16px] font-bold text-lounge-bg">
          Done
        </button>
      </Sheet>
      {framing ? (
        <PhotoCrop
          src={photoSrc(framing.photo, "full")}
          aspect={STORY_ASPECT}
          initial={framing.framing && !("whole" in framing.framing) ? framing.framing : null}
          busy={pending}
          error={error}
          onCancel={() => setFraming(null)}
          onDone={(crop) => frame(framing, JSON.stringify(crop))}
          onWhole={() => frame(framing, JSON.stringify({ whole: true }))}
        />
      ) : null}
    </>
  );
}
