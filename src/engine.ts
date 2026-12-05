import { championById, champions } from "./champions.ts";
import type {
  ActionKind,
  Champion,
  DraftAction,
  DraftGame,
  DraftStep,
  Recommendation,
  Role,
  Series,
  SeriesSummary,
  Side,
} from "./types.ts";
import { ROLES } from "./types.ts";

const order: Array<[ActionKind, Side]> = [
  ["ban", "blue"],
  ["ban", "red"],
  ["ban", "blue"],
  ["ban", "red"],
  ["ban", "blue"],
  ["ban", "red"],
  ["pick", "blue"],
  ["pick", "red"],
  ["pick", "red"],
  ["pick", "blue"],
  ["pick", "blue"],
  ["pick", "red"],
  ["ban", "red"],
  ["ban", "blue"],
  ["ban", "red"],
  ["ban", "blue"],
  ["pick", "red"],
  ["pick", "blue"],
  ["pick", "blue"],
  ["pick", "red"],
];

const phaseNames = ["Opening bans", "First rotation", "Second bans", "Final rotation"];

function uid(): string {
  return globalThis.crypto?.randomUUID?.() ?? `series-${Date.now()}-${Math.random()}`;
}

function emptyGame(): DraftGame {
  return { actions: [], notes: "" };
}

export function createSeries(format: 3 | 5 = 3): Series {
  return {
    schema: 1,
    id: uid(),
    title: "Untitled series",
    format,
    currentGame: 0,
    games: [emptyGame()],
    updatedAt: new Date().toISOString(),
    isExample: false,
  };
}

export function draftOrderForGame(gameIndex: number): DraftStep[] {
  const swap = gameIndex % 2 === 1;
  return order.map(([kind, baseSide], index) => {
    const side: Side = swap ? (baseSide === "blue" ? "red" : "blue") : baseSide;
    const phase = index < 6 ? phaseNames[0]! : index < 12 ? phaseNames[1]! : index < 16 ? phaseNames[2]! : phaseNames[3]!;
    return { index, kind, side, phase };
  });
}

export function currentStep(series: Series): DraftStep | undefined {
  const game = series.games[series.currentGame];
  if (!game || game.actions.length >= order.length) return undefined;
  return draftOrderForGame(series.currentGame)[game.actions.length];
}

export function exhaustedChampionIds(series: Series): Set<string> {
  const ids = new Set<string>();
  series.games.slice(0, series.currentGame).forEach((game) => {
    game.actions.forEach((action) => {
      if (action.kind === "pick") ids.add(action.championId);
    });
  });
  return ids;
}

export function unavailableChampionIds(series: Series): Set<string> {
  const ids = exhaustedChampionIds(series);
  series.games[series.currentGame]?.actions.forEach((action) => ids.add(action.championId));
  return ids;
}

export function appendAction(series: Series, championId: string): Series {
  const step = currentStep(series);
  if (!step) throw new Error("This game is complete. Start the next game to continue.");
  if (!championById.has(championId)) throw new Error("Choose a champion from the available list.");

  const unavailable = unavailableChampionIds(series);
  if (unavailable.has(championId)) {
    throw new Error(
      exhaustedChampionIds(series).has(championId)
        ? "That champion was picked in an earlier game and is exhausted for the rest of this Fearless series."
        : "That champion has already been banned or picked in this game.",
    );
  }

  const next = structuredClone(series);
  const activeGame = next.games[next.currentGame];
  if (!activeGame) throw new Error("The active game is missing.");
  activeGame.actions.push({
    step: step.index,
    kind: step.kind,
    side: step.side,
    championId,
  });
  next.updatedAt = new Date().toISOString();
  next.isExample = false;
  return next;
}

export function undoLastAction(series: Series): Series {
  const next = structuredClone(series);
  const activeGame = next.games[next.currentGame];
  if (activeGame?.actions.length) {
    activeGame.actions.pop();
  } else if (next.currentGame > 0) {
    next.currentGame -= 1;
    next.games[next.currentGame]?.actions.pop();
  }
  next.updatedAt = new Date().toISOString();
  next.isExample = false;
  return next;
}

export function setGameWinner(series: Series, gameIndex: number, winner: Side | undefined): Series {
  const next = structuredClone(series);
  const game = next.games[gameIndex];
  if (!game) throw new Error("That game does not exist in this series.");
  game.winner = winner;
  next.updatedAt = new Date().toISOString();
  next.isExample = false;
  return next;
}

export function startNextGame(series: Series): Series {
  const activeGame = series.games[series.currentGame];
  if (!activeGame || activeGame.actions.length !== order.length) {
    throw new Error("Finish all 20 draft steps before starting the next game.");
  }
  if (series.currentGame + 1 >= series.format) {
    throw new Error("The series already has every possible game.");
  }

  const next = structuredClone(series);
  next.currentGame += 1;
  next.games.push(emptyGame());
  next.updatedAt = new Date().toISOString();
  next.isExample = false;
  return next;
}

export function updateNotes(series: Series, notes: string): Series {
  const next = structuredClone(series);
  const game = next.games[next.currentGame];
  if (!game) throw new Error("The active game is missing.");
  game.notes = notes;
  next.updatedAt = new Date().toISOString();
  next.isExample = false;
  return next;
}

export function updateTitle(series: Series, title: string): Series {
  const next = structuredClone(series);
  next.title = title.trim().slice(0, 80) || "Untitled series";
  next.updatedAt = new Date().toISOString();
  next.isExample = false;
  return next;
}

export function seriesSummary(series: Series): SeriesSummary {
  const summary: SeriesSummary = { blue: 0, red: 0, completed: 0, exhausted: [] };
  series.games.forEach((game) => {
    if (game.winner) {
      summary[game.winner] += 1;
      summary.completed += 1;
    }
  });
  summary.exhausted = [...exhaustedChampionIds(series)]
    .map((id) => championById.get(id))
    .filter((champion): champion is Champion => Boolean(champion));
  return summary;
}

function pickedBy(series: Series, side: Side): Champion[] {
  const game = series.games[series.currentGame];
  if (!game) return [];
  return game.actions
    .filter((action) => action.kind === "pick" && action.side === side)
    .map((action) => championById.get(action.championId))
    .filter((champion): champion is Champion => Boolean(champion));
}

function enemyOf(side: Side): Side {
  return side === "blue" ? "red" : "blue";
}

function roleNeedScores(team: Champion[], champion: Champion): number {
  const covered = new Set<Role>();
  team.forEach((pick) => pick.roles.forEach((role) => covered.add(role)));
  return champion.roles.some((role) => !covered.has(role)) ? 2.2 : 0;
}

function openRoleNames(team: Champion[]): Role[] {
  const covered = new Set<Role>();
  team.forEach((pick) => pick.roles.forEach((role) => covered.add(role)));
  return ROLES.filter((role) => !covered.has(role));
}

function traitGapScores(team: Champion[], champion: Champion): { score: number; labels: string[] } {
  const traits = new Set(team.flatMap((pick) => pick.traits));
  let score = 0;
  const labels: string[] = [];
  const priorities = ["frontline", "engage", "peel", "scaling", "poke"] as const;

  priorities.forEach((trait) => {
    if (!traits.has(trait) && champion.traits.includes(trait)) {
      score += trait === "frontline" || trait === "engage" ? 1.1 : 0.7;
      labels.push(`covers the team's missing ${trait}`);
    }
  });

  if (![...traits].some((trait) => ["magic", "mixed"].includes(trait)) && champion.traits.some((trait) => ["magic", "mixed"].includes(trait))) {
    score += 0.8;
    labels.push("balances the damage profile");
  }
  return { score, labels };
}

const counters: Record<string, string[]> = {
  poke: ["engage", "dive"],
  frontline: ["scaling", "sustain"],
  dive: ["peel", "anti-dive"],
  scaling: ["early", "engage"],
  zone: ["mobility", "poke"],
  teamfight: ["splitpush", "poke"],
  pick: ["frontline", "peel"],
};

function counterScores(enemy: Champion[], champion: Champion): { score: number; labels: string[] } {
  const enemyTraits = new Set(enemy.flatMap((pick) => pick.traits));
  let score = 0;
  const labels: string[] = [];
  enemyTraits.forEach((trait) => {
    const answers = counters[trait] ?? [];
    const matching = champion.traits.filter((candidate) => answers.includes(candidate));
    if (matching.length) {
      score += 0.55;
      labels.push(`answers enemy ${trait} with ${matching[0]}`);
    }
  });
  return { score, labels };
}

function priorOpponentPicks(series: Series, side: Side): Champion[] {
  return series.games
    .slice(0, series.currentGame)
    .flatMap((game) => game.actions.filter((action) => action.kind === "pick" && action.side === side))
    .map((action) => championById.get(action.championId))
    .filter((champion): champion is Champion => Boolean(champion));
}

export function recommendChampions(series: Series, limit = 5): Recommendation[] {
  const step = currentStep(series);
  if (!step) return [];

  const unavailable = unavailableChampionIds(series);
  const ownTeam = pickedBy(series, step.side);
  const enemy = pickedBy(series, enemyOf(step.side));

  return champions
    .filter((champion) => !unavailable.has(champion.id))
    .map((champion) => {
      const reasons: string[] = [];
      let score = champion.meta;

      if (step.kind === "pick") {
        const openRoles = openRoleNames(ownTeam);
        const roleFit = roleNeedScores(ownTeam, champion);
        score += roleFit;
        const candidateOpenRoles = champion.roles.filter((role) => openRoles.includes(role));
        if (roleFit > 0 && candidateOpenRoles.length) reasons.push(`fills an open ${candidateOpenRoles.join(" or ")} slot`);

        const gap = traitGapScores(ownTeam, champion);
        score += gap.score;
        reasons.push(...gap.labels);

        const answer = counterScores(enemy, champion);
        score += answer.score;
        reasons.push(...answer.labels);

        score += (champion.roles.length - 1) * 0.42;
        if (champion.roles.length > 1) reasons.push("keeps multiple lanes available");
      } else {
        score = champion.meta * 0.8;
        const enemyHistory = priorOpponentPicks(series, enemyOf(step.side));
        if (enemyHistory.length) {
          const frequentRoles = new Map<Role, number>();
          enemyHistory.forEach((pick) => pick.roles.forEach((role) => frequentRoles.set(role, (frequentRoles.get(role) ?? 0) + 1)));
          const matchingRole = champion.roles
            .map((role) => ({ role, count: frequentRoles.get(role) ?? 0 }))
            .sort((a, b) => b.count - a.count)[0];
          if (matchingRole && matchingRole.count > 0) {
            score += matchingRole.count * 0.65;
            reasons.push(`contests their repeat ${matchingRole.role} priority`);
          }
        }
        score += (champion.roles.length - 1) * 0.55;
        if (champion.roles.length > 1) reasons.push("removes a flexible piece from their pool");
        if (enemy.some((pick) => pick.traits.some((trait) => champion.traits.includes(trait)))) {
          score += 0.4;
          reasons.push("denies a trait their current draft values");
        }
      }

      if (!reasons.length) reasons.push(step.kind === "pick" ? "adds a flexible option to the current composition" : "reduces an opponent's flexible options");

      return {
        champion,
        score: Math.round(score * 100) / 100,
        reasons: [...new Set(reasons)].slice(0, 3),
      };
    })
    .sort((a, b) => b.score - a.score || a.champion.name.localeCompare(b.champion.name))
    .slice(0, limit);
}

export function validateSeries(input: unknown): asserts input is Series {
  if (!input || typeof input !== "object") throw new Error("The imported file does not contain a series object.");
  const series = input as Partial<Series>;
  if (series.schema !== 1) throw new Error("This file uses an unsupported Fifth Pick schema.");
  if (series.format !== 3 && series.format !== 5) throw new Error("The series format must be a best-of-three or best-of-five.");
  if (!Array.isArray(series.games) || series.games.length === 0) throw new Error("The series must contain at least one game.");
  if (typeof series.currentGame !== "number" || series.currentGame < 0 || series.currentGame >= series.games.length) {
    throw new Error("The active game index is invalid.");
  }
  if (series.games.length > series.format) throw new Error("The series contains more games than its format allows.");

  series.games.forEach((game, gameIndex) => {
    if (!game || !Array.isArray(game.actions)) throw new Error(`Game ${gameIndex + 1} is missing its draft actions.`);
    if (game.actions.length > order.length) throw new Error(`Game ${gameIndex + 1} contains more than 20 draft steps.`);
    if (typeof game.notes !== "string") throw new Error(`Game ${gameIndex + 1} has invalid notes.`);

    const seen = new Set<string>();
    const expectedOrder = draftOrderForGame(gameIndex);
    game.actions.forEach((action, actionIndex) => {
      const expected = expectedOrder[actionIndex];
      if (!expected) throw new Error(`Game ${gameIndex + 1} contains an unexpected draft step.`);
      if (action.step !== expected.index || action.kind !== expected.kind || action.side !== expected.side) {
        throw new Error(`Game ${gameIndex + 1}, step ${actionIndex + 1} does not match the standard draft order.`);
      }
      if (!championById.has(action.championId)) throw new Error(`Game ${gameIndex + 1} contains an unknown champion.`);
      if (seen.has(action.championId)) throw new Error(`Game ${gameIndex + 1} uses ${championById.get(action.championId)?.name} more than once.`);
      seen.add(action.championId);
    });
  });

  const priorPicks = new Set<string>();
  series.games.forEach((game, gameIndex) => {
    game.actions.forEach((action) => {
      if (action.kind === "pick" && priorPicks.has(action.championId)) {
        throw new Error(`${championById.get(action.championId)?.name} is picked again after being exhausted in an earlier Fearless game.`);
      }
    });
    if (gameIndex < series.currentGame!) {
      if (game.actions.length !== order.length) throw new Error(`Game ${gameIndex + 1} must be complete before the active game.`);
      game.actions.filter((action) => action.kind === "pick").forEach((action) => priorPicks.add(action.championId));
    }
  });
}

export function parseSeriesJson(text: string): Series {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
  validateSeries(parsed);
  return parsed;
}

export function createExampleSeries(): Series {
  const series = createSeries(3);
  series.title = "Upper bracket · T1 vs GEN";
  series.isExample = true;

  const gameOne = series.games[0]!;
  gameOne.winner = "red";
  gameOne.actions = [
    ["ban", "blue", "aurora"],
    ["ban", "red", "maokai"],
    ["ban", "blue", "azir"],
    ["ban", "red", "rakan"],
    ["ban", "blue", "caitlyn"],
    ["ban", "red", "leesin"],
    ["pick", "blue", "rumble"],
    ["pick", "red", "ksante"],
    ["pick", "red", "xinzhao"],
    ["pick", "blue", "vi"],
    ["pick", "blue", "orianna"],
    ["pick", "red", "ahri"],
    ["ban", "red", "draven"],
    ["ban", "blue", "sejuani"],
    ["ban", "red", "smolder"],
    ["ban", "blue", "renata"],
    ["pick", "red", "kaisa"],
    ["pick", "blue", "jhin"],
    ["pick", "blue", "rell"],
    ["pick", "red", "nautilus"],
  ].map(([kind, side, championId], step) => ({ step, kind, side, championId })) as DraftAction[];

  series.currentGame = 1;
  const gameTwo = emptyGame();
  gameTwo.notes = "Their first rotation has twice prioritized a mobile solo laner. Hold the final support answer until the second ban phase.";
  gameTwo.actions = [
    ["ban", "red", "skarner"],
    ["ban", "blue", "poppy"],
    ["ban", "red", "lillia"],
    ["ban", "blue", "varus"],
    ["ban", "red", "renekton"],
    ["ban", "blue", "jax"],
    ["pick", "red", "sejuani"],
    ["pick", "blue", "ambessa"],
    ["pick", "blue", "sylas"],
    ["pick", "red", "xayah"],
  ].map(([kind, side, championId], step) => ({ step, kind, side, championId })) as DraftAction[];
  series.games.push(gameTwo);
  series.updatedAt = new Date().toISOString();
  return series;
}
