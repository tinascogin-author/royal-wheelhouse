import { assignedPieces, collectibles, createBoard, lastSquare, pieceImage, renderBoard } from "./board.js?v=3d-die-framing";

import { fairDie, rollDuration, rolling } from "./die.js?v=3d-die-framing";
import { answerTypes, themedCategories, themedBanks } from "./themed-prompts.js";

const banks = {
  "Book Titles": ["The Secret Garden", "A Wrinkle in Time", "Charlotte’s Web", "Treasure Island", "The Little Prince", "Anne of Green Gables"],
  "Artwork Titles": ["Mona Lisa", "The Starry Night", "The Scream", "Girl with a Pearl Earring", "American Gothic", "The Great Wave off Kanagawa"],
  "Writing & Storytelling": ["Plot twist", "Cliffhanger", "Writer’s block", "Flashback", "Unreliable narrator", "Happy ending"],
  "Genres, Tropes & Themes": ["Time travel", "Found family", "Haunted house", "Enemies to lovers", "Space opera", "Locked-room mystery"],
  "Art & Illustration": ["Self-portrait", "Watercolor", "Comic strip", "Stick figure", "Color wheel", "Still life"],
  Marketing: ["Book launch", "Book trailer", "Newsletter", "Street team", "Cover reveal", "Book signing"],
  "Editing & Reviewing": ["Red pen", "Beta reader", "Five-star review", "Typo", "Track changes", "Proofreading"],
};

const el = id => document.getElementById(id);
const storageKey = "doodle-dash-v1";
const phases = ["ready", "think", "draw-ready", "draw", "score"];
const timed = new Set(["think", "draw"]);
const makeParty = name => ({ name, competitions: [], results: [], round: null });
const data = JSON.parse(localStorage.getItem(storageKey)) ?? {
  party: makeParty("Doodle Dash Party"), archive: [], competitions: [],
};
const oldBooksCategory = "Books & Titles";
const booksCategory = "Book Titles";
for (const party of [...data.archive, data.party]) {
  for (const round of [...party.results, party.round].filter(Boolean)) {
    if (round.category === oldBooksCategory) round.category = booksCategory;
  }
}
if (data.customPrompts?.[oldBooksCategory]) {
  const existing = new Map();
  for (const prompt of [...banks[booksCategory], ...(data.customPrompts[booksCategory] ?? []), ...data.customPrompts[oldBooksCategory]]) {
    const key = prompt.toLowerCase();
    if (!existing.has(key)) existing.set(key, prompt);
  }
  data.customPrompts[booksCategory] = [...existing.values()].slice(banks[booksCategory].length);
  delete data.customPrompts[oldBooksCategory];
}

const save = () => {
  data.themedBoardCategories = boardCategories();
  localStorage.setItem(storageKey, JSON.stringify(data));
};
const formatHandle = value => value.trim().replace(/^@+/, "").trim();
const setStatus = message => { el("status").textContent = message; };

const audienceView = el("audience-view");
audienceView.value = ["discussion", "code"].includes(data.party.audienceView) ? data.party.audienceView : "results";
audienceView.addEventListener("change", () => {
  data.party.audienceView = audienceView.value;
  save();
});
el("open-cheat-sheet").addEventListener("click", () => el("cheat-sheet").showModal());

const teams = () => data.party.teams ?? [];
const nameKey = name => name.trim().replace(/\s+/g, " ").toLowerCase();

const activeTeam = () => data.party.order?.[data.party.turnIndex ?? 0];

function renderTeams() {
  el("add-team").hidden = Boolean(data.party.order);
  el("draw-order").hidden = Boolean(data.party.order);
  el("draw-order").disabled = teams().length < 2 || Boolean(data.party.round || data.party.roll);
  el("turn-order").replaceChildren(...(data.party.order ?? []).map(name => {
    const item = document.createElement("li");
    item.textContent = name + (name === activeTeam() && !data.party.boardWinner ? " · up now" : "");
    return item;
  }));
  const assigned = assignedPieces(teams());
  el("add-team").hidden = Boolean(data.party.order) || assigned.length >= collectibles.length;
  el("piece-options").replaceChildren(...collectibles.map(([id, name]) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "piece";
    input.value = id;
    input.required = true;
    input.disabled = assigned.includes(id);
    label.append(input, pieceImage(id), name);
    return label;
  }));
  el("teams-empty").hidden = teams().length > 0;
  el("teams").replaceChildren(...teams().map(({name, members}, index) => {
    const row = document.createElement("li");
    if (assigned[index]) row.append(pieceImage(assigned[index]));
    row.append(name + " · " + members.join(", "));
    return row;
  }));
}

el("draw-order").addEventListener("click", () => {
  if (data.party.order || teams().length < 2 || data.party.roll || data.party.round) return;
  const order = teams().map(team => team.name);
  for (let index = order.length - 1; index > 0; index--) {
    const pick = Math.floor(Math.random() * (index + 1));
    [order[index], order[pick]] = [order[pick], order[index]];
  }
  data.party.order = order;
  data.party.turnIndex = 0;
  save();
  renderTeams();
  el("turn-order").animate([{ opacity: .35, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450 });
  refreshBoard();
});
el("add-team").addEventListener("submit", event => {
  event.preventDefault();
  if (data.party.order) return;
  const name = el("team-name").value.trim();
  const members = [1, 2, 3].map(number => formatHandle(el("team-member-" + number).value)).filter(Boolean);
  const keys = members.map(nameKey);
  const existingMembers = new Set(teams().flatMap(team => team.members.map(nameKey)));
  const status = el("team-status");
  if (!name || teams().some(team => nameKey(team.name) === nameKey(name))) {
    status.textContent = "Enter a unique team name.";
    return;
  }
  if (members.length < 2 || new Set(keys).size !== keys.length || keys.some(key => existingMembers.has(key))) {
    status.textContent = "Enter two or three different players who aren’t already on a team.";
    return;
  }
  const piece = new FormData(event.currentTarget).get("piece");
  const assigned = assignedPieces(teams());
  if (!collectibles.some(([id]) => id === piece) || assigned.includes(piece)) {
    status.textContent = "Choose an available game piece.";
    return;
  }
  teams().forEach((team, index) => { team.piece ??= assigned[index]; });
  (data.party.teams ??= []).push({ name, members, piece });
  save();
  renderTeams();
  event.currentTarget.reset();
  refreshBoard();
  status.textContent = name + " added.";
});

const thinkSeconds = 30;
let revealTimer;
function refreshBoard() {
  const { board, roll, round } = data.party;
  clearTimeout(revealTimer);
  if (rolling(roll)) revealTimer = setTimeout(refreshBoard, roll.revealAt - Date.now() + 16);
  el("start-challenge").disabled = !roll || rolling(roll);
  renderBoard(board ?? createBoard(boardCategories()), teams(), roll, activeTeam(), data.party.boardWinner, data.party.lastDie, data.party.lastMove);
  const rollDisabled = !activeTeam() || Boolean(roll || round || data.party.boardWinner);
  el("roll-die").disabled = rollDisabled;
  el("board-die").disabled = rollDisabled;
  el("current-turn").textContent = data.party.boardWinner ? data.party.boardWinner + " wins!" : activeTeam() ? activeTeam() + " is up." : "Add at least two teams and draw turn order.";
  el("undo-roll").hidden = !roll || Boolean(round) || rolling(roll);
  el("turn-roll").textContent = el("roll-status").textContent;
}

function rollDie() {
  const party = data.party;
  const team = teams().find(entry => entry.name === activeTeam());
  if (!team || party.roll || party.round || party.boardWinner) return;
  party.board ??= createBoard(boardCategories());
  const from = team.position ?? 0;
  if (from >= lastSquare) {
    setStatus(team.name + " is already at Finish.");
    return;
  }
  const die = fairDie();
  const previousDie = party.lastDie;
  party.lastDie = die;
  party.roll = { id: crypto.randomUUID(), revealAt: Date.now() + rollDuration, previousDie, team: team.name, die, from, position: Math.min(lastSquare, from + die), pending: true };
  save();
  refreshBoard();
}
el("roll-die").addEventListener("click", rollDie);
el("board-die").addEventListener("click", rollDie);

el("undo-roll").addEventListener("click", () => {
  const { roll, round } = data.party;
  if (!roll || round || rolling(roll)) return;
  data.party.lastDie = roll.previousDie;
  delete data.party.roll;
  save();
  refreshBoard();
});

const categoryNames = () => [...new Set([...themedCategories, ...Object.keys(banks), ...(data.specialCategories ?? [])])];
const isThemed = category => Object.hasOwn(themedBanks, category);
const boardCategories = () => [...new Set([...themedCategories, ...(data.specialCategories ?? [])])]
  .filter(category => categoryPrompts(category).length);
const categoryPrompts = category => {
  const starters = Object.hasOwn(banks, category) ? banks[category] : [];
  const custom = Object.hasOwn(data.customPrompts ?? {}, category) ? data.customPrompts[category] : [];
  const saved = Object.hasOwn(data.promptBanks ?? {}, category) ? data.promptBanks[category] : null;
  const prompts = saved ?? [...(isThemed(category) ? themedBanks[category] : starters), ...custom];
  return prompts.map(prompt => typeof prompt === "string" ? { answer: prompt, type: "" } : prompt);
};

function saveCategoryPrompts(category, prompts) {
  data.promptBanks = { ...data.promptBanks, [category]: prompts };
  save();
}

for (const category of categoryNames()) {
  el("category").add(new Option(category));
  el("prompt-category").add(new Option(category));
}

el("manage-prompts").addEventListener("click", () => {
  el("prompt-library").open = true;
  el("prompt-category").value = el("category").value;
  renderPromptList();
});

el("add-category").addEventListener("submit", event => {
  event.preventDefault();
  const input = el("category-name");
  const name = input.value.trim();
  if (!name || [oldBooksCategory, ...categoryNames()].some(category => category.toLowerCase() === name.toLowerCase())) {
    el("prompt-status").textContent = "Enter a new category name.";
    return;
  }
  (data.specialCategories ??= []).push(name);
  saveCategoryPrompts(name, []);
  el("category").add(new Option(name));
  el("prompt-category").add(new Option(name));
  el("prompt-category").value = name;
  input.value = "";
  renderPromptList();
  refreshBoard();
  el("prompt-status").textContent = `Created ${name}. Add prompts to make it playable.`;
  el("prompt-input").focus();
});

const promptKey = prompt => prompt.trim().replace(/\s+/g, " ").toLowerCase();

el("check-prompt-duplicates").addEventListener("click", () => {
  const category = el("prompt-category").value;
  const prompts = categoryPrompts(category);
  const groups = new Map();
  prompts.forEach((prompt, index) => {
    const key = promptKey(prompt.answer);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(index + 1);
  });
  const duplicates = [...groups.values()].filter(rows => rows.length > 1);
  const matches = el("duplicate-matches");
  matches.replaceChildren(...duplicates.map(rows => {
    const item = document.createElement("li");
    item.textContent = `“${prompts[rows[0] - 1].answer}” · rows ${rows.join(", ")}`;
    return item;
  }));
  matches.hidden = duplicates.length === 0;
  el("duplicate-status").textContent = duplicates.length
    ? `Found ${duplicates.length} duplicate ${duplicates.length === 1 ? "group" : "groups"} in ${category}.`
    : `No duplicates found in ${category}.`;
});

function renderPromptList() {
  el("duplicate-status").textContent = "";
  el("duplicate-matches").hidden = true;
  const category = el("prompt-category").value;
  const prompts = categoryPrompts(category);
  const typed = isThemed(category);
  el("typed-prompt-help").hidden = !typed;
  const items = prompts.map(({ answer, type }, index) => {
    const item = document.createElement("li");
    const form = document.createElement("form");
    form.className = "edit-prompt";
    const input = document.createElement("input");
    input.value = answer;
    input.required = true;
    input.setAttribute("aria-label", `Edit prompt: ${answer}`);
    const typeSelect = document.createElement("select");
    typeSelect.setAttribute("aria-label", "Answer type");
    typeSelect.add(new Option("Select answer type", ""));
    for (const label of answerTypes) typeSelect.add(new Option(label));
    typeSelect.value = type;
    typeSelect.required = typed;
    const update = document.createElement("button");
    update.type = "submit";
    update.textContent = "Save changes";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove prompt: ${answer}`);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const replacement = input.value.trim();
      if (typed && !answerTypes.includes(typeSelect.value)) {
        el("prompt-status").textContent = "Select an answer type.";
        return;
      }
      const key = promptKey(replacement);
      const duplicates = prompts.filter((_, position) => position !== index);
      if (!replacement || duplicates.some(entry => promptKey(entry.answer) === key)) {
        el("prompt-status").textContent = "Enter a non-empty prompt that isn’t already in this category.";
        return;
      }
      saveCategoryPrompts(category, prompts.with(index, { answer: replacement, type: typed ? typeSelect.value : type }));
      renderPromptList();
      el("prompt-status").textContent = "Prompt updated.";
    });
    remove.addEventListener("click", () => {
      if (!confirm(`Remove “${answer}” from future draws?`)) return;
      saveCategoryPrompts(category, prompts.toSpliced(index, 1));
      renderPromptList();
      el("prompt-status").textContent = "Prompt removed.";
    });
    form.append(input);
    if (typed) form.append(typeSelect);
    form.append(update, remove);
    item.append(form);
    return item;
  });
  el("prompt-list").replaceChildren(...items);
  el("prompts-empty").hidden = prompts.length > 0;
}

el("prompt-category").addEventListener("change", () => {
  el("prompt-status").textContent = "";
  renderPromptList();
});
el("add-prompts").addEventListener("submit", event => {
  event.preventDefault();
  const category = el("prompt-category").value;
  const input = el("prompt-input");
  const seen = new Set(categoryPrompts(category).map(({ answer }) => promptKey(answer)));
  const additions = [];
  for (const line of input.value.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [answer, type = "", ...extra] = (isThemed(category) ? line.split("|") : [line]).map(part => part.trim());
    if (!answer || (isThemed(category) && (extra.length || !answerTypes.includes(type)))) {
      el("prompt-status").textContent = "Enter one Answer | Type per line using one of the four listed types.";
      return;
    }
    const key = promptKey(answer);
    if (seen.has(key)) continue;
    additions.push({ answer, type });
    seen.add(key);
  }
  if (additions.length) {
    saveCategoryPrompts(category, [...categoryPrompts(category), ...additions]);
    input.value = "";
    renderPromptList();
  }
  el("prompt-status").textContent = additions.length
    ? `Added ${additions.length} to ${category}.`
    : "Enter at least one new prompt.";
});

function renderRound() {
  const { round, name } = data.party;
  const phase = round?.phase;
  el("party").textContent = name;
  el("round").textContent = round ? `${round.team ?? "@" + round.artist} · ${round.category}` : "Ready to doodle?";
  el("phase").textContent = ({
    ready: "Send the prompt privately", think: "Think", "draw-ready": "Ready to draw", draw: "Draw and guess", score: "Round complete",
  })[phase] ?? "Set up a round to begin.";
  el("instruction").textContent = ({
    ready: "DM the artist before starting the timer.",
    draw: "Draw in Discord Whiteboard while your teammates guess. End the round when they solve it.",
  })[phase] ?? "";
  const advance = el("advance");
  advance.hidden = !round || phase === "score";
  advance.textContent = ({
    ready: "Go · Think", think: "End thinking", "draw-ready": "Go · Draw and guess", draw: "End round",
  })[phase] ?? "";
  el("setup").hidden = Boolean(round);
  const privatePrompt = el("private");
  privatePrompt.hidden = phase !== "ready";
  privatePrompt.open = false;
  el("prompt").textContent = phase === "ready" ? [round.prompt, round.answerType].filter(Boolean).join(" · ") : "";
  el("score").hidden = phase !== "score";
  el("legacy-score").hidden = Boolean(round?.team);
  el("no-guess").textContent = round?.team ? "Miss · pass turn" : "No correct guess · award artist";
  el("crowd-controls").hidden = !["draw-ready", "draw"].includes(phase);
  el("crowd-mode").value = round?.crowdMode ?? "off";
  renderCrowdCard(round);
  refreshBoard();
  updateClock();
}

function moveTo(phase, started = Date.now()) {
  data.party.round.phase = phase;
  data.party.round.deadline = timed.has(phase) ? started + (phase === "think" ? thinkSeconds : 60) * 1000 : null;
  save();
  renderRound();
}

function updateClock() {
  const round = data.party.round;
  const remaining = round?.deadline ? Math.max(0, Math.ceil((round.deadline - Date.now()) / 1000)) : null;
  if (remaining === 0) {
    moveTo(phases[phases.indexOf(round.phase) + 1], round.deadline);
    return;
  }
  const seconds = remaining ?? (round?.phase === "score" ? 0 : ["ready", "think"].includes(round?.phase) ? thinkSeconds : 60);
  const display = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  if (el("clock").textContent !== display) el("clock").textContent = display;
}

function standings(results) {
  const counts = new Map();
  for (const { winner, drawingTeam } of results) {
    if (!winner) continue;
    const label = drawingTeam ? winner : "@" + winner;
    const key = (drawingTeam ? "team:" : "player:") + winner.toLowerCase();
    const entry = counts.get(key) ?? { winner: label, points: 0 };
    entry.points++;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.points - a.points || a.winner.localeCompare(b.winner));
}

function renderResults() {
  const { results } = data.party;
  el("results").replaceChildren(...results.map(({ artist, prompt, winner, guessed, drawingTeam }) => {
    const item = document.createElement("li");
    item.textContent = `${drawingTeam ?? "@" + artist} drew “${prompt}” · ${winner ? "Solved · " + winner : "Missed"}`;
    return item;
  }));
  el("copy-results").disabled = results.length === 0;
  el("competitions").replaceChildren(...data.competitions.map(competition => {
    const row = document.createElement("div");
    row.className = "competition";
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = data.party.competitions.includes(competition.id);
    check.addEventListener("change", () => {
      data.party.competitions = data.party.competitions.filter(id => id !== competition.id);
      if (check.checked) data.party.competitions.push(competition.id);
      save();
      renderResults();
    });
    label.append(check, " ", competition.name);
    const results = [...data.archive, data.party]
      .filter(party => party.competitions.includes(competition.id))
      .flatMap(party => party.results.slice(competition.baselines[party.id] ?? 0));
    const board = document.createElement("p");
    board.textContent = standings(results).map(({ winner, points }) => `${winner} · ${points}`).join("  |  ") || "No points yet";
    const reset = document.createElement("button");
    reset.textContent = "Reset leaderboard";
    reset.addEventListener("click", () => {
      if (!confirm(`Reset the standings for ${competition.name}?`)) return;
      competition.baselines = Object.fromEntries([...data.archive, data.party].map(party => [party.id, party.results.length]));
      save();
      renderResults();
    });
    row.append(label, board, reset);
    return row;
  }));
}

function score(guessed) {
  const { round, results, roll, order } = data.party;
  if (round?.phase === "score" && round.team && roll?.pending) {
    const team = teams().find(team => team.name === round.team);
    if (guessed) {
      team.position = roll.position;
      data.party.lastMove = { id: roll.id ?? crypto.randomUUID(), team: team.name, from: roll.from, to: roll.position };
      if (team.position === lastSquare) data.party.boardWinner = team.name;
    }
    results.push({ category: round.category, prompt: round.prompt, answerType: round.answerType,
      drawingTeam: team.name, winner: guessed ? team.name : null, guessed });
    data.party.round = null;
    delete data.party.roll;
    if (!data.party.boardWinner) data.party.turnIndex = (data.party.turnIndex + 1) % order.length;
    save();
    renderTeams();
    renderRound();
    renderResults();
    setStatus(guessed ? team.name + " earned the move." : team.name + " stays put.");
    return;
  }
  if (round?.phase !== "score") return;
  const winner = round.team ?? (guessed ? formatHandle(el("guesser").value) : round.artist);
  if (!winner || (round.team && !teams().some(team => team.name === winner))) { setStatus(round.team ? "Select the team that guessed correctly." : "Enter the guesser’s handle."); return; }
  if (!round.team && guessed && winner.toLowerCase() === round.artist.toLowerCase()) {
    setStatus("Enter the handle of the person who guessed the artist’s prompt.");
    return;
  }
  results.push({ artist: round.artist, category: round.category, prompt: round.prompt, answerType: round.answerType, winner, guessed, drawingTeam: round.team });
  data.party.round = null;
  delete data.party.roll;
  el("guesser").value = "";
  save();
  renderRound();
  renderResults();
  setStatus(`${round.team ? winner : "@" + winner} earned one useless point.`);
}

async function copy(value, message) {
  try {
    await navigator.clipboard.writeText(value);
    setStatus(message);
  } catch {
    window.prompt("Copy this text", value);
  }
}

const crowdCards = {
  discussion: [
    "Which fictional world would you visit for a weekend?",
    "What book would you hand to someone who says they don’t like reading?",
    "Which everyday object would make the worst magical artifact?",
    "What’s a trope you’ll never get tired of?",
  ],
  joke: [
    "Why did the pencil quit? It felt pointless.",
    "Why was the book cold? It left its jacket at home.",
    "Why did the illustrator bring a ladder? They wanted to draw on a higher level.",
    "Why do writers carry notebooks? Because ideas don’t come with a save button.",
  ],
};

const discussionCards = () => [...crowdCards.discussion, ...(data.discussionStarters ?? [])];

function renderDiscussionList() {
  el("discussion-list").replaceChildren(...discussionCards().map(card => {
    const item = document.createElement("li");
    item.textContent = card;
    return item;
  }));
}

function renderCrowdCard(round) {
  el("crowd-preview").textContent = round?.crowdCard ?? "";
  el("next-crowd-card").disabled = !round?.crowdCard;
}

el("add-discussion").addEventListener("submit", event => {
  event.preventDefault();
  const input = el("discussion-input");
  const card = input.value.trim();
  if (!card) return;
  if (discussionCards().some(existing => existing.toLowerCase() === card.toLowerCase())) {
    el("discussion-status").textContent = "That discussion starter is already on the list.";
    return;
  }
  (data.discussionStarters ??= []).push(card);
  save();
  renderDiscussionList();
  input.value = "";
  input.focus();
  el("discussion-status").textContent = "Discussion starter added.";
});

function changeCrowdCard() {
  const round = data.party.round;
  if (!round || !["draw-ready", "draw"].includes(round.phase)) return;
  const mode = el("crowd-mode").value;
  const cards = mode === "discussion" ? discussionCards() : crowdCards[mode];
  const index = ((round.crowdIndex ?? (data.party.results.length - 1)) + 1) % (cards?.length ?? 1);
  round.crowdMode = mode;
  round.crowdIndex = cards ? index : -1;
  round.crowdCard = cards?.[index] ?? "";
  renderCrowdCard(round);
  save();
}
el("crowd-mode").addEventListener("change", changeCrowdCard);
el("next-crowd-card").addEventListener("click", changeCrowdCard);

el("setup").addEventListener("submit", event => {
  event.preventDefault();
  if (data.party.round || rolling(data.party.roll)) return;
  const team = teams().find(team => team.name === activeTeam());
  if (team?.name !== data.party.roll?.team || !data.party.roll) {
    setStatus("Roll the die for the drawing team first.");
    return;
  }
  const category = el("category").value;
  const landedCategory = data.party.board[data.party.roll.position];
  if (landedCategory && category !== landedCategory && categoryPrompts(landedCategory).length) {
    setStatus("Select " + landedCategory + " for this square.");
    return;
  }
  const bank = categoryPrompts(category);
  if (!bank.length) {
    setStatus("Add prompts to this category before spinning.");
    return;
  }
  const used = new Set(data.party.results.filter(result => result.category === category).map(result => result.prompt));
  const available = bank.filter(({ answer }) => !used.has(answer));
  const pool = available.length ? available : bank;
  const entry = pool[Math.floor(Math.random() * pool.length)];
  const cards = discussionCards();
  const crowdIndex = data.party.results.length % cards.length;
  data.party.round = {
    team: team.name, category, prompt: entry.answer, answerType: entry.type,
    phase: "ready", deadline: null, crowdMode: "discussion", crowdIndex, crowdCard: cards[crowdIndex],
  };
  setStatus("");
  save();
  renderRound();
});
el("advance").addEventListener("click", () => {
  const phase = data.party.round?.phase;
  if (phase && phase !== "score") moveTo(phases[phases.indexOf(phase) + 1]);
});
el("copy-prompt").addEventListener("click", () => copy(data.party.round.prompt, "Prompt copied for the artist’s DM."));
el("score").addEventListener("submit", event => { event.preventDefault(); score(true); });
el("no-guess").addEventListener("click", () => score(false));
el("add-competition").addEventListener("submit", event => {
  event.preventDefault();
  const input = el("competition-name");
  const name = input.value.trim();
  if (!name) return;
  if (data.competitions.some(item => item.name.toLowerCase() === name.toLowerCase())) {
    setStatus("That competition already exists.");
    return;
  }
  const id = crypto.randomUUID();
  data.competitions.push({ id, name, baselines: {} });
  data.party.competitions.push(id);
  input.value = "";
  save();
  renderResults();
});
const partyDialog = el("party-dialog");
const partyNameInput = el("party-name");
el("new-party").addEventListener("click", () => {
  partyNameInput.value = "Doodle Dash Party";
  partyNameInput.setCustomValidity("");
  el("unfinished-round").hidden = !data.party.round;
  partyDialog.showModal();
  partyNameInput.select();
});
el("cancel-party").addEventListener("click", () => partyDialog.close());
partyNameInput.addEventListener("input", () => partyNameInput.setCustomValidity(""));
el("party-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = partyNameInput.value.trim();
  if (!name) {
    partyNameInput.setCustomValidity("Enter a party name.");
    partyNameInput.reportValidity();
    return;
  }
  partyDialog.close();
  if (data.party.results.length) {
    data.party.round = null;
    data.archive.push(data.party);
  }
  data.party = { ...makeParty(name), id: crypto.randomUUID() };
  audienceView.value = "results";
  el("team-status").textContent = "";
  renderTeams();
  el("guesser").value = "";
  setStatus("");
  save();
  renderRound();
  renderResults();
});
el("copy-results").addEventListener("click", () => {
  const { name, results } = data.party;
  const scoreboard = standings(results).map(({ winner, points }) => `${winner} — ${points}`);
  const rounds = results.map(({ artist, drawingTeam, category, prompt, winner }) => `${drawingTeam ?? artist} drew “${prompt}” [${category}] · ${winner ?? "Missed"}`);
  copy([name, "", "Useless points", ...scoreboard, "", "Rounds", ...rounds].join("\n"), "Party results copied for Discord.");
});

data.party.id ??= crypto.randomUUID();
if (data.party.roll && !data.party.roll.pending && !data.party.round) {
  const team = teams().find(team => team.name === data.party.roll.team);
  if (team) team.position = data.party.roll.from;
  delete data.party.roll;
}
if (["post", "guess"].includes(data.party.round?.phase)) {
  data.party.round.phase = "score";
  data.party.round.deadline = null;
}
save();
renderTeams();
renderRound();
renderResults();
renderDiscussionList();
renderPromptList();
setInterval(updateClock, 200);
