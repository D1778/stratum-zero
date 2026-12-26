"use client";
import { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { type Profile, type Stats } from "@/lib/portfolio";
export function Share({ slug }: { slug: string }) {
  const [origin, set] = useState("");
  const [msg, notify] = useState("");
  useEffect(() => {
    queueMicrotask(() => set(location.origin));
  }, []);
  const url = origin + "/u/" + slug;
  return (
    <div className="pf-share">
      {slug && origin && (
        <>
          <QRCodeSVG value={url} marginSize={3} size={92} title="Portfolio QR code" />
          <a href={url} target="_blank" rel="noopener noreferrer">
            {url}
          </a>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                notify("Copied");
              } catch {
                notify("Select the link to copy it manually");
              }
            }}
          >
            Copy link
          </button>
          <span role="status">{msg}</span>
        </>
      )}
      <button onClick={() => window.print()}>Print / Save PDF</button>
    </div>
  );
}
export function Card({ p, stats }: { p: Profile; stats?: Stats }) {
  const github = "https://github.com/" + p.github;
  return (
    <article className="pf-card" data-theme={p.theme}>
      <div className="pf-mark">STRATUM ZERO &nbsp; / &nbsp; DEVELOPER</div>
      <div className="pf-id">
        <div>
          {p.photo && /^https:\/\//i.test(p.photo) ? (
            // Remote photos load directly so the server never fetches user-provided URLs.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photo} referrerPolicy="no-referrer" width="76" height="76" alt="" />
          ) : (
            p.name.slice(0, 1).toUpperCase()
          )}
        </div>
        <div>
          <h2>{p.name || "Your name"}</h2>
          <strong>{p.headline}</strong>
        </div>
      </div>
      {p.github && <a href={github}>github.com/{p.github} ↗</a>}
      {p.bio && <p>{p.bio}</p>}
      {p.skills && (
        <section>
          <h3>Toolkit</h3>
          {p.skills.split(",").map((s, i) => s.trim() && <span key={i}>{s.trim()}</span>)}
        </section>
      )}
      {p.projects.length > 0 && (
        <section>
          <h3>Selected projects</h3>
          {p.projects.map((x, i) => (
            <div className="pf-project" key={i}>
              <b>{x.title}</b>
              <p>{x.description}</p>
              {[x.repo, x.demo].map(
                (v, j) =>
                  /^https:\/\//i.test(v) && (
                    <a key={j} href={v} rel="noreferrer">
                      {j ? "Live demo" : "Repository"} ↗{" "}
                    </a>
                  ),
              )}
            </div>
          ))}
        </section>
      )}
      {(["experience", "education", "credentials"] as const).map(
        (k) =>
          p[k] && (
            <section key={k}>
              <h3>{k === "credentials" ? "Certificates & achievements" : k}</h3>
              <p>{p[k]}</p>
            </section>
          ),
      )}
      {p.activity && stats && (
        <section>
          <h3>Stratum Zero activity</h3>
          <b>
            {stats.solved} {stats.solved === 1 ? "problem" : "problems"} solved ·{" "}
            {stats.badges.length} {stats.badges.length === 1 ? "badge" : "badges"}
          </b>
          <p>Submissions · last 84 days</p>
          <div className="pf-grid">
            {stats.days.map((n, i) => (
              <i
                key={i}
                title={n + " submissions"}
                style={{ opacity: n ? Math.min(1, 0.4 + n * 0.15) : 0.12 }}
              />
            ))}
          </div>
          {stats.languages.map((x) => (
            <div key={x.name}>
              {x.name} · {x.count} solved <progress value={x.count} max={stats.solved} />
            </div>
          ))}
          {stats.badges.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </section>
      )}
    </article>
  );
}
