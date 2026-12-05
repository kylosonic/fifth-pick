import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./styles.css";

import { championById, searchChampions } from "./champions.ts";
import {
  appendAction,
  createExampleSeries,
  createSeries,
  currentStep,
  draftOrderForGame,
  parseSeriesJson,
  recommendChampions,
  seriesSummary,
  setGameWinner,
  startNextGame,
  unavailableChampionIds,
  undoLastAction,
  updateNotes,
  updateTitle,
  validateSeries,
} from "./engine.ts";
import type { Champion, Role, Series, Side } from "./types.ts";
import { ROLES } from "./types.ts";

const STORAGE_KEY = "fifth-pick.series.v1";
let searchQuery = "";
let toastTimer: number | undefined;
let state = loadInitialSeries();

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("App root is missing.");

function loadInitialSeries(): Series {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return createExampleSeries();
  try {
    const parsed: unknown = JSON.parse(saved);
    validateSeries(parsed);
    return parsed;
  } catch {
    return createExampleSeries();
  }
}

function save(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function esc(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" };
    return entities[character] ?? character;
  });
}

function initials(name: string): string {
  return name
    .split(/[\s']/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function hue(id: string): number {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) % 360;
  return hash;
}

function sideLabel(side: Side): string {
  return side === "blue" ? "Blue" : "Red";
}

function championMark(champion: Champion, compact = false): string {
  return `<span class="champ-mark ${compact ? "is-compact" : ""}" style="--champ-hue:${hue(champion.id)}" aria-hidden="true">${esc(initials(champion.name))}</span>`;
}

function championChip(champion: Champion, options: { interactive?: boolean; unavailable?: string; index?: number } = {}): string {
  const tag = options.interactive ? "button" : "span";
  const attributes = options.interactive
    ? `type="button" data-add-champion="${esc(champion.id)}" ${options.index !== undefined ? `data-recommendation-index="${options.index}"` : ""}`
    : "";
  const unavailable = options.unavailable ? `<span class="chip-status">${esc(options.unavailable)}</span>` : "";
  return `<${tag} class="champion-chip ${options.interactive ? "is-action" : ""}" ${attributes}>${championMark(champion, true)}<span class="chip-name">${esc(champion.name)}</span>${unavailable}</${tag}>`;
}

function assignRoles(picks: Champion[]): Map<Role, Champion> {
  let best = new Map<Role, Champion>();
  let bestCount = -1;

  function visit(index: number, used: Set<Role>, assignment: Map<Role, Champion>): void {
    if (index === picks.length) {
      if (assignment.size > bestCount) {
        best = new Map(assignment);
        bestCount = assignment.size;
      }
      return;
    }

    const champion = picks[index]!;
    const availableRoles = champion.roles.filter((role) => !used.has(role));
    for (const role of availableRoles) {
      used.add(role);
      assignment.set(role, champion);
      visit(index + 1, used, assignment);
      assignment.delete(role);
      used.delete(role);
    }
    visit(index + 1, used, assignment);
  }

  visit(0, new Set(), new Map());
  return best;
}

function picksFor(side: Side): Champion[] {
  return state.games[state.currentGame]?.actions
    .filter((action) => action.kind === "pick" && action.side === side)
    .map((action) => championById.get(action.championId))
    .filter((champion): champion is Champion => Boolean(champion)) ?? [];
}

function bansFor(side: Side): Champion[] {
  return state.games[state.currentGame]?.actions
    .filter((action) => action.kind === "ban" && action.side === side)
    .map((action) => championById.get(action.championId))
    .filter((champion): champion is Champion => Boolean(champion)) ?? [];
}

function gameWinnerLabel(index: number): string {
  const winner = state.games[index]?.winner;
  if (!winner) return index === state.currentGame ? "Active" : "Pending";
  return `${sideLabel(winner)} win`;
}

function renderSeriesRail(summary: ReturnType<typeof seriesSummary>): string {
  return `
    <aside class="series-rail" aria-label="Series overview">
      <div class="rail-heading">
        <div>
          <p class="section-kicker">Series rail</p>
          <h2>Best of ${state.format}</h2>
        </div>
        <span class="score-flag">${summary.blue}<i>—</i>${summary.red}</span>
      </div>
      <div class="game-stack">
        ${Array.from({ length: state.format }, (_, index) => {
          const game = state.games[index];
          const progress = game ? Math.round((game.actions.length / 20) * 100) : 0;
          return `
            <div class="game-card ${index === state.currentGame ? "is-current" : ""} ${game?.winner ? "is-complete" : ""}">
              <div class="game-index">G${index + 1}</div>
              <div class="game-meta">
                <strong>${esc(gameWinnerLabel(index))}</strong>
                <span>${game ? `${game.actions.length}/20 steps` : "Not started"}</span>
              </div>
              <progress class="game-progress" max="20" value="${game?.actions.length ?? 0}" aria-label="Game ${index + 1} is ${progress}% drafted"></progress>
            </div>`;
        }).join("")}
      </div>
      <div class="exhausted-pool">
        <div class="rail-subheading">
          <h3>Fearless pool</h3>
          <span>${summary.exhausted.length} locked</span>
        </div>
        <p>Champions picked in completed games cannot return.</p>
        <div class="exhausted-list">
          ${
            summary.exhausted.length
              ? summary.exhausted.slice(0, 16).map((champion) => championMark(champion, true)).join("")
              : `<span class="empty-copy">No picks locked yet.</span>`
          }
        </div>
      </div>
      <div class="rail-actions">
        <button class="text-button" type="button" data-new-series>New series</button>
        <button class="text-button" type="button" data-load-example>Replay example</button>
      </div>
    </aside>`;
}

function renderSpine(): string {
  const game = state.games[state.currentGame]!;
  const steps = draftOrderForGame(state.currentGame);
  const active = currentStep(state);
  const phases = ["Opening bans", "First rotation", "Second bans", "Final rotation"];

  return `
    <section class="draft-spine" aria-labelledby="spine-heading">
      <div class="spine-heading">
        <div>
          <p class="section-kicker">Game ${state.currentGame + 1} draft order</p>
          <h2 id="spine-heading">${active ? `${sideLabel(active.side)} ${active.kind}` : game.winner ? "Draft complete" : "Choose the game winner"}</h2>
        </div>
        <div class="step-counter"><strong>${String(game.actions.length).padStart(2, "0")}</strong><span>/ 20</span></div>
      </div>
      <div class="phase-key" aria-hidden="true">
        ${phases.map((phase) => `<span>${esc(phase)}</span>`).join("")}
      </div>
      <ol class="draft-track" aria-label="20-step draft order">
        ${steps
          .map((step, index) => {
            const action = game.actions[index];
            const champion = action ? championById.get(action.championId) : undefined;
            const status = action ? "is-done" : active?.index === index ? "is-active" : "is-upcoming";
            const className = `draft-step ${status} side-${step.side} kind-${step.kind}`;
            const label = action
              ? `${step.side} ${step.kind}: ${champion?.name ?? action.championId}`
              : active?.index === index
                ? `Current step ${index + 1}: ${step.side} ${step.kind}`
                : `Upcoming ${step.side} ${step.kind}`;
            return `<li class="${className}" aria-label="${esc(label)}">
              <span class="step-side" aria-hidden="true"></span>
              <span class="step-kind">${step.kind === "ban" ? "B" : "P"}</span>
              <span class="step-number">${String(index + 1).padStart(2, "0")}</span>
            </li>`;
          })
          .join("")}
      </ol>
      <div class="track-legend">
        <span><i class="legend-blue"></i>Blue side</span>
        <span><i class="legend-red"></i>Red side</span>
        <span><i class="legend-ban"></i>Ban</span>
      </div>
    </section>`;
}

function renderBans(): string {
  const blueBans = bansFor("blue");
  const redBans = bansFor("red");
  return `
    <section class="ban-strip" aria-labelledby="bans-heading">
      <div class="ban-team blue-team">
        <span class="team-word">Blue bans</span>
        <div class="ban-list">${blueBans.length ? blueBans.map((champion) => championChip(champion)).join("") : `<span class="empty-placeholder">Awaiting bans</span>`}</div>
      </div>
      <h2 id="bans-heading" class="ban-title">Out<br /><span>of</span><br />play</h2>
      <div class="ban-team red-team">
        <span class="team-word">Red bans</span>
        <div class="ban-list">${redBans.length ? redBans.map((champion) => championChip(champion)).join("") : `<span class="empty-placeholder">Awaiting bans</span>`}</div>
      </div>
    </section>`;
}

function renderComposition(side: Side, roles: Map<Role, Champion>): string {
  return `
    <div class="composition side-${side}">
      <div class="composition-title">
        <span class="side-beacon"></span>
        <h3>${sideLabel(side)} composition</h3>
        <span>${picksFor(side).length} picks</span>
      </div>
      <div class="role-board">
        ${ROLES.map((role) => {
          const champion = roles.get(role);
          return `<div class="role-slot ${champion ? "is-filled" : ""}">
            <span class="role-label">${esc(role)}</span>
            ${champion ? `<span class="role-champion">${championMark(champion)}<span><strong>${esc(champion.name)}</strong><small>${esc(champion.traits.slice(0, 2).join(" · "))}</small></span></span>` : `<span class="role-empty">Open</span>`}
          </div>`;
        }).join("")}
      </div>
    </div>`;
}

function renderBoard(): string {
  const blueRoles = assignRoles(picksFor("blue"));
  const redRoles = assignRoles(picksFor("red"));
  return `
    <section class="draft-board" aria-labelledby="board-heading">
      <div class="board-heading">
        <div>
          <p class="section-kicker">Composition map</p>
          <h2 id="board-heading">The shape of both drafts</h2>
        </div>
        <p>Roles are inferred from champion flexibility and may be adjusted during review.</p>
      </div>
      ${renderBans()}
      <div class="composition-grid">
        ${renderComposition("blue", blueRoles)}
        ${renderComposition("red", redRoles)}
      </div>
    </section>`;
}

function renderDecision(summary: ReturnType<typeof seriesSummary>): string {
  const active = currentStep(state);
  const activeGame = state.games[state.currentGame]!;
  const recommendations = recommendChampions(state, 5);
  const unavailable = unavailableChampionIds(state);
  const availableMatches = searchChampions(searchQuery, 12).filter((champion) => !unavailable.has(champion.id));

  return `
    <aside class="decision-panel" aria-label="Next decision and evidence">
      <div class="decision-head">
        <p class="section-kicker">Decision desk</p>
        ${active ? `<p class="decision-turn"><span class="side-beacon ${active.side}"></span>${sideLabel(active.side)} ${active.kind}</p>` : `<p class="decision-turn">Draft complete</p>`}
      </div>

      ${
        active
          ? `
            <div class="champion-search">
              <label for="champion-query">Record ${esc(active.side)} ${esc(active.kind)}</label>
              <input id="champion-query" data-champion-search type="search" autocomplete="off" spellcheck="false" placeholder="Search champion" value="${esc(searchQuery)}" />
              <div class="search-results" role="listbox" aria-label="Available champions">
                ${
                  availableMatches.length
                    ? availableMatches.map((champion) => `<button type="button" role="option" data-add-champion="${esc(champion.id)}">${championMark(champion, true)}<span>${esc(champion.name)}</span><small>${esc(champion.roles.join(" / "))}</small></button>`).join("")
                    : `<p>No available champion matches that search.</p>`
                }
              </div>
            </div>

            <div class="recommendations">
              <div class="recommendation-heading">
                <h2>Five strong calls</h2>
                <span>Explained, not predicted</span>
              </div>
              <div class="recommendation-list">
                ${recommendations
                  .map(
                    (recommendation, index) => `
                    <button class="recommendation" type="button" data-add-champion="${esc(recommendation.champion.id)}" data-recommendation-index="${index}">
                      <span class="recommendation-rank">${String(index + 1).padStart(2, "0")}</span>
                      ${championMark(recommendation.champion, true)}
                      <span class="recommendation-copy">
                        <span class="recommendation-name"><strong>${esc(recommendation.champion.name)}</strong><small>${esc(recommendation.champion.roles.join(" / "))}</small></span>
                        <span class="recommendation-reasons">${recommendation.reasons.map((reason) => `<span>${esc(reason)}</span>`).join("")}</span>
                      </span>
                      <span class="recommendation-score">${recommendation.score.toFixed(1)}</span>
                    </button>`,
                  )
                  .join("")}
              </div>
            </div>
          `
          : renderGameResult(summary)
      }

      <div class="coach-notes">
        <label for="coach-notes">Coach notes</label>
        <textarea id="coach-notes" data-coach-notes rows="4" maxlength="900" placeholder="What should carry into the next draft?">${esc(activeGame.notes)}</textarea>
        <span class="note-status">Saved in this browser</span>
      </div>
    </aside>`;
}

function renderGameResult(summary: ReturnType<typeof seriesSummary>): string {
  const game = state.games[state.currentGame]!;
  const seriesFinished = summary.completed >= Math.ceil(state.format / 2);
  const finalGame = state.currentGame + 1 >= state.format;
  return `
    <div class="game-result">
      <p class="section-kicker">Draft complete</p>
      <h2>${game.winner ? `${sideLabel(game.winner)} takes game ${state.currentGame + 1}` : "Record the game result"}</h2>
      <p>${seriesFinished ? "The series has a winner. Export the record for review." : finalGame ? "This is the final possible game in the series." : "Choose a winner, then start the next Fearless draft."}</p>
      <div class="winner-actions" role="group" aria-label="Choose game winner">
        ${game.winner === "blue"
          ? '<button type="button" class="winner-button blue" data-winner="blue" aria-pressed="true">Blue wins</button>'
          : '<button type="button" class="winner-button blue" data-winner="blue" aria-pressed="false">Blue wins</button>'}
        ${game.winner === "red"
          ? '<button type="button" class="winner-button red" data-winner="red" aria-pressed="true">Red wins</button>'
          : '<button type="button" class="winner-button red" data-winner="red" aria-pressed="false">Red wins</button>'}
        ${game.winner ? `<button type="button" class="quiet-button" data-winner="">Clear result</button>` : ""}
      </div>
      ${!seriesFinished && !finalGame && game.winner ? `<button type="button" class="primary-button full-width" data-next-game>Start game ${state.currentGame + 2}</button>` : ""}
    </div>`;
}

function renderCommandBar(): string {
  return `
    <footer class="command-bar">
      <div class="command-status" aria-live="polite">
        <span class="status-dot"></span>
        <span>${state.isExample ? "Example series loaded" : "Series saved locally"}</span>
      </div>
      <div class="command-actions">
        <button class="icon-button" type="button" data-undo title="Undo last action (Ctrl+Z)" aria-label="Undo last action">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M5 12h8a5 5 0 0 1 5 5v1" /></svg>
        </button>
        <button class="quiet-button" type="button" data-import>Import</button>
        <button class="primary-button" type="button" data-export>Export series</button>
        <input class="file-input" data-file-input type="file" accept="application/json,.json" />
      </div>
    </footer>`;
}

function render(): void {
  const summary = seriesSummary(state);
  const activeGame = state.games[state.currentGame]!;
  const currentFormat = state.format === 3 ? "BO3" : "BO5";

  root!.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="./" aria-label="Fifth Pick home">
          <svg class="brand-mark" viewBox="0 0 44 44" aria-hidden="true">
            <path d="M7 31.5 18.5 7h17L30 18.5H19.5L15 28h16l-4 8H7Z" />
            <path class="brand-cut" d="m26 7 8 8-7 7-8-8 7-7Z" />
          </svg>
          <span>Fifth Pick</span>
        </a>
        <div class="series-title-wrap">
          <label for="series-title">Series</label>
          <input id="series-title" data-series-title maxlength="80" value="${esc(state.title)}" />
        </div>
        <div class="topbar-meta">
          <span class="format-pill">${currentFormat}</span>
          <span>Game ${state.currentGame + 1}</span>
          ${state.isExample ? `<span class="example-pill">Example</span>` : ""}
        </div>
      </header>

      <main class="workspace">
        ${renderSeriesRail(summary)}
        <section class="main-column" aria-label="Active draft">
          ${renderSpine()}
          ${renderBoard()}
          ${activeGame.actions.length === 0 && activeGame.notes === "" ? `<p class="draft-hint">Start with the opening bans. Every recommendation explains the role and trait evidence behind it.</p>` : ""}
        </section>
        ${renderDecision(summary)}
      </main>
      ${renderCommandBar()}
      <div class="toast" data-toast role="status" aria-live="polite"></div>
    </div>`;

  bindEvents();
}

function commit(next: Series, message?: string): void {
  state = next;
  searchQuery = "";
  save();
  render();
  if (message) showToast(message);
}

function showToast(message: string, tone: "ok" | "error" = "ok"): void {
  const toast = document.querySelector<HTMLElement>("[data-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.dataset.tone = tone;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function addChampion(id: string): void {
  try {
    const champion = championById.get(id);
    commit(appendAction(state, id), `${champion?.name ?? "Champion"} recorded.`);
  } catch (error) {
    showToast(error instanceof Error ? error.message : "That action could not be recorded.", "error");
  }
}

function downloadSeries(): void {
  const safeTitle = state.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "fifth-pick-series";
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeTitle}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Series exported.");
}

function bindEvents(): void {
  document.querySelector("[data-add-champion]")?.setAttribute("data-has-actions", "true");

  root!.querySelectorAll<HTMLElement>("[data-add-champion]").forEach((element) => {
    element.addEventListener("click", () => addChampion(element.dataset.addChampion!));
  });

  root!.querySelector<HTMLInputElement>("[data-champion-search]")?.addEventListener("input", (event) => {
    const input = event.currentTarget as HTMLInputElement;
    searchQuery = input.value;
    const unavailable = unavailableChampionIds(state);
    const results = searchChampions(searchQuery, 12).filter((champion) => !unavailable.has(champion.id));
    const list = root!.querySelector<HTMLElement>(".search-results");
    if (!list) return;
    list.innerHTML = results.length
      ? results.map((champion) => `<button type="button" role="option" data-add-champion="${esc(champion.id)}">${championMark(champion, true)}<span>${esc(champion.name)}</span><small>${esc(champion.roles.join(" / "))}</small></button>`).join("")
      : `<p>No available champion matches that search.</p>`;
    list.querySelectorAll<HTMLElement>("[data-add-champion]").forEach((element) => {
      element.addEventListener("click", () => addChampion(element.dataset.addChampion!));
    });
  });

  root!.querySelector<HTMLInputElement>("[data-champion-search]")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    const first = root!.querySelector<HTMLElement>(".search-results [data-add-champion]");
    if (!first) return;
    event.preventDefault();
    addChampion(first.dataset.addChampion!);
  });

  root!.querySelector<HTMLTextAreaElement>("[data-coach-notes]")?.addEventListener("change", (event) => {
    commit(updateNotes(state, (event.currentTarget as HTMLTextAreaElement).value), "Coach notes saved.");
  });

  root!.querySelector<HTMLInputElement>("[data-series-title]")?.addEventListener("change", (event) => {
    state = updateTitle(state, (event.currentTarget as HTMLInputElement).value);
    save();
    render();
  });

  root!.querySelector("[data-undo]")?.addEventListener("click", () => commit(undoLastAction(state), "Last action undone."));

  root!.querySelector("[data-export]")?.addEventListener("click", downloadSeries);
  root!.querySelector("[data-import]")?.addEventListener("click", () => root!.querySelector<HTMLInputElement>("[data-file-input]")?.click());

  root!.querySelector<HTMLInputElement>("[data-file-input]")?.addEventListener("change", async (event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const imported = parseSeriesJson(await file.text());
      commit(imported, "Series imported.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "The series could not be imported.", "error");
      input.value = "";
    }
  });

  root!.querySelector("[data-new-series]")?.addEventListener("click", () => {
    if (!window.confirm("Start a new series? This replaces the current local draft, so export it first if you need a copy.")) return;
    commit(createSeries(state.format), "New series started.");
  });

  root!.querySelector("[data-load-example]")?.addEventListener("click", () => commit(createExampleSeries(), "Example series restored."));

  root!.querySelectorAll<HTMLButtonElement>("[data-winner]").forEach((button) => {
    button.addEventListener("click", () => {
      const winner = button.dataset.winner as Side | "";
      try {
        commit(setGameWinner(state, state.currentGame, winner || undefined), winner ? `${sideLabel(winner)} recorded as the winner.` : "Game result cleared.");
      } catch (error) {
        showToast(error instanceof Error ? error.message : "The result could not be changed.", "error");
      }
    });
  });

  root!.querySelector("[data-next-game]")?.addEventListener("click", () => {
    try {
      commit(startNextGame(state), `Game ${state.currentGame + 2} is ready.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "The next game cannot start.", "error");
    }
  });
}

document.addEventListener("keydown", (event) => {
  const target = event.target as HTMLElement | null;
  const typing = target?.matches("input, textarea, [contenteditable='true']");
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !typing) {
    event.preventDefault();
    commit(undoLastAction(state), "Last action undone.");
  }
  if (event.key === "/" && !typing) {
    event.preventDefault();
    root!.querySelector<HTMLInputElement>("[data-champion-search]")?.focus();
  }
});

save();
render();
