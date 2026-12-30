import { createElement, useEffect, useRef, useState, type CSSProperties } from "react";
import { ownAiChat } from "@/content/site";

// A chat that runs on the visitor's own AI account, through TensorPass AI Connect. It reads this
// portfolio from the same /api/mcp tools as the console above. The script is large, so it loads only
// when the visitor gets near the chat. The site key is public by design and works on this domain and localhost.

const SCRIPT_ID = "aiconnect-elements";
const SCRIPT_SRC = "https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1.30/dist/aiconnect-elements.js";
const SITE_KEY = "tpk_f9IANBh4sxctTc054Gmfmlcl";

const rgb = (token: string) => `rgb(var(--${token}))`;

// The site's own tokens (MASTER.md) under the names the module reads.
const THEME = {
  "--aic-ground": rgb("ground"),
  "--aic-surface": rgb("plate"),
  "--aic-stripe": rgb("plate-2"),
  "--aic-border": rgb("line"),
  "--aic-field-edge": "hsl(var(--input))",
  "--aic-ink": rgb("ink"),
  "--aic-muted": rgb("ink-2"),
  "--aic-accent": rgb("ink"),
  "--aic-accent-ink": rgb("ground"),
  "--aic-focus": rgb("violet-hi"),
  "--aic-cyan": rgb("violet-hi"),
  "--aic-cyan-soft": rgb("arrive"),
  "--aic-cyan-faint": rgb("line"),
  "--aic-halo": rgb("plate-2"),
  "--aic-danger": rgb("danger"),
  "--aic-radius": "0px",
  "--aic-inline-height": "min(70vh, 560px)",
  colorScheme: "dark",
} as CSSProperties;

type Status = "waiting" | "ready" | "failed";

function loadScript(): Promise<void> {
  if (customElements.get("aiconnect-chat")) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const old = document.getElementById(SCRIPT_ID);
    const script = (old as HTMLScriptElement | null) ?? document.createElement("script");
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener(
      "error",
      () => {
        script.remove();
        reject(new Error("AI Connect did not load"));
      },
      { once: true },
    );
    if (old) return;
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    document.head.append(script);
  });
}

export function OwnAiChat() {
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("waiting");

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let live = true;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        obs.disconnect();
        loadScript().then(
          () => live && setStatus("ready"),
          () => live && setStatus("failed"),
        );
      },
      { rootMargin: "300px" },
    );
    obs.observe(el);
    return () => {
      live = false;
      obs.disconnect();
    };
  }, []);

  return (
    <div className="mt-s-8 grid gap-s-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="grid content-start gap-s-2">
        <h3 className="font-display text-h3">{ownAiChat.title}</h3>
        <p className="max-w-[48ch] text-ink-2">{ownAiChat.lede}</p>
        <p className="max-w-[48ch] text-ink-3">{ownAiChat.privacy}</p>
      </div>
      <div ref={box} data-lenis-prevent className="min-h-[min(70vh,560px)]" style={THEME}>
        {status === "ready" ? (
          createElement("aiconnect-chat", {
            variant: "inline",
            mcp: "/api/mcp",
            "site-key": SITE_KEY,
            credit: "",
            heading: ownAiChat.heading,
            intro: ownAiChat.intro,
            placeholder: ownAiChat.placeholder,
            "tool-labels": JSON.stringify(ownAiChat.toolLabels),
            guards: JSON.stringify({ allowedEmails: [ownAiChat.email] }),
            system: ownAiChat.system,
          })
        ) : (
          <p role="status" className="border border-line bg-plate p-s-3 font-mono text-small text-ink-3">
            {status === "failed" ? "The chat did not load. The tools above still work." : "Loading the chat"}
          </p>
        )}
      </div>
    </div>
  );
}
