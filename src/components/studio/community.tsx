"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowBigUp, Bookmark, Link2, MessageCircle, RefreshCw } from "lucide-react";
import type { StudioData } from "@/lib/db/queries/studio";
import { send, useCommand } from "./request";
const topics = ["General", "Algorithms", "Careers", "Study groups", "Showcase"];
const base = "/studio/community";
type Post = StudioData["feed"][number];
export function Community({ d }: { d: StudioData }) {
  const router = useRouter(),
    f = d.filters;
  const [body, write] = useState(""),
    [topic, pick] = useState(topics[0]),
    [target, setTarget] = useState<{ id: string; edit: boolean }>(),
    [draft, setDraft] = useState(""),
    [copied, copy] = useState(""),
    [expanded, expand] = useState<string[]>([]);
  const { error, busy, run } = useCommand();
  const [pending, start] = useTransition();
  const disabled = busy || pending;
  function url(changes: Record<string, string>) {
    return (
      base +
      "?" +
      new URLSearchParams({ q: f.q, tab: f.tab, topic: f.topic, sort: f.sort, ...changes })
    );
  }
  function act(data: object, after?: () => void) {
    void run(async () => {
      await send(data);
      start(() => {
        after?.();
        router.refresh();
      });
    });
  }
  const replies = new Map<string, Post[]>();
  const roots = d.feed.filter((p) => {
    if (!p.parent) return true;
    const group = replies.get(p.parent) ?? [];
    group.push(p);
    replies.set(p.parent, group);
    return false;
  });
  function item(p: Post) {
    const own = p.player === d.id,
      vote = d.votes.includes(p.id),
      saved = d.savedPosts.includes(p.id),
      reported = d.reports.includes(p.id),
      following = d.following.includes(p.player);
    const children = replies.get(p.id) ?? [],
      open = expanded.includes(p.id) || !!f.thread || !!f.q || f.tab === "Reported";
    const active = target?.id === p.id;
    function toggle(action: string, on: boolean) {
      act({ action, slug: action === "follow" ? p.player : p.id, on: !on });
    }
    function compose(edit: boolean) {
      setDraft(edit ? p.body : "");
      setTarget({ id: p.id, edit });
    }
    return (
      <article key={p.id} className={p.parent ? "discussion-reply" : "sz-box discussion"}>
        <header className="sz-row">
          <span className="discussion-avatar" aria-hidden>
            {p.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <b>
              {p.name}
              {own ? " (you)" : ""}
            </b>
            <br />
            <small>
              {p.topic} &middot;{" "}
              <time dateTime={p.date.toISOString()}>
                {p.date.toISOString().slice(0, 16).replace("T", " ")} UTC
              </time>
              {p.reports > 0 && " / " + p.reports + " reports"}
            </small>
          </div>
          {!own && (
            <button disabled={disabled} onClick={() => toggle("follow", following)}>
              {following ? "Unfollow" : "Follow"}
            </button>
          )}
        </header>
        <p>{p.body}</p>
        <div className="sz-row">
          <button
            aria-label={"Upvote " + p.votes}
            aria-pressed={vote}
            disabled={disabled}
            onClick={() => toggle("vote", vote)}
          >
            <ArrowBigUp size={17} />
            {p.votes}
          </button>
          {!p.parent && (
            <>
              <button aria-label="Reply" onClick={() => compose(false)}>
                <MessageCircle size={16} /> Reply ({children.length})
              </button>
              <button
                aria-pressed={saved}
                disabled={disabled}
                onClick={() => toggle("savePost", saved)}
              >
                <Bookmark size={15} />
                {saved ? "Saved" : "Save"}
              </button>
              <button
                onClick={() =>
                  run(async () => {
                    await navigator.clipboard.writeText(
                      location.origin + base + "?thread=" + p.id,
                    );
                    copy(p.id);
                  })
                }
              >
                <Link2 size={16} />
                {copied === p.id ? "Copied" : "Copy link"}
              </button>
            </>
          )}
          {own ? (
            <button onClick={() => compose(true)}>Edit</button>
          ) : (
            <button disabled={disabled} onClick={() => toggle("report", reported)}>
              {reported ? "Undo report" : "Report"}
            </button>
          )}
          {(own || d.admin) && (
            <button
              disabled={disabled}
              onClick={() => {
                if (
                  confirm(
                    p.parent ? "Remove this reply?" : "Remove this discussion and its replies?",
                  )
                )
                  act({ action: "remove", slug: p.id });
              }}
            >
              Remove
            </button>
          )}
        </div>
        {active && (
          <div>
            <textarea
              id="compose"
              aria-label={target.edit ? "Edit text" : "Your reply"}
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={2000}
              disabled={disabled}
            />
            <div className="sz-row">
              <button
                className="sz-primary"
                disabled={disabled || !draft.trim()}
                onClick={() =>
                  act(
                    target.edit
                      ? { action: "editPost", slug: p.id, body: draft }
                      : { action: "post", parent: p.id, topic: p.topic, body: draft },
                    () => {
                      setTarget(undefined);
                      expand([...expanded, p.id]);
                    },
                  )
                }
              >
                {target.edit ? "Save changes" : "Post reply"}
              </button>
              <button onClick={() => setTarget(undefined)}>Cancel</button>
            </div>
          </div>
        )}
        {children.length > 2 && !open && (
          <button onClick={() => expand([...expanded, p.id])}>
            Show all {children.length} replies
          </button>
        )}
        {(open ? children : children.slice(-2)).map(item)}
      </article>
    );
  }
  return (
    <div className="discussion-feed" aria-busy={pending}>
      {f.thread ? (
        <Link className="sz-link" href={base}>
          All discussions
        </Link>
      ) : (
        <>
          <section className="sz-box">
            <h2>Start a discussion</h2>
            <textarea
              aria-label="New discussion"
              placeholder="Share an approach or find a study partner."
              maxLength={2000}
              value={body}
              disabled={disabled}
              onChange={(e) => write(e.target.value)}
            />
            <div className="sz-row">
              <select
                aria-label="Post topic"
                value={topic}
                onChange={(e) => pick(e.target.value)}
              >
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <small>{body.length}/2000 &middot; Visible to Studio members</small>
              <button
                className="sz-primary"
                disabled={!body.trim() || disabled}
                onClick={() =>
                  act({ action: "post", body, topic }, () => {
                    write("");
                    router.push(base);
                  })
                }
              >
                Publish
              </button>
            </div>
          </section>
          <div className="sz-row">
            {["All", "Following", "Mine", "Saved", ...(d.admin ? ["Reported"] : [])].map(
              (tab) => (
                <button
                  key={tab}
                  aria-pressed={tab === f.tab}
                  onClick={() => start(() => router.push(url({ tab }), { scroll: false }))}
                >
                  {tab}
                </button>
              ),
            )}
            <button disabled={disabled} onClick={() => start(() => router.refresh())}>
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>
          <form
            key={JSON.stringify(f)}
            className="sz-row"
            onSubmit={(e) => {
              e.preventDefault();
              const q = String(new FormData(e.currentTarget).get("q") ?? "");
              start(() => router.push(url({ q }), { scroll: false }));
            }}
          >
            <input
              name="q"
              defaultValue={f.q}
              maxLength={100}
              placeholder="Search posts, replies or people"
              aria-label="Search community"
            />
            <button>Search</button>
            <select
              aria-label="Filter posts"
              value={f.topic}
              onChange={(e) => router.push(url({ topic: e.target.value }), { scroll: false })}
            >
              <option value="">All topics</option>
              {topics.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select
              aria-label="Sort discussions"
              value={f.sort}
              onChange={(e) => router.push(url({ sort: e.target.value }), { scroll: false })}
            >
              <option value="Active">Latest activity</option>
              <option>Newest</option>
              <option value="Top">Most upvoted</option>
            </select>
            <Link className="sz-link" href={base}>
              Reset
            </Link>
          </form>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {pending && <small role="status">Updating discussions...</small>}
      {roots.map(item)}
      {!roots.length && (
        <section className="sz-box">
          {f.thread
            ? "Discussion unavailable."
            : f.q || f.topic
              ? "No matching discussions. Try clearing the filters."
              : f.tab === "Saved"
                ? "Select Save on any discussion to find it here."
                : f.tab === "Following"
                  ? "Follow a member to see their discussions here."
                  : "No discussions here yet."}
        </section>
      )}
      {!f.thread && (f.more || f.page > 1) && (
        <div className="sz-row">
          {f.page > 1 && (
            <Link className="sz-link" href={url({ page: String(f.page - 1) })}>
              Previous
            </Link>
          )}{" "}
          Page {f.page}{" "}
          {f.more && (
            <Link className="sz-link" href={url({ page: String(f.page + 1) })}>
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
