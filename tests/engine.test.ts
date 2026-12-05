import { describe, expect, it } from "vitest";

import {
  appendAction,
  createExampleSeries,
  createSeries,
  currentStep,
  draftOrderForGame,
  exhaustedChampionIds,
  parseSeriesJson,
  recommendChampions,
  setGameWinner,
  startNextGame,
  undoLastAction,
  validateSeries,
} from "../src/engine.ts";

function fillGame(series = createSeries(3), startAt = 0) {
  const safePicks = [
    "rumble",
    "vi",
    "orianna",
    "jhin",
    "rell",
    "ksante",
    "xinzhao",
    "ahri",
    "kaisa",
    "nautilus",
  ];
  let next = series;
  let game = next.games[next.currentGame]!;
  while (game.actions.length < 20) {
    const step = currentStep(next)!;
    const candidate = step.kind === "pick" ? safePicks[startAt++]! : `champion-placeholder-${game.actions.length}`;
    const banOrdinal = game.actions.filter((action) => action.kind === "ban").length;
    const championId = step.kind === "ban" ? ["aurora", "maokai", "azir", "rakan", "caitlyn", "leesin", "draven", "sejuani", "smolder", "renata"][banOrdinal]! : candidate;
    next = appendAction(next, championId);
    game = next.games[next.currentGame]!;
  }
  return next;
}

describe("draft order", () => {
  it("contains ten bans, ten picks, and swaps sides in game two", () => {
    const one = draftOrderForGame(0);
    const two = draftOrderForGame(1);
    expect(one).toHaveLength(20);
    expect(one.filter((step) => step.kind === "ban")).toHaveLength(10);
    expect(one.filter((step) => step.kind === "pick")).toHaveLength(10);
    expect(one[0]).toMatchObject({ side: "blue", kind: "ban" });
    expect(two[0]).toMatchObject({ side: "red", kind: "ban" });
  });
});

describe("draft validation", () => {
  it("rejects a champion already used in the current game", () => {
    let series = appendAction(createSeries(3), "aurora");
    expect(() => appendAction(series, "aurora")).toThrow(/already been banned or picked/);
  });

  it("exhausts previous picks but not previous bans", () => {
    let series = fillGame();
    series = setGameWinner(series, 0, "blue");
    series = startNextGame(series);

    expect(currentStep(series)?.side).toBe("red");
    expect(exhaustedChampionIds(series).has("rumble")).toBe(true);
    expect(exhaustedChampionIds(series).has("aurora")).toBe(false);
    expect(() => appendAction(series, "rumble")).toThrow(/exhausted/);
    expect(() => appendAction(series, "aurora")).not.toThrow();
  });

  it("requires all twenty steps before beginning the next game", () => {
    expect(() => startNextGame(createSeries(3))).toThrow(/Finish all 20/);
  });

  it("undoes the latest action without mutating the source state", () => {
    const original = appendAction(createSeries(3), "aurora");
    const restored = undoLastAction(original);
    expect(original.games[0]?.actions).toHaveLength(1);
    expect(restored.games[0]?.actions).toHaveLength(0);
  });
});

describe("recommendations", () => {
  it("returns explained, available picks for the active turn", () => {
    const series = createExampleSeries();
    const recommendations = recommendChampions(series, 5);
    const unavailable = exhaustedChampionIds(series);
    expect(recommendations).toHaveLength(5);
    expect(recommendations.every((item) => !unavailable.has(item.champion.id))).toBe(true);
    expect(recommendations.every((item) => item.reasons.length > 0)).toBe(true);
  });
});

describe("serialization", () => {
  it("round-trips the example series", () => {
    const series = createExampleSeries();
    validateSeries(series);
    expect(parseSeriesJson(JSON.stringify(series))).toEqual(series);
  });

  it("rejects an invalid draft order", () => {
    const series = createExampleSeries();
    series.games[1]!.actions[0] = { ...series.games[1]!.actions[0]!, side: "blue" };
    expect(() => validateSeries(series)).toThrow(/standard draft order/);
  });

  it("rejects malformed JSON", () => {
    expect(() => parseSeriesJson("{")).toThrow(/not valid JSON/);
  });
});
