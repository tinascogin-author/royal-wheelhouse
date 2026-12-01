export const lastSquare = 23;
export const collectibles = [
  ["duck", "Duck"], ["car", "Retro car"], ["mushroom", "Toadstool"],
  ["skate", "Roller skate"], ["cat", "Sleeping cat"], ["telephone", "Rotary telephone"],
  ["pencil", "Pencil"], ["star", "Star"],
];

const path = [
  [9, 16], [24, 12], [39, 14], [54, 19], [70, 17], [86, 13],
  [92, 32], [77, 39], [61, 37], [46, 33], [30, 36], [14, 39],
  [8, 59], [23, 63], [39, 59], [55, 56], [70, 60], [86, 62],
  [92, 81], [77, 87], [61, 83], [45, 79], [29, 84], [12, 87],
];

let previousBoard;
let previousMove;
const namespace = "http://www.w3.org/2000/svg";
const categoryColors = {
  "What the Actual Fantasy?!": "#e9b84d",
  "Morbid Curiosities": "#3b8176",
  "Questionable Realities": "#d77b45",
  "Nostalgically Evil": "#96a057",
  "Glorious Nonsense": "#e29287",
};

export function createBoard(categories) {
  return Array.from({ length: lastSquare + 1 }, (_, index) =>
    index === 0 || index === lastSquare ? null : categories[(index - 1) % categories.length] ?? null);
}

export function assignedPieces(teams) {
  const used = new Set(teams.map(team => team.piece).filter(Boolean));
  return teams.map(team => {
    if (team.piece) return team.piece;
    const available = collectibles.find(([id]) => !used.has(id))?.[0];
    if (available) used.add(available);
    return available;
  });
}

export function pieceImage(piece) {
  const image = document.createElement("img");
  image.src = "./pieces/" + piece + ".png";
  image.alt = "";
  image.draggable = false;
  return image;
}

function colorTile(tile, category, index) {
  tile.style.setProperty("--tile-color", categoryColors[category] ?? `hsl(${index * 137.508 % 360} 42% 73%)`);
}

export function paintDie(die, value) {
  die.dataset.face = value ?? "";
  die.firstElementChild.textContent = value ?? "—";
}

function positionFrame([x, y], jump = 0) {
  return { left: x + "%", top: y + "%", transform: `translate(-50%, calc(-50% - ${jump}px))` };
}

function hop(marker, move, destination) {
  const frames = [positionFrame(path[move.from])];
  for (let step = move.from + 1; step <= move.to; step++) {
    const [x, y] = path[step - 1];
    const [nextX, nextY] = path[step];
    frames.push(positionFrame([(x + nextX) / 2, (y + nextY) / 2], 15));
    frames.push(positionFrame(step === move.to ? destination : path[step]));
  }
  const animation = marker.animate(frames, { duration: Math.max(1, move.to - move.from) * 190, easing: "linear" });
  animation.onfinish = () => marker.animate([{ filter: "brightness(1.35)" }, { filter: "brightness(1)" }], { duration: 360 });
}

function renderTrack(board, teams, pending, active, winner, move) {
  const categories = [...new Set(board.filter(Boolean))];
  const squares = document.getElementById("board-squares");
  const tokens = document.getElementById("board-tokens");
  const rail = document.getElementById("board-rail");
  rail.setAttribute("d", path.map(([x, y], index) => (index ? "L" : "M") + x * 10 + " " + y * 4).join(" "));
  squares.replaceChildren(...board.map((category, index) => {
    const tile = document.createElement("li");
    const [x, y] = path[index];
    tile.style.left = x + "%";
    tile.style.top = y + "%";
    tile.style.setProperty("--tilt", [-6, 3, -3, 5, -4, 2][index % 6] + "deg");
    tile.className = "track-square";
    if (category) colorTile(tile, category, categories.indexOf(category));
    else tile.classList.add("special-square");
    if (pending === index) tile.classList.add("pending-square");
    const label = index === 0 ? "Start" : index === lastSquare ? "Finish" : String(index + 1);
    tile.setAttribute("aria-label", [label, category, pending === index ? "Pending landing" : ""].filter(Boolean).join(" · "));
    tile.textContent = label;
    return tile;
  }));

  const pieces = assignedPieces(teams);
  const markers = [];
  const moving = previousBoard && move?.id && move.id !== previousMove && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  board.forEach((_, index) => {
    const occupants = teams.filter(team => (team.position ?? 0) === index);
    occupants.forEach((team, slot) => {
      const piece = pieces[teams.indexOf(team)];
      if (!piece) return;
      const marker = document.createElement("span");
      marker.className = "board-piece";
      if (team.name === active && !winner) marker.classList.add("active-piece");
      marker.title = team.name;
      marker.setAttribute("aria-label", team.name);
      marker.setAttribute("role", "img");
      marker.append(pieceImage(piece));
      const [x, y] = path[index];
      const wide = occupants.length > 4;
      const cols = Math.min(occupants.length, wide ? 4 : 3);
      const destination = [
        x + ((slot % cols) - (Math.min(cols, occupants.length - Math.floor(slot / cols) * cols) - 1) / 2) * 3.1,
        y + (Math.floor(slot / cols) - (Math.ceil(occupants.length / cols) - 1) / 2) * 6.1 + 1,
      ];
      Object.assign(marker.style, positionFrame(destination));
      markers.push({ marker, destination, team });
    });
  });
  tokens.replaceChildren(...markers.map(({ marker }) => marker));
  if (moving) {
    const match = markers.find(({ team }) => team.name === move.team);
    if (match) hop(match.marker, move, match.destination);
  }
  document.getElementById("board-legend").replaceChildren(...categories.map((category, index) => {
    const item = document.createElement("li");
    colorTile(item, category, index);
    item.textContent = category;
    return item;
  }));
  previousMove = move?.id;
}

export function renderBoard(board, teams, roll, active, winner, lastDie, move) {
  const die = document.getElementById("board-die");
  const value = roll?.die ?? lastDie;
  paintDie(die, value);
  const result = value ? "Die rolled " + value : "Die has not been rolled";
  die.setAttribute("aria-label", die.tagName === "BUTTON" ? "Roll die. " + result : result);

  const pending = roll?.pending ? roll.position : null;
  const signature = JSON.stringify([board, teams, pending, active, winner, move?.id]);
  if (signature !== previousBoard) {
    renderTrack(board, teams, pending, active, winner, move);
    previousBoard = signature;
  }
  const status = document.getElementById("roll-status");
  status.classList.toggle("board-victory", Boolean(winner));
  const landing = roll && (board[roll.position] || (roll.position === lastSquare ? "Finish · choose a category" : "Choose a category"));
  status.textContent = winner ? `${winner} wins!` : roll
    ? `${roll.team} rolled ${roll.die} · aiming for square ${roll.position + 1} · ${landing}`
    : active ? `${active} is up.` : "";
}
