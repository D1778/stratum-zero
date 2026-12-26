"use client";
import { useState } from "react";
import { type Profile, type Stats } from "@/lib/portfolio";
import { savePortfolio } from "./actions";
import { Card, Share } from "./card";
type Project = Profile["projects"][number];
export function Editor({
  seed,
  published,
  stats,
}: {
  seed: Profile;
  published: string;
  stats: Stats;
}) {
  const [p, set] = useState(seed),
    [slug, live] = useState(published),
    [message, say] = useState(""),
    [busy, wait] = useState(false),
    [repos, list] = useState<Project[]>([]);
  function edit(diff: Partial<Profile>) {
    set({ ...p, ...diff });
    say("Unsaved changes");
  }
  async function save(action: "save" | "publish" | "private") {
    wait(true);
    try {
      const result = await savePortfolio(action, p);
      if ("error" in result && result.error !== undefined) say(result.error);
      else {
        live("slug" in result ? result.slug : "");
        say(
          action === "private"
            ? "Public link disabled. Save any pending edits separately."
            : action === "save"
              ? "Draft saved."
              : "Published. Anyone with the link can view this version.",
        );
      }
    } catch {
      say("Could not save. Please retry.");
    } finally {
      wait(false);
    }
  }
  async function github() {
    wait(true);
    list([]);
    try {
      const res = await fetch(
        "https://api.github.com/users/" +
          encodeURIComponent(p.github) +
          "/repos?sort=updated&per_page=30",
        { credentials: "omit" },
      );
      if (!res.ok) throw Error();
      const data: { name: string; description: string | null; html_url: string }[] =
        await res.json();
      list(
        data.map((x) => ({
          title: x.name.slice(0, 90),
          description: (x.description || "").slice(0, 500),
          repo: x.html_url,
          demo: "",
        })),
      );
      say(data.length ? "Choose a public repository to add." : "No public repositories found.");
    } catch {
      say("GitHub unavailable. Check your username or add a project manually.");
    } finally {
      wait(false);
    }
  }
  function field(
    k: keyof Omit<Profile, "projects" | "theme" | "activity">,
    label: string,
    max: number,
    multi = false,
  ) {
    const props = {
      value: p[k],
      maxLength: max,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (k === "github") list([]);
        edit({ [k]: e.target.value });
      },
    };
    return (
      <label>
        {label}
        {multi ? <textarea rows={4} {...props} /> : <input {...props} />}
      </label>
    );
  }
  return (
    <div className="pf-layout">
      <fieldset disabled={busy} className="pf-form">
        <strong>{slug ? "Published · /u/" + slug : "Private draft"}</strong>
        <p>
          Only Publish updates your public page. Review all details first. Changing a published
          handle releases the old link.
        </p>
        {field("name", "Display name", 80)}
        {field("handle", "Public handle · /u/your-name", 30)}
        {field("headline", "Professional headline", 120)}
        <label>
          Template
          <select
            value={p.theme}
            onChange={(e) => edit({ theme: e.target.value as Profile["theme"] })}
          >
            <option>Midnight</option>
            <option>Paper</option>
          </select>
        </label>
        <details open>
          <summary>About & skills</summary>
          {field("bio", "Bio", 800, true)}
          {field("photo", "Photo URL · HTTPS", 400)}
          {field("skills", "Skills separated by commas", 350)}
          <label>
            <input
              type="checkbox"
              checked={p.activity}
              onChange={(e) => edit({ activity: e.target.checked })}
            />{" "}
            Include live coding activity, languages and badges
          </label>
        </details>
        <details>
          <summary>Projects · {p.projects.length}/8</summary>
          {field("github", "GitHub username", 39)}
          <button disabled={!/^[a-z0-9-]{1,39}$/i.test(p.github)} onClick={github}>
            Find public repositories
          </button>
          {repos.length > 0 && (
            <select
              aria-label="Import repository"
              disabled={p.projects.length >= 8}
              value=""
              onChange={(e) => {
                if (e.target.value)
                  edit({ projects: [...p.projects, repos[Number(e.target.value)]] });
              }}
            >
              <option value="">Select a repository</option>
              {repos.map((r, i) => (
                <option key={i} value={i} disabled={p.projects.some((x) => x.repo === r.repo)}>
                  {r.title}
                </option>
              ))}
            </select>
          )}
          {p.projects.map((project, i) => (
            <div className="pf-project" key={i}>
              {(["title", "description", "repo", "demo"] as const).map((k) => (
                <label key={k}>
                  {
                    {
                      title: "Project title",
                      description: "Description",
                      repo: "Repository URL",
                      demo: "Demo URL",
                    }[k]
                  }
                  <input
                    value={project[k]}
                    maxLength={k === "title" ? 90 : k === "description" ? 500 : 400}
                    onChange={(e) =>
                      edit({
                        projects: p.projects.map((x, j) =>
                          i === j ? { ...x, [k]: e.target.value } : x,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <button onClick={() => edit({ projects: p.projects.filter((_, j) => i !== j) })}>
                Remove project
              </button>
            </div>
          ))}
          <button
            disabled={p.projects.length >= 8}
            onClick={() =>
              edit({
                projects: [...p.projects, { title: "", description: "", repo: "", demo: "" }],
              })
            }
          >
            + Add project
          </button>
        </details>
        <details>
          <summary>Experience & education</summary>
          {field("experience", "Experience", 1500, true)}
          {field("education", "Education", 800, true)}
          {field("credentials", "Certificates & achievements", 800, true)}
        </details>
        <div className="pf-actions">
          <div role="status">{busy ? "Working…" : message}</div>
          <button onClick={() => save("save")}>Save draft</button>
          <button className="pf-primary" onClick={() => save("publish")}>
            {slug ? "Publish updates" : "Publish"}
          </button>
          {slug && <button onClick={() => save("private")}>Make private</button>}
        </div>
      </fieldset>
      <div>
        <div className="pf-preview">Live preview · PDF uses this draft</div>
        <Card p={p} stats={stats} />
        <Share key={slug} slug={slug} />
      </div>
    </div>
  );
}
