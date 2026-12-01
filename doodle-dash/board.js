export const lastSquare = 23;

export function createBoard(categories) {
  return Array.from({ length: lastSquare + 1 }, (_, index) =>
    index === 0 || index === lastSquare ? null : categories[(index - 1) % categories.length] ?? null);
}

export function renderBoard(board, teams, roll) {
  const categories = [...new Set(board.filter(Boolean))];
  const squares = document.getElementById("board-squares");
  squares.replaceChildren(...board.map((category, index) => {
    const square = document.createElement("li");
    const row = Math.floor(index / 6);
    const column = index % 6;
    square.style.gridRow = row + 1;
    square.style.gridColumn = row % 2 ? 6 - column : column + 1;
    square.className = category ? "square-" + categories.indexOf(category) % 7 : "special-square";
    const title = document.createElement("strong");
    title.textContent = index === 0 ? "Start" : index === lastSquare ? "Finish" : index + 1;
    square.append(title);
    if (category) {
      const label = document.createElement("span");
      label.textContent = category;
      square.append(label);
    }
    for (const team of teams.filter(team => (team.position ?? 0) === index)) {
      const marker = document.createElement("span");
      marker.className = "team-piece";
      marker.textContent = team.name;
      square.append(marker);
    }
    return square;
  }));
  document.getElementById("board-legend").replaceChildren(...categories.map((category, index) => {
    const item = document.createElement("li");
    item.className = "square-" + index % 7;
    item.textContent = category;
    return item;
  }));
  const landing = roll && (board[roll.position] || (roll.position === lastSquare ? "Finish" : "Choose a category"));
  document.getElementById("roll-status").textContent = roll
    ? `${roll.team} rolled ${roll.die} · square ${roll.position + 1} · ${landing}`
    : "";
}
