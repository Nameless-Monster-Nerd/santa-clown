"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ChatCompletionMessageParam } from "@mlc-ai/web-llm";
import { SantaFace } from "./santa-face";
import { DemoVideo } from "./demo-video";
import {
  crisisReply,
  faces,
  inCrisis,
  jokeFor,
  moodLabels,
  read,
  restingFace,
  scriptedReply,
  systemPrompt,
  type Face,
  type Plan,
} from "./mind";
import { DOWNLOAD_SIZE, MODEL_LABEL, talk, wake } from "./brain";
import { canSave, deleteMine, saveMessages, type SavedMessage } from "./storage";
import { hush, speak } from "./voice";

type Msg = { id: number; role: "user" | "santa"; text: string };
type Note = { id: number; text: string };
type Brain = { state: "asleep" | "loading" | "ready" | "failed"; progress: number; detail: string };

const faceStatus: Record<Face, string> = {
  jolly: "feeling jolly",
  mischievous: "up to something",
  thinking: "reading your mind",
  concerned: "listening closely",
  surprised: "gobsmacked",
  grumpy: "grumpy (for now)",
  laughing: "laughing at his own joke",
};

const planNotes: Record<Plan, string> = {
  "cheer-up": "needs cheering up. Deploying joke.",
  celebrate: "in good spirits. Celebrating loudly.",
  tease: "being mysterious. Time to read their mind.",
  grumpy: "was rude to me. Coal pending.",
  "mood-swing": "is calm. I feel a mood swing coming on.",
};

const idleFaces: Face[] = ["mischievous", "thinking", "surprised", "mischievous"];

const starters = [
  "I'm stressed about work",
  "Guess what's on my mind",
  "I had a great day!",
  "I feel a bit lonely",
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function SantaClown() {
  const [name, setName] = useState("");
  const [draftName, setDraftName] = useState("");
  const [saving, setSaving] = useState(canSave);
  const [saveNote, setSaveNote] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [input, setInput] = useState("");
  const [face, setFace] = useState<Face>("jolly");
  const [talking, setTalking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(true);
  const [brain, setBrain] = useState<Brain>({ state: "asleep", progress: 0, detail: "" });

  const ids = useRef(0);
  const turn = useRef(0);
  const busyRef = useRef(false);
  const brainReady = useRef(false);
  const sessionId = useRef("");
  const history = useRef<ChatCompletionMessageParam[]>([]);
  const bottom = useRef<HTMLDivElement>(null);

  // Santa can't sit still: when idle, his face wanders.
  useEffect(() => {
    const timer = setInterval(() => {
      if (busyRef.current) return;
      const next = idleFaces[Math.floor(Math.random() * idleFaces.length)];
      setFace(next);
      setTimeout(() => {
        if (!busyRef.current) setFace((f) => (f === next ? "jolly" : f));
      }, 1700);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  function addMessage(role: Msg["role"], text: string) {
    const id = ++ids.current;
    setMessages((m) => [...m, { id, role, text }]);
    return id;
  }

  function setText(id: number, text: string) {
    setMessages((m) => m.map((msg) => (msg.id === id ? { ...msg, text } : msg)));
  }

  function addNote(text: string) {
    const id = ++ids.current;
    setNotes((n) => [{ id, text }, ...n].slice(0, 4));
  }

  async function typeOut(id: number, text: string, before = "") {
    const words = text.split(" ");
    for (let i = 1; i <= words.length; i++) {
      const shown = before + words.slice(0, i).join(" ");
      setText(id, shown);
      await sleep(70);
    }
  }

  async function persist(rows: SavedMessage[]) {
    if (!saving || !canSave) return;
    setSaveNote("Saving…");
    try {
      await saveMessages(rows);
      setSaveNote("Saved to Supabase");
    } catch {
      setSaveNote("Couldn't save that one. The chat still works.");
    }
  }

  function loadBrain() {
    setBrain({ state: "loading", progress: 0, detail: "Waking up Santa's brain…" });
    wake((progress, detail) => setBrain({ state: "loading", progress, detail }))
      .then(() => {
        brainReady.current = true;
        setBrain({ state: "ready", progress: 1, detail: "" });
      })
      .catch((e: Error) => setBrain({ state: "failed", progress: 0, detail: e.message }));
  }

  async function begin(e: FormEvent) {
    e.preventDefault();
    const clean = draftName.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!clean) return;
    sessionId.current = crypto.randomUUID();
    setName(clean);
    loadBrain();

    busyRef.current = true;
    setBusy(true);
    const hello = `Ho ho ho, ${clean}! Welcome to my couch. I'm Santa Clown, the North Pole's least qualified psychologist. Tell me anything, and I'll guess what's really going on in that head of yours.`;
    history.current = [{ role: "assistant", content: hello }];
    setFace("laughing");
    await sleep(900);
    setFace("jolly");
    setTalking(true);
    await Promise.all([typeOut(addMessage("santa", ""), hello), voice ? speak(hello) : null]);
    setTalking(false);
    busyRef.current = false;
    setBusy(false);
  }

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setInput("");
    addMessage("user", text);
    const n = ++turn.current;

    // Safety first: no jokes, no model.
    if (inCrisis(text)) {
      setFace("concerned");
      addNote(`${name} may be in real trouble. Jokes off. Pointed to real help.`);
      await sleep(400);
      addMessage("santa", crisisReply);
      if (voice) {
        setTalking(true);
        await speak(crisisReply);
        setTalking(false);
      }
      history.current.push({ role: "user", content: text }, { role: "assistant", content: crisisReply });
      busyRef.current = false;
      setBusy(false);
      void persist([
        { sessionId: sessionId.current, name, role: "user", content: text, mood: "crisis" },
        { sessionId: sessionId.current, name, role: "santa", content: crisisReply, mood: "concerned" },
      ]);
      return;
    }

    const r = read(text, n);
    addNote(`${name} seems ${moodLabels[r.mood]}${r.topic ? ` (${r.topic}?)` : ""}, ${planNotes[r.plan]}`);
    setFace("thinking");
    await sleep(800);

    const id = addMessage("santa", "");
    let reply = "";

    // Mood swing: a grumpy outburst first, then back to jolly.
    let opener = "";
    if (r.plan === "mood-swing") {
      opener = "Bah, humbug! ";
      setFace("grumpy");
      setTalking(true);
      await typeOut(id, opener.trim());
      setTalking(false);
      await sleep(900);
    }

    if (brainReady.current) {
      try {
        let started = false;
        reply = await talk(
          [
            { role: "system", content: systemPrompt(name, r) },
            ...history.current.slice(-6),
            { role: "user", content: text },
          ],
          (soFar) => {
            if (!started && soFar) {
              started = true;
              setFace(r.face);
              setTalking(true);
            }
            setText(id, opener + soFar);
          },
        );
      } catch {
        reply = "";
      }
    }
    if (!reply) {
      reply = scriptedReply(r, n, name);
      setFace(r.face);
      setTalking(true);
      await typeOut(id, reply, opener);
    }
    reply = opener + reply;
    setText(id, reply);
    if (r.joke) {
      const joke = jokeFor(r, n, name);
      setFace("mischievous");
      await sleep(250);
      await typeOut(id, joke, `${reply} `);
      reply = `${reply} ${joke}`;
    }
    setTalking(false);

    if (voice) {
      setTalking(true);
      await speak(reply);
      setTalking(false);
    }

    if (r.joke) {
      setFace("laughing");
      if (voice) await speak("Ho ho ho ho ho!", { laugh: true });
      else await sleep(1900);
    }
    setFace(restingFace(r));

    history.current.push({ role: "user", content: text }, { role: "assistant", content: reply });
    busyRef.current = false;
    setBusy(false);
    void persist([
      { sessionId: sessionId.current, name, role: "user", content: text, mood: r.mood },
      { sessionId: sessionId.current, name, role: "santa", content: reply, mood: r.face },
    ]);
  }

  async function forgetMe() {
    if (busyRef.current) return;
    if (!window.confirm("Delete every chat you've saved with Santa Clown? This can't be undone.")) return;
    try {
      await deleteMine();
      setMessages([]);
      setNotes([]);
      history.current = [];
      turn.current = 0;
      sessionId.current = crypto.randomUUID();
      setSaveNote("Your saved chats are deleted.");
      addMessage("santa", `Poof! Wiped clean, ${name}. Santa has the memory of a goldfish now. What's on your mind?`);
    } catch {
      setSaveNote("Couldn't delete right now. Try again in a moment.");
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  const pct = Math.round(brain.progress * 100);

  return (
    <div className={`shell${name ? " chatting" : ""}`}>
      <div className="snow" aria-hidden />
      <header className="top">
        <div className="brand">
          <span className="brand-mark">✶</span>
          <span>
            SANTA CLOWN
            <small>The North Pole&apos;s least qualified psychologist</small>
          </span>
        </div>
        <div className="top-actions">
          <DemoVideo />
          <span className="pill">
            <i /> The tent is open
          </span>
        </div>
      </header>

      <main className="grid">
        <section className="stage" aria-label="Santa Clown">
          <div className="stage-top">
            <span>Ring of the big top</span>
            <span>Est. 24 Dec</span>
          </div>
          <div className="title">
            <p>A cheeky mind awaits.</p>
            <h1>
              Meet <em>Santa Clown.</em>
            </h1>
            <p className="intro">He reads minds, tells terrible jokes, and is definitely not a real therapist.</p>
          </div>

          <div className={`portrait${talking ? " speaking" : ""}`}>
            <div className="halo" />
            <SantaFace face={face} talking={talking} />
            <span className="star one">✦</span>
            <span className="star two">✧</span>
            <span className="star three">❄</span>
          </div>

          <div className="nameplate" aria-live="polite">
            <span className="dot" /> Santa is {busy && face === "thinking" ? "reading your mind" : faceStatus[face]}
          </div>

          <div className="faces" aria-label="Preview Santa's faces">
            {faces.map((f) => (
              <button
                key={f}
                type="button"
                className={f === face ? "on" : ""}
                onClick={() => !busyRef.current && setFace(f)}
                disabled={busy}
                title={f}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="notes">
            <span className="eyebrow">Dr. Clown&apos;s notes</span>
            {notes.length === 0 ? (
              <p className="note empty">Patient hasn&apos;t said anything yet. Suspicious.</p>
            ) : (
              notes.map((n) => (
                <p className="note" key={n.id}>
                  {n.text}
                </p>
              ))
            )}
          </div>
        </section>

        <section className="chat">
          {!name ? (
            <div className="gate">
              <span className="eyebrow">Before you lie on the couch</span>
              <h2>Who&apos;s visiting Santa today?</h2>
              <p>
                Tell Santa your name. He&apos;ll pretend he already knew it.
              </p>
              <form onSubmit={begin}>
                <label htmlFor="visitor-name">Your name</label>
                <input
                  id="visitor-name"
                  autoComplete="given-name"
                  maxLength={40}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="e.g. Sam"
                />
                <button className="primary" disabled={!draftName.trim()}>
                  Sit on the couch →
                </button>
              </form>
              <p className="fine">
                This also wakes Santa&apos;s brain: {MODEL_LABEL}, running on your own device. The first download is{" "}
                {DOWNLOAD_SIZE}, then it&apos;s cached. Until it&apos;s ready, Santa uses his joke book.
              </p>
              {canSave ? (
                <label className="check">
                  <input type="checkbox" checked={saving} onChange={(e) => setSaving(e.target.checked)} />
                  Save my chats to Supabase. Only you can read them, and you can delete them any time.
                </label>
              ) : (
                <p className="fine">Chat saving isn&apos;t set up, so nothing leaves this page.</p>
              )}
            </div>
          ) : (
            <>
              <div className="chat-head">
                <div>
                  <span className="eyebrow">Santa&apos;s couch</span>
                  <h2>Welcome, {name}.</h2>
                </div>
                <button
                  type="button"
                  className={`icon${voice ? " on" : ""}`}
                  onClick={() => {
                    setVoice(!voice);
                    hush();
                  }}
                  aria-pressed={voice}
                  title={voice ? "Mute Santa" : "Let Santa speak out loud"}
                >
                  {voice ? "🔊" : "🔈"}
                </button>
              </div>

              <div className={`brain ${brain.state}`}>
                <span className="brain-dot" />
                <div>
                  <strong>
                    {brain.state === "ready"
                      ? "Santa's brain is awake"
                      : brain.state === "loading"
                        ? `Waking Santa's brain… ${pct}%`
                        : brain.state === "failed"
                          ? "Joke-book mode"
                          : "Brain asleep"}
                  </strong>
                  <p>
                    {brain.state === "ready"
                      ? `${MODEL_LABEL} · runs on your device · mood guesses can be wrong`
                      : brain.state === "loading"
                        ? "He'll use his joke book until then."
                        : brain.state === "failed"
                          ? brain.detail
                          : ""}
                  </p>
                  {brain.state === "loading" && (
                    <div className="bar">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
                {brain.state === "failed" && (
                  <button type="button" onClick={loadBrain}>
                    Retry
                  </button>
                )}
              </div>

              <div className="messages" role="log" aria-live="polite">
                {messages.map((m) => (
                  <div key={m.id} className={`msg ${m.role}`}>
                    <span className="who">{m.role === "santa" ? "✶ Santa Clown" : name}</span>
                    <p>{m.text || <span className="typing">•••</span>}</p>
                  </div>
                ))}
                {busy && face === "thinking" && (
                  <div className="thinking">Santa is reading your mind <span>•••</span></div>
                )}
                <div ref={bottom} />
              </div>

              <div className="starters">
                {starters.map((s) => (
                  <button key={s} type="button" disabled={busy} onClick={() => void send(s)}>
                    {s}
                  </button>
                ))}
              </div>

              <form className="composer" onSubmit={submit}>
                <label className="sr-only" htmlFor="message">
                  Message Santa
                </label>
                <textarea
                  id="message"
                  rows={2}
                  maxLength={1000}
                  value={input}
                  placeholder="Tell Santa what's on your mind…"
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send(input);
                    }
                  }}
                />
                <button className="send" disabled={busy || !input.trim()} aria-label="Send">
                  ↑
                </button>
              </form>

              <div className="chat-foot">
                <span>{saving && canSave ? saveNote || "Chats save to Supabase" : "Not saved anywhere"}</span>
                {saving && canSave && (
                  <button type="button" onClick={() => void forgetMe()} disabled={busy}>
                    Delete my chats
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="foot">
        Santa Clown is a comedy character, not a therapist or a crisis service. If you&apos;re struggling, please talk to
        someone you trust or a local helpline.
      </footer>
    </div>
  );
}
