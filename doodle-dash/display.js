import { themedCategories, themeDescriptions } from "./themed-prompts.js";
import { createBoard, renderBoard } from "./board.js?v=3d-die-framing";

import { rolling } from "./die.js?v=3d-die-framing";

const storageKey = "doodle-dash-v1";
const partyName = document.getElementById("party");
const roundLabel = document.getElementById("round");
const crowdPanel = document.getElementById("crowd-panel");
const crowdTitle = document.getElementById("crowd-title");
const crowdCard = document.getElementById("crowd-card");
const resultsPanel = document.getElementById("results-panel");
const codePanel = document.getElementById("code-panel");
const welcomeCode = document.getElementById("welcome-code");
welcomeCode.replaceChildren(...[...codePanel.children].map(node => node.cloneNode(true)));

function resultItem(text) {
  const item = document.createElement("li");
  item.textContent = text;
  return item;
}

function renderResults(results) {
  document.getElementById("completed-rounds").replaceChildren(...results.slice().reverse().map(
    ({ artist, prompt, winner, guessed, drawingTeam }) =>
      resultItem(`${drawingTeam ?? "@" + artist} drew “${prompt}” · ${winner ? (guessed ? "Solved" : "Point awarded") + " · " + winner : "Missed"}`)));
  document.getElementById("results-empty").hidden = results.length > 0;
}

const dieMessage = document.getElementById("die-message");
let revealTimer;

function showBoard(board, party) {
  clearTimeout(revealTimer);
  const roll = party?.roll;
  const busy = rolling(roll);
  renderBoard(board, party?.teams ?? [], roll, party?.order?.[party.turnIndex ?? 0], party?.boardWinner, party?.lastDie, party?.lastMove);
  const value = roll?.die ?? party?.lastDie;
  dieMessage.textContent = busy ? roll.team + " is rolling…" : value ? "Rolled " + value : "Waiting for a roll";
  if (busy) revealTimer = setTimeout(() => showBoard(board, party), roll.revealAt - Date.now() + 16);
}

function readParty() {
  const data = JSON.parse(localStorage.getItem(storageKey));
  const party = data?.party;
  const round = party?.round;
  const view = party?.audienceView ?? "results";
  resultsPanel.hidden = view === "discussion" || view === "code";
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
  showBoard(party?.board ?? createBoard(categories), party);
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
