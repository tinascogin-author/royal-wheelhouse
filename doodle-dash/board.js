export const lastSquare = 23;

const pieces = [
  ["car", "M3 16v-4l4-1 3-5h9l4 5 4 2v3H3m7-5h12M8 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4m14 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4"],
  ["duck", "M6 12c2 1 4 2 7 1-2-3 0-8 4-8 3 0 4 2 4 4l5 1-4 3c3 7-3 10-9 9-5-1-9-4-7-10m6 5q4 3 7 0m-1-8h.1"],
  ["cat", "M6 12 5 4l7 5h5l7-5-1 8c4 7-2 11-8 11S2 19 6 12m4 3h.1m10 0h.1m-7 3 2 1 2-1m-9 1-5-1m20 1 4-1"],
  ["mushroom", "M3 15C5 3 21 1 27 15c-5 3-19 3-24 0m9 2-1 7h8l-2-7M10 9h.1m7-2h.1m4 5h.1"],
  ["striped cat", "M6 12 5 4l7 5h5l7-5-1 8c4 7-2 11-8 11S2 19 6 12m4 3h.1m10 0h.1m-7 3 2 1 2-1M13 9l1 3m2-3 1 3"],
  ["roller skate", "M7 3h10v9l7 3q4 1 3 5H5V9l2-6m3 6h7m-7 3h7M8 21a2 2 0 1 0 0 4 2 2 0 0 0 0-4m13 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4"],
];

export function createBoard(categories) {
  return Array.from({ length: lastSquare + 1 }, (_, index) =>
    index === 0 || index === lastSquare ? null : categories[(index - 1) % categories.length] ?? null);
}

function colorTile(tile, index) {
  tile.classList.add("square-" + index);
  if (index >= 7) tile.style.backgroundColor = `hsl(${index * 137.508 % 360} 70% 78%)`;
}

function teamPiece(team, index) {
  const namespace = "http://www.w3.org/2000/svg";
  const [shape, drawing] = pieces[index % pieces.length];
  const marker = document.createElement("span");
  marker.className = "team-piece piece-" + index % pieces.length;
  marker.title = `${team.name} · ${shape}`;
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", "0 0 30 28");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", drawing);
  svg.append(path);
  marker.append(svg, team.name);
  return marker;
}

export function renderBoard(board, teams, roll, active, winner, lastDie) {
  const die = document.getElementById("board-die");
  const value = roll?.die ?? lastDie;
  die.firstElementChild.textContent = value ?? "—";
  const result = value ? "Die rolled " + value : "Die has not been rolled";
  die.setAttribute("aria-label", die.tagName === "BUTTON" ? "Roll die. " + result : result);

  const categories = [...new Set(board.filter(Boolean))];
  const squares = document.getElementById("board-squares");
  squares.replaceChildren(...board.map((category, index) => {
    const square = document.createElement("li");
    const row = Math.floor(index / 6);
    const column = index % 6;
    square.style.gridRow = row + 1;
    square.style.gridColumn = row % 2 ? 6 - column : column + 1;
    square.className = "track-square";
    if (index < lastSquare) square.classList.add(column === 5 ? "track-down" : row % 2 ? "track-left" : "track-right");
    if (category) colorTile(square, categories.indexOf(category));
    else square.classList.add("special-square");
    const pending = roll?.pending && roll.position === index;
    if (pending) square.classList.add("pending-square");
    const label = index === 0 ? "Start" : index === lastSquare ? "Finish" : index + 1;
    square.setAttribute("aria-label", [label, category, pending ? "Pending landing" : ""].filter(Boolean).join(" · "));
    const title = document.createElement("strong");
    title.textContent = label;
    square.append(title);
    teams.forEach((team, teamIndex) => {
      if ((team.position ?? 0) === index) square.append(teamPiece(team, teamIndex));
    });
    return square;
  }));
  document.getElementById("board-legend").replaceChildren(...categories.map((category, index) => {
    const item = document.createElement("li");
    colorTile(item, index);
    item.textContent = category;
    return item;
  }));
  const landing = roll && (board[roll.position] || (roll.position === lastSquare ? "Finish · choose a category" : "Choose a category"));
  document.getElementById("roll-status").textContent = winner ? `${winner} wins!` : roll
    ? `${roll.team} rolled ${roll.die} · aiming for square ${roll.position + 1} · ${landing}`
    : active ? `${active} is up.` : "";
}
