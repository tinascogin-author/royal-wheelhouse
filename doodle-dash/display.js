import { themedCategories, themeDescriptions } from "./themed-prompts.js";
import { createBoard, paintDie, renderBoard } from "./board.js?v=tabletop";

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

const die = document.getElementById("board-die");
const dieMessage = document.getElementById("die-message");
let lastAnimatedRoll;
let rollAnimation;
let boardState;

function showBoard() {
  const { board, party } = boardState;
  renderBoard(board, party?.teams ?? [], party?.roll, party?.order?.[party.turnIndex ?? 0], party?.boardWinner, party?.lastDie, party?.lastMove);
  const value = party?.roll?.die ?? party?.lastDie;
  dieMessage.textContent = value ? "Rolled " + value : "Waiting for a roll";
}

function updateBoard(board, party, animate) {
  boardState = { board, party };
  const roll = party?.roll;
  if (rollAnimation && roll?.id === lastAnimatedRoll) return;
  if (rollAnimation) {
    clearInterval(rollAnimation);
    rollAnimation = null;
    die.classList.remove("is-rolling");
  }
  if (!animate || !roll?.id || roll.id === lastAnimatedRoll || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    if (roll) lastAnimatedRoll = roll.id;
    showBoard();
    return;
  }

  lastAnimatedRoll = roll.id;
  renderBoard(board, party.teams ?? [], null, party.order?.[party.turnIndex ?? 0], null, null, party.lastMove);
  dieMessage.textContent = roll.team + " is rolling…";
  die.setAttribute("aria-label", "Die rolling");
  die.classList.add("is-rolling");
  const frames = [2, 5, 3, 6, 1, 4, 2, 5];
  let frame = 0;
  paintDie(die, frames[frame++]);
  rollAnimation = setInterval(() => {
    if (frame < frames.length) {
      paintDie(die, frames[frame++]);
      return;
    }
    clearInterval(rollAnimation);
    rollAnimation = null;
    die.classList.remove("is-rolling");
    showBoard();
  }, 115);
}

function readParty(animate = false) {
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
  updateBoard(party?.board ?? createBoard(categories), party, animate);
}

window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) readParty(true);
});
readParty();

const tips = [...document.getElementById("tip-rotation").children];
let tipIndex = 0;
setInterval(() => {
  tips[tipIndex].hidden = true;
  tipIndex = (tipIndex + 1) % tips.length;
  tips[tipIndex].hidden = false;
}, 12_000);
