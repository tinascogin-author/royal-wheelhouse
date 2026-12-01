import { themedCategories, themeDescriptions } from "./themed-prompts.js";
import { createBoard, renderBoard } from "./board.js?v=turns";

const storageKey = "doodle-dash-v1";
const partyName = document.getElementById("party");
const roundLabel = document.getElementById("round");
const crowdPanel = document.getElementById("crowd-panel");
const crowdTitle = document.getElementById("crowd-title");
const crowdCard = document.getElementById("crowd-card");
const resultsPanel = document.getElementById("results-panel");
const leaderboardPanel = document.getElementById("leaderboard-panel");
const codePanel = document.getElementById("code-panel");
const welcomeCode = document.getElementById("welcome-code");
welcomeCode.replaceChildren(...[...codePanel.children].map(node => node.cloneNode(true)));

function resultItem(text) {
  const item = document.createElement("li");
  item.textContent = text;
  return item;
}

function renderResults(results) {
  const counts = new Map();
  for (const { winner, drawingTeam } of results) {
    if (!drawingTeam || !winner) continue;
    const key = winner.toLowerCase();
    const score = counts.get(key) ?? { winner, points: 0 };
    score.points++;
    counts.set(key, score);
  }
  const leaders = [...counts.values()]
    .sort((a, b) => b.points - a.points || a.winner.localeCompare(b.winner));
  document.getElementById("leaderboard").replaceChildren(...leaders.map(({ winner, points }) =>
    resultItem(`${winner} · ${points} ${points === 1 ? "point" : "points"}`)));
  document.getElementById("completed-rounds").replaceChildren(...results.slice().reverse().map(
    ({ artist, prompt, winner, guessed, drawingTeam }) =>
      resultItem(`${drawingTeam ?? "@" + artist} drew “${prompt}” · ${winner ? (guessed ? "Solved" : "Point awarded") + " · " + winner : "Missed"}`)));
  document.getElementById("leaderboard-empty").hidden = leaders.length > 0;
  document.getElementById("results-empty").hidden = results.length > 0;
}

function readParty() {
  const data = JSON.parse(localStorage.getItem(storageKey));
  const party = data?.party;
  const round = party?.round;
  const view = party?.audienceView ?? "leaderboard";
  resultsPanel.hidden = view !== "results";
  leaderboardPanel.hidden = view !== "leaderboard";
  crowdPanel.hidden = view !== "discussion";
  codePanel.hidden = view !== "code";
  welcomeCode.hidden = view === "code";
  partyName.textContent = party?.name ?? "";
  roundLabel.textContent = round ? [round.category, round.answerType].filter(Boolean).join(" · ") : "";
  renderResults(party?.results ?? []);
  crowdTitle.textContent = round?.crowdMode === "joke" ? "Dad joke" : "Discussion";
  crowdCard.textContent = round?.crowdCard || "Waiting for a discussion starter.";
  const categories = data?.themedBoardCategories ?? themedCategories;
  document.getElementById("player-categories").replaceChildren(...categories.map(category => {
    const item = resultItem("");
    const title = document.createElement("strong");
    title.textContent = category;
    item.append(title);
    if (Object.hasOwn(themeDescriptions, category)) {
      const description = document.createElement("span");
      description.textContent = themeDescriptions[category];
      item.append(description);
    }
    return item;
  }));
  renderBoard(party?.board ?? createBoard(categories), party?.teams ?? [], party?.roll, party?.order?.[party.turnIndex ?? 0], party?.boardWinner);
}

window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) readParty();
});
readParty();

const tips = [...document.getElementById("tip-rotation").children];
let tipIndex = 0;
setInterval(() => {
  tips[tipIndex].hidden = true;
  tipIndex = (tipIndex + 1) % tips.length;
  tips[tipIndex].hidden = false;
}, 12_000);
