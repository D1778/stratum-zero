"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChessBoard, Carrom, type Cable } from "./boards";
import { signal, boardRoom } from "@/app/studio/board-actions";
const games = {
  football: "Five goals",
  paddle: "Table tennis",
  chess: "Chess",
  carrom: "Carrom",
};
type Game = keyof typeof games;
const bound = (v: number, max: number, min = 0) => Math.max(min, Math.min(max, v));
function Field({ football, wire }: { football: boolean; wire?: Cable }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [notice, set] = useState("First to five");
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d")!;
    const keys = new Set<string>(),
      colors = ["#52ffcf", "#c392ff"],
      scores = [0, 0],
      touch = new Map<number, number>();
    const team = [
      { x: 120, y: 200 },
      { x: 600, y: 200 },
      { x: 210, y: 105 },
      { x: 510, y: 295 },
    ];
    const b = { x: 360, y: 200, u: 0, v: 0 };
    let raf = 0,
      time = performance.now(),
      last = 0,
      finished = false,
      ready = !wire,
      serve = time + 1200;
    const fire = [false, false],
      pass = [false, false],
      targets = [false, false];
    function key(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if (
        ![
          "a",
          "s",
          "d",
          "w",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          " ",
          "enter",
          "q",
          "/",
        ].includes(k) ||
        e.target instanceof HTMLInputElement
      )
        return;
      e.preventDefault();
      if (e.type === "keydown") keys.add(k);
      else keys.delete(k);
    }
    function point(e: PointerEvent) {
      const rect = el.getBoundingClientRect(),
        x = ((e.clientX - rect.left) * 720) / rect.width,
        y = ((e.clientY - rect.top) * 400) / rect.height;
      if (e.type === "pointerdown") {
        touch.set(e.pointerId, wire?.seat ?? Number(x > 360));
        el.setPointerCapture(e.pointerId);
      }
      const i = touch.get(e.pointerId);
      if (i === undefined) return;
      if (e.type === "pointerup" || e.type === "pointercancel") {
        touch.delete(e.pointerId);
        fire[i] = true;
        targets[i] = false;
        return;
      }
      targets[i] = true;
      team[i].x = bound(x, 700, 20);
      team[i].y = bound(y, 380, 20);
    }
    function reset(dir: number) {
      Object.assign(b, { x: 360, y: 200, u: football ? 0 : dir * 300, v: football ? 0 : 120 });
      serve = performance.now() + 850;
      team.forEach((p, i) => {
        p.x = [120, 600, 210, 510][i];
        p.y = [200, 200, 105, 295][i];
      });
    }
    reset(1);
    if (wire)
      wire.receive = (data) => {
        if (wire.seat === 0 && data.length === 4) {
          Object.assign(team[1], { x: bound(data[0], 700, 20), y: bound(data[1], 380, 20) });
          fire[1] ||= !!data[2];
          pass[1] ||= !!data[3];
          ready = true;
        }
        if (wire.seat === 1 && data.length === 12) {
          b.x = data[0];
          b.y = data[1];
          scores[0] = data[2];
          scores[1] = data[3];
          team.forEach((p, i) => {
            if (i !== 1) Object.assign(p, { x: data[4 + i * 2], y: data[5 + i * 2] });
          });
          ready = true;
        }
      };
    function circle(x: number, y: number, r: number, color: string) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function tick(now: number) {
      const dt = bound((now - time) / 1000, 0.025);
      time = now;
      for (let i = 0; i < 2; i++) {
        if (wire && i !== wire.seat) continue;
        const [up, down, left, right, shoot, assist] = i
          ? ["arrowup", "arrowdown", "arrowleft", "arrowright", "enter", "/"]
          : ["w", "s", "a", "d", " ", "q"];
        const p = team[i],
          held = (k: string) => Number(keys.has(k));
        if (!targets[i]) {
          p.x = bound(p.x + dt * 250 * (held(right) - held(left)), 700, 20);
          p.y = bound(p.y + dt * 250 * (held(down) - held(up)), 380, 20);
        }
        fire[i] ||= keys.has(shoot);
        pass[i] ||= keys.has(assist);
      }
      if (ready && !finished && wire?.seat !== 1 && now > serve) {
        b.x += b.u * dt;
        b.y += b.v * dt;
        if (b.y < 9 || b.y > 391) {
          b.y = bound(b.y, 391, 9);
          b.v *= -1;
        }
        if (football) {
          b.u *= Math.exp(-1.25 * dt);
          b.v *= Math.exp(-1.25 * dt);
          team.forEach((p, j) => {
            const i = j % 2,
              dx = b.x - p.x,
              dy = b.y - p.y,
              r = Math.hypot(dx, dy);
            if (r > 29) return;
            const mate = team[i + 2],
              assist = pass[i] && j < 2;
            const angle = assist
              ? Math.atan2(mate.y - b.y, mate.x - b.x)
              : fire[i] || j > 1
                ? Math.atan2(200 - b.y, (i ? 0 : 720) - b.x)
                : Math.atan2(dy, dx);
            const speed = assist ? 720 : fire[i] || j > 1 ? 930 : 175;
            b.u = Math.cos(angle) * speed;
            b.v = Math.sin(angle) * speed;
            b.x = p.x + Math.cos(angle) * 30;
            b.y = p.y + Math.sin(angle) * 30;
          });
          if ((b.x < 8 || b.x > 712) && Math.abs(b.y - 200) > 69) {
            b.x = bound(b.x, 712, 8);
            b.u *= -1;
          }
        } else
          for (let i = 0; i < 2; i++) {
            const delta = b.y - team[i].y;
            if (
              (i ? b.x >= 680 && b.x <= 700 && b.u > 0 : b.x <= 40 && b.x >= 20 && b.u < 0) &&
              Math.abs(delta) < 52
            ) {
              b.u = (i ? -1 : 1) * Math.min(750, Math.abs(b.u) * 1.08);
              b.v = delta * 7;
            }
          }
        if (b.x <= 0 || b.x >= 720) {
          const i = b.x <= 0 ? 1 : 0;
          scores[i]++;
          reset(i ? 1 : -1);
        }
      }
      if (wire && (now - last > 33 || Math.max(...scores) >= 5)) {
        last = now;
        wire.send(
          wire.seat
            ? [team[1].x, team[1].y, +fire[1], +pass[1]]
            : [b.x, b.y, ...scores, ...team.flatMap((p) => [p.x, p.y])],
        );
        fire[1] = pass[1] = false;
      }
      fire[0] = pass[0] = false;
      if (!wire) fire[1] = pass[1] = false;
      ctx.fillStyle = football ? "#064b45" : "#113a73";
      ctx.fillRect(0, 0, 720, 400);
      for (let x = 0; x < 720; x += 120) {
        ctx.fillStyle = "#ffffff07";
        ctx.fillRect(x, 0, 60, 400);
      }
      ctx.strokeStyle = "#ffffff70";
      ctx.lineWidth = 2;
      ctx.strokeRect(5, 5, 710, 390);
      ctx.fillStyle = "#ffffff80";
      ctx.fillRect(359, 0, 3, 400);
      if (football) {
        ctx.beginPath();
        ctx.arc(360, 200, 62, 0, Math.PI * 2);
        ctx.stroke();
      }
      team.forEach((p, i) => {
        if (!football && i >= 2) return;
        ctx.fillStyle = colors[i % 2];
        if (!football) ctx.fillRect(i ? 688 : 22, bound(p.y, 355, 45) - 45, 10, 90);
        else {
          if (i < 2) {
            ctx.strokeRect(i ? 620 : 5, 90, 95, 220);
            ctx.fillRect(i ? 710 : 0, 130, 10, 140);
          }
          circle(p.x, p.y + 4, 20, "#01142780");
          circle(p.x, p.y, 19, colors[i % 2]);
          circle(p.x, p.y, 14, "#0b1835");
          ctx.fillStyle = "white";
          ctx.font = "bold 14px monospace";
          ctx.textAlign = "center";
          ctx.fillText(i < 2 ? "9" : "7", p.x, p.y + 5);
        }
      });
      circle(b.x, b.y + 3, 9, "#0005");
      circle(b.x, b.y, 9, "#fff");
      circle(b.x, b.y, 4, football ? "#14244b" : "#ffa400");
      ctx.fillStyle = "#030714bd";
      ctx.fillRect(291, 10, 138, 40);
      ctx.fillStyle = "white";
      ctx.font = "bold 23px monospace";
      ctx.textAlign = "center";
      ctx.fillText(scores.join(" : "), 360, 38);
      if (Math.max(...scores) >= 5) {
        finished = true;
        set((scores[0] > scores[1] ? "Mint" : "Violet") + " wins " + scores.join("–"));
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    function clear() {
      keys.clear();
    }
    window.addEventListener("blur", clear);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
    events.forEach((k) => el.addEventListener(k, point));
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      events.forEach((k) => el.removeEventListener(k, point));
      if (wire) wire.receive = null;
    };
  }, [football, wire]);
  return (
    <>
      <h3 role="status">{notice}</h3>
      <canvas
        className="v3-field"
        width="720"
        height="400"
        ref={canvas}
        aria-label={games[football ? "football" : "paddle"]}
      />
      <p>
        Mint · WASD {football && " / Space shoots / Q passes"} · Violet · arrows{" "}
        {football && " / Enter shoots / slash passes"}. Drag to move
        {football ? " and release to shoot. Pass to number 7 for a first-time shot." : "."}
      </p>
    </>
  );
}
export default function Courts() {
  const [game, pick] = useState<Game>("football"),
    [wire, link] = useState<Cable>(),
    [code, type] = useState(""),
    [notice, set] = useState(""),
    [live, play] = useState(false),
    [busy, wait] = useState(false);
  const cancel = useRef<(() => void) | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  useEffect(
    () => () => {
      cancel.current?.();
      pc.current?.close();
      pc.current = null;
    },
    [],
  );
  function stop() {
    cancel.current?.();
    cancel.current = null;
    const old = pc.current;
    pc.current = null;
    old?.close();
    wait(false);
    link(undefined);
    play(false);
    type("");
    set("");
  }
  async function connect(host: boolean) {
    wait(true);
    set("Connecting…");
    try {
      if (game === "chess" || game === "carrom") {
        let ended = false,
          room = "",
          joined = false;
        let timer = 0,
          pending: number[] | undefined;
        const cable: Cable = {
          seat: host ? 0 : 1,
          receive: null,
          send: (v) => {
            pending = v;
          },
        };
        cancel.current = () => {
          ended = true;
          clearTimeout(timer);
          if (room) void boardRoom({ game, code: room, leave: true }).catch(() => {});
        };
        const first = await boardRoom({ game, code: host ? undefined : code, join: !host });
        if (ended) return;
        if (!first) throw Error();
        room = first.code;
        type(room);
        set("Share this code with the other player. This room lasts one hour.");
        async function sync() {
          if (ended) return;
          try {
            const sent = pending;
            const data = await boardRoom({
              game: game as "chess" | "carrom",
              code: room,
              move: sent as [number, number, number, number] | undefined,
            });
            if (ended) return;
            if (!data) {
              stop();
              set("Room closed or expired.");
              return;
            }
            if (sent === pending) pending = undefined;
            if (data.paired && !joined) {
              joined = true;
              link(cable);
              wait(false);
              play(true);
              set(host ? "You are white / mint" : "You are black / violet");
            }
            if (data.last && data.last[0] % 2 !== cable.seat && cable.receive)
              cable.receive(data.last);
            if (data.done && cable.receive && game === "chess") return;
          } catch {
            if (!ended) set("Connection interrupted. Retrying…");
          }
          if (!ended) timer = window.setTimeout(sync, 1350);
        }
        await sync();
        return;
      }
      const peer = new RTCPeerConnection({
        iceServers: process.env.NEXT_PUBLIC_STUN_URL
          ? [{ urls: process.env.NEXT_PUBLIC_STUN_URL }]
          : [],
      });
      pc.current = peer;
      function attach(ch: RTCDataChannel) {
        const cable: Cable = {
          seat: host ? 0 : 1,
          receive: null,
          send: (v) => {
            if (ch.readyState === "open" && ch.bufferedAmount < 64000)
              ch.send(JSON.stringify(v));
          },
        };
        ch.onmessage = (e) => {
          if (typeof e.data !== "string" || e.data.length > 500) return;
          try {
            const a = JSON.parse(e.data);
            if (Array.isArray(a) && a.every(Number.isFinite)) cable.receive?.(a);
          } catch {}
        };
        ch.onopen = () => {
          if (pc.current !== peer) return;
          link(cable);
          play(true);
          wait(false);
          set(host ? "You are mint / white" : "You are violet / black");
        };
        ch.onclose = () => {
          if (pc.current === peer) {
            stop();
            set("Opponent disconnected.");
          }
        };
      }
      peer.ondatachannel = (e) => attach(e.channel);
      if (host) attach(peer.createDataChannel("match"));
      else {
        const offer = await signal({ code, game });
        if (!offer?.sdp) throw Error();
        await peer.setRemoteDescription({ type: "offer", sdp: offer.sdp });
      }
      await peer.setLocalDescription(
        host ? await peer.createOffer() : await peer.createAnswer(),
      );
      if (peer.iceGatheringState !== "complete")
        await new Promise<void>((resolve) => {
          peer.onicegatheringstatechange = () => {
            if (peer.iceGatheringState === "complete") resolve();
          };
          setTimeout(resolve, 4000);
        });
      if (pc.current !== peer) return;
      const response = await signal({
        game,
        code: host ? undefined : code,
        description: peer.localDescription!.sdp,
      });
      if (!response) throw Error();
      if (host) {
        if (pc.current !== peer) return;
        type(response.code);
        set("Share this code with a friend. Waiting for a connection…");
        for (let i = 0; i < 80; i++) {
          await new Promise((r) => setTimeout(r, 1800));
          if (pc.current !== peer) return;
          const answer = await signal({ game, code: response.code });
          if (answer?.sdp) {
            await peer.setRemoteDescription({ type: "answer", sdp: answer.sdp });
            await signal({ game, code: response.code, close: true });
            break;
          }
        }
      }
      await new Promise((r) => setTimeout(r, 14000));
      if (pc.current === peer && peer.connectionState !== "connected") throw Error();
    } catch {
      stop();
      set("Could not connect. Check the game and code or use the same Wi-Fi.");
    }
  }
  return (
    <>
      <section className="sz-box">
        <small>Private courts · Two players · Temporary scores</small>
        {!live && !busy && (
          <div className="sz-row">
            {(Object.keys(games) as Game[]).map((g) => (
              <button key={g} aria-pressed={game === g} onClick={() => pick(g)}>
                {games[g]}
              </button>
            ))}
          </div>
        )}
        <h2>{games[game]}</h2>
        {!live && !busy && (
          <>
            <p>
              Play together on one device or share a room code. Chess and carrom work across
              networks. Live football and table tennis use direct pairing on the same network.
              Only pair with a trusted friend because direct connections can reveal network
              addresses.
            </p>
            <div className="sz-row">
              <button className="sz-primary" onClick={() => play(true)}>
                Same device
              </button>
              <button onClick={() => connect(true)}>Host private match</button>
              <input
                aria-label="Court code"
                placeholder="12-character code"
                maxLength={12}
                value={code}
                onChange={(e) => type(e.target.value.trim().toUpperCase())}
              />
              <button disabled={!/^[A-F0-9]{12}$/.test(code)} onClick={() => connect(false)}>
                Join
              </button>
            </div>
          </>
        )}
        {busy && code && <h2>{code}</h2>}
        {notice && <p role="status">{notice}</p>}
        {live &&
          (game === "chess" ? (
            <ChessBoard wire={wire} />
          ) : game === "carrom" ? (
            <Carrom wire={wire} />
          ) : (
            <Field football={game === "football"} wire={wire} />
          ))}
        {(busy || live) && <button onClick={stop}>{live ? "Leave court" : "Cancel"}</button>}
      </section>
      <div className="v3-doors">
        <Link href="/studio/battle">Typing, coding &amp; royale</Link>
        <Link href="/studio/sports">Cricket &amp; penalties</Link>
      </div>
    </>
  );
}
