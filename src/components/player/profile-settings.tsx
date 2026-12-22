"use client";
import { useRouter } from "next/navigation";
import { useState, useRef, type FormEvent } from "react";
import { Settings2, X } from "lucide-react";
import { levels } from "@/lib/game/levels";

export function ProfileSettings({
  name,
  level,
  sound,
}: {
  name: string;
  level: number;
  sound: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const displayName = String(data.get("name")).trim();
    if (!displayName) {
      setMessage("Enter a display name.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          selectedLevel: Number(data.get("level")),
          soundEnabled: data.has("sound"),
        }),
      });
      if (response.status === 401) {
        router.replace("/sign-in");
        return;
      }
      if (!response.ok) throw new Error();
      router.refresh();
      dialog.current?.close();
      setMessage("Profile saved.");
    } catch {
      setMessage("Could not save your settings. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className="button edit-player"
        onClick={() => {
          setMessage("");
          dialog.current?.querySelector("form")?.reset();
          dialog.current?.showModal();
        }}
      >
        <Settings2 size={17} />
        Edit profile
      </button>
      <span className="sr-only" role="status">
        {message}
      </span>
      <dialog
        ref={dialog}
        className="edit-dialog"
        aria-labelledby="edit-heading"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <form onSubmit={save}>
          <div className="player-line">
            <h2 id="edit-heading">Edit profile</h2>
            <button
              type="button"
              disabled={busy}
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <label>
            Display name
            <input
              name="name"
              required
              maxLength={50}
              defaultValue={name}
              autoComplete="nickname"
            />
          </label>
          <p>This name appears on the leaderboard.</p>
          <label>
            Preferred level
            <select defaultValue={level} name="level">
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} · {l.difficulty}
                </option>
              ))}
            </select>
          </label>
          <label className="sound-check">
            <input name="sound" type="checkbox" defaultChecked={sound} />
            Sound effects
          </label>
          {message && <p role="alert">{message}</p>}
          <button className="button primary" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </form>
      </dialog>
    </>
  );
}
