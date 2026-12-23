import { useEffect, useRef, useState } from "react";
import {
  LuGitBranch,
  LuGitCommitHorizontal,
  LuGitPullRequest,
  LuRotateCcw,
  LuScanSearch,
  LuSplit,
  LuPause,
  LuPlay,
} from "react-icons/lu";

const examples = [
  {
    path: "src/cache.rs",
    start: 42,
    label: "Skip expired entries on lookup",
    lines: [
      " pub fn get(&self, key: &str) -> Option<Value> {",
      "     let entry = self.entries.get(key)?;",
      "-    Some(entry.value.to_owned())",
      "+    if entry.is_expired() {",
      "+        return None;",
      "+    }",
      "+    Some(entry.value.clone())",
      " }",
    ],
  },
  {
    path: "tests/cache.rs",
    start: 30,
    label: "Test reads of expired entries",
    lines: [
      " #[test]",
      "+fn expired_entry() {",
      "+    let cache = expired_cache();",
      '+    assert!(cache.get("token").is_none());',
      "+}",
      "+#[test]",
      " fn existing_entry() {",
    ],
  },
  {
    path: "src/lib.rs",
    start: 17,
    label: "Reduce the default cache lifetime to five minutes",
    lines: [
      " fn default_ttl() -> Duration {",
      "-    Duration::from_secs(600)",
      "+    Duration::from_secs(300)",
      " }",
    ],
  },
  {
    path: "README.md",
    start: 23,
    label: "Document cache expiry",
    lines: [
      " ## Usage",
      "+",
      "+Expired entries count as cache misses.",
      "+The default lifetime is five minutes.",
    ],
  },
];
const tabs = [
  {
    label: "Commit",
    command: "",
    tip: "Stage a hunk and edit the draft.",
    icon: LuGitCommitHorizontal,
  },
  {
    label: "Split",
    command: "",
    tip: "Group the changes into separate commits.",
    icon: LuSplit,
  },
  {
    label: "Review",
    command: "review",
    tip: "Check the staged diff for missing tests.",
    icon: LuScanSearch,
  },
  {
    label: "Pull request",
    command: "pr",
    tip: "Draft a pull request against origin/main.",
    icon: LuGitPullRequest,
  },
];
function totals(bits: number[]) {
  const lines = bits.flatMap((i) => examples[i].lines);
  const count = (sign: string) =>
    lines.filter((line) => line.startsWith(sign)).length;
  return (
    <span className="changeset">
      +{count("+")} <span>−{count("-")}</span>
    </span>
  );
}
function Diff({ index }: { index: number }) {
  const file = examples[index];
  let before = file.start,
    after = file.start;
  return (
    <div className="patch" key={index}>
      <div className="patch-title">
        {file.path} {totals([index])}
      </div>
      <div className="range">
        @@ -{file.start},{file.lines.filter((l) => l[0] !== "+").length} +
        {file.start},{file.lines.filter((l) => l[0] !== "-").length} @@
      </div>
      {file.lines.map((line, i) => {
        const sign = line[0];
        return (
          <div
            key={i}
            className={sign === "+" ? "added" : sign === "-" ? "removed" : ""}
          >
            <span className="gutter">{sign !== "+" ? before++ : " "} </span>
            <span className="gutter">{sign !== "-" ? after++ : " "}</span>
            <b>{sign}</b>
            {line
              .slice(1)
              .split(
                /(\b(?:pub|fn|let|if|return|self|None|Option|Value|Some|Duration)\b|\w+(?=\())/,
              )
              .map((token, k) =>
                k % 2 ? (
                  <span
                    key={k}
                    className={
                      /^[A-Z]/.test(token)
                        ? "type"
                        : /^(pub|fn|let|if|return|self)$/.test(token)
                          ? "kw"
                          : "func"
                    }
                  >
                    {token}
                  </span>
                ) : (
                  token
                ),
              )}
          </div>
        );
      })}
    </div>
  );
}

export default function Demo() {
  const draftPane = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [auto, setAuto] = useState(true);
  const [previewCommit, setPreviewCommit] = useState(false);
  const [tab, setTab] = useState(0);
  const [staged, setStaged] = useState([0, 1]);
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [finished, setFinished] = useState(false);
  const [editing, setEditing] = useState(false);
  const [custom, setCustom] = useState("");
  const [alternate, setAlternate] = useState(false);
  const [ready, setReady] = useState(true);
  const [group, setGroup] = useState(0);
  const subjects = [
    "fix(cache): skip expired entries on lookup",
    "test(cache): cover expired entries",
    "perf(cache): reduce the default TTL",
    "docs(cache): explain expiry",
  ];
  const subject =
    custom || (alternate ? examples[staged[0]]?.label : subjects[staged[0]]);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    if (draftPane.current) observer.observe(draftPane.current);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(media.matches);
    const toggleMotion = () => setPaused((previous) => !previous);
    window.addEventListener("aic:motion", toggleMotion);
    update();
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("aic:motion", toggleMotion);
      media.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("still", paused);
    if (!visible || paused || editing || finished || tab !== 0 || !subject) {
      setReady(true);
      return;
    }
    setReady(false);
    const timer = setTimeout(() => setReady(true), 1400);
    return () => clearTimeout(timer);
  }, [paused, cycle, editing, finished, tab, subject, visible]);
  useEffect(() => {
    if (
      !visible ||
      !auto ||
      paused ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timers = [
      setTimeout(() => setSelected(1), 2500),
      setTimeout(() => setSelected(0), 4700),
      setTimeout(() => setPreviewCommit(true), 6600),
      setTimeout(() => {
        setPreviewCommit(false);
        setAuto(false);
      }, 9600),
    ];
    return () => timers.forEach(clearTimeout);
  }, [visible, auto, paused]);
  function takeControl() {
    setAuto(false);
    setPreviewCommit(false);
  }
  function switchTab(i: number) {
    setTab(i);
    setFinished(false);
    setEditing(false);
    setGroup(0);
  }
  function reset() {
    switchTab(0);
    setStaged([0, 1]);
    setSelected(0);
    setAlternate(false);
    setCustom("");
    setCycle((c) => c + 1);
  }
  function toggle(i: number) {
    setSelected(i);
    setEditing(false);
    setCustom("");
    setCycle((c) => c + 1);
    setStaged((items) =>
      items.includes(i) ? items.filter((n) => n !== i) : [...items, i].sort(),
    );
  }
  function regen() {
    setCustom("");
    setAlternate(!alternate);
    setCycle((c) => c + 1);
  }
  return (
    <div
      className="playground"
      id="features"
      onFocusCapture={takeControl}
      onPointerDownCapture={takeControl}
      onKeyDownCapture={takeControl}
    >
      <header className="command-head">
        <h2 key={tab}>
          <span>❯</span> aic{tabs[tab].command && " " + tabs[tab].command}
          {tab === 1 && <kbd>S</kbd>}
          <i className="caret" />
        </h2>
        <p>{tabs[tab].tip}</p>
      </header>
      <div className="demo-tabs">
        {tabs.map(({ label, icon: Icon }, i) => (
          <button
            key={label}
            aria-pressed={i === tab}
            onClick={() => switchTab(i)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
      <div
        className="console"
        tabIndex={0}
        role="region"
        aria-label="Interactive sample repository"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget || tab || finished || editing)
            return;
          if (["ArrowDown", "ArrowUp", " "].includes(e.key)) e.preventDefault();
          if (e.key === "ArrowDown") setSelected((selected + 1) % 4);
          if (e.key === "ArrowUp") setSelected((selected + 3) % 4);
          if (e.key === " ") toggle(selected);
          if (e.key === "g" && staged.length) regen();
          if (e.key === "s") switchTab(1);
          if (e.key === "e" && subject) setEditing(true);
          if (e.key === "c" && subject && ready) setFinished(true);
        }}
      >
        <div className="chrome">
          <span className="lights" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="repo">
            orbit <LuGitBranch /> <span>fix/cache-expiry</span>
          </span>
          <button
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Play motion" : "Pause motion"}
            title={paused ? "Play motion" : "Pause motion"}
          >
            {paused ? <LuPlay /> : <LuPause />}
          </button>
          <button
            onClick={reset}
            aria-label="Restart demo"
            title="Restart demo"
          >
            <LuRotateCcw />
          </button>
        </div>
        {finished ? (
          <div className="outcome">
            <strong>
              ✓{" "}
              {tab === 1 ? "Two local commits created" : "Local commit created"}
            </strong>
            <p>{tab === 1 ? "Cache fix and regression test" : subject}</p>
            <button onClick={reset}>Restart demo ↻</button>
          </div>
        ) : tab < 2 ? (
          <div key={tab}>
            <div className="workbench">
              <div className="paths">
                {tab === 0 ? (
                  <>
                    <div className="path-title">
                      Changes <span>{staged.length} staged</span>
                    </div>
                    <div className="stagebar">
                      <div>
                        {examples.map((_, i) => (
                          <i
                            className={staged.includes(i) ? "on" : ""}
                            key={i}
                          />
                        ))}
                      </div>
                      {totals(staged)}
                    </div>
                    {examples.map(({ path }, i) => (
                      <div
                        key={path}
                        className={
                          "file-row " + (selected === i ? "current" : "")
                        }
                      >
                        <button
                          role="checkbox"
                          aria-checked={staged.includes(i)}
                          aria-label={"Stage " + path}
                          onClick={() => toggle(i)}
                        >
                          {staged.includes(i) ? "[✓]" : "[ ]"}
                        </button>
                        <button onClick={() => setSelected(i)}>
                          {path}
                          {totals([i])}
                        </button>
                      </div>
                    ))}
                  </>
                ) : (
                  <>
                    <div className="path-title">Split into two commits</div>
                    {["Cache fix", "Regression test"].map((label, i) => (
                      <button
                        key={label}
                        onClick={() => setGroup(i)}
                        className={
                          "split-row " + (group === i ? "current" : "")
                        }
                      >
                        <strong>{label}</strong>
                        <br />
                        {examples[i].path}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <Diff index={tab === 0 ? selected : group} />
            </div>
            <div className="draft" ref={draftPane}>
              <div>
                ✦ Commit message{" "}
                <span>
                  {previewCommit
                    ? "✓ Committed locally · a7d1032"
                    : tab === 1
                      ? "✓ Ready"
                      : !subject
                        ? "Nothing staged"
                        : editing
                          ? "Editing"
                          : ready
                            ? "✓ Ready"
                            : "Writing…"}
                </span>
              </div>
              {editing ? (
                <input
                  aria-label="Commit subject"
                  autoFocus
                  defaultValue={subject}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || (e.ctrlKey && e.key === "s")) {
                      e.preventDefault();
                      setCustom(e.currentTarget.value.trim());
                      setEditing(false);
                    }
                    if (e.key === "Escape") {
                      e.currentTarget.value = subject;
                      setEditing(false);
                    }
                  }}
                  onBlur={(e) => {
                    setCustom(e.currentTarget.value.trim());
                    setEditing(false);
                  }}
                />
              ) : (
                <strong className={ready ? "" : "typing"}>
                  {tab === 1
                    ? subjects[group]
                    : subject || "Select a file to draft a commit message."}
                </strong>
              )}
              {tab === 0 &&
                staged
                  .slice(1)
                  .map((i) => <small key={i}>− {examples[i].label}</small>)}
            </div>
            <div className="keybar">
              {tab === 1 ? (
                <>
                  <button onClick={() => setGroup(1 - group)}>
                    Switch group
                  </button>
                  <button onClick={() => switchTab(0)}>Back</button>
                </>
              ) : editing ? (
                <span>Enter to save · Esc to cancel</span>
              ) : (
                <>
                  <button onClick={() => toggle(selected)}>
                    <kbd>space</kbd>{" "}
                    {staged.includes(selected) ? "Unstage" : "Stage"}
                  </button>
                  <button disabled={!subject} onClick={() => setEditing(true)}>
                    <kbd>e</kbd> Edit
                  </button>
                  <button disabled={!subject} onClick={regen}>
                    <kbd>g</kbd> Regenerate
                  </button>
                </>
              )}
              {!editing && (
                <button
                  className="go"
                  disabled={!tab && (!subject || !ready)}
                  onClick={() => setFinished(true)}
                >
                  {tab === 1 ? (
                    "Commit both"
                  ) : (
                    <>
                      <kbd>c</kbd> Commit {staged.length}{" "}
                      {staged.length === 1 ? "file" : "files"}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="sample" key={tab}>
            <b>$ aic {tab === 2 ? "review" : "pr --base origin/main"}</b>
            {tab === 2 ? (
              <>
                <p>Reviewing staged changes · 2 files</p>
                <h3>Suggestion · tests/cache.rs</h3>
                <p>
                  The test covers an expired entry. Add a case where the expiry
                  time is exactly the current time to check the boundary.
                </p>
                <code>assert!(entry.is_expired());</code>
                <a href="/docs/usage#diff-review">Review options →</a>
              </>
            ) : (
              <>
                <p>origin/main → fix/cache-expiry</p>
                <h3>Skip expired cache entries on lookup</h3>
                <p>
                  Expired values were returned until the next cleanup. The
                  lookup now checks the expiry time before returning a value.
                </p>
                <p>
                  Tests
                  <br />✓ Added a regression test for expired entries.
                </p>
                <a href="/docs/usage#pull-request-drafts">PR draft options →</a>
              </>
            )}
          </div>
        )}
      </div>
      <div className="demo-note">
        <span className={auto && visible && !paused ? "demo-live" : ""}>
          {auto && visible && !paused
            ? "▶ Playing · Click to take control"
            : "Interactive demo · Sample data only"}
        </span>
        <a href="/docs/tui">Terminal controls →</a>
      </div>
    </div>
  );
}
