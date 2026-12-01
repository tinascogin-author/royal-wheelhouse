export const answerTypes = ["Book Title", "Author", "Artist", "Artwork"];

const themes = [
  ["What the Actual Fantasy?!", "Magic, mythology, fantastical creatures and legendary adventures.", [
    "The Hobbit;The Lord of the Rings;The Lion, the Witch and the Wardrobe;The Lightning Thief;The Name of the Wind;The Last Unicorn;The Golden Compass;The Neverending Story;A Game of Thrones;The Sword in the Stone;The Priory of the Orange Tree;The Wizard of Oz",
    "J.R.R. Tolkien;C.S. Lewis;Brandon Sanderson;George R.R. Martin;Rick Riordan;Ursula K. Le Guin",
    "Boris Vallejo;Frank Frazetta;Alan Lee;John Howe;Arthur Rackham;John William Waterhouse",
    "The Birth of Venus;The Lady of Shalott;Saint George and the Dragon (Raphael);The Fairy Feller's Master-Stroke;The Unicorn in Captivity;The Great Red Dragon and the Woman Clothed with the Sun",
  ]],
  ["Morbid Curiosities", "Horror, murder, monsters, mystery and the deliciously macabre.", [
    "Dracula;Frankenstein;The Shining;Pet Sematary;The Picture of Dorian Gray;The Silence of the Lambs;Murder on the Orient Express;The Hound of the Baskervilles;The Tell-Tale Heart;The Fall of the House of Usher;The Phantom of the Opera;The Strange Case of Dr Jekyll and Mr Hyde",
    "Stephen King;Edgar Allan Poe;Mary Shelley;Bram Stoker;Agatha Christie;H.P. Lovecraft",
    "Edvard Munch;Francisco Goya;Hieronymus Bosch;H.R. Giger;Edward Gorey;Henry Fuseli",
    "The Scream;The Nightmare;Saturn Devouring His Son;The Triumph of Death;The Garden of Earthly Delights;The Isle of the Dead",
  ]],
  ["Questionable Realities", "Science fiction, surrealism, alternate worlds and things that break your brain.", [
    "The Time Machine;The Invisible Man;The War of the Worlds;Dune;The Hitchhiker's Guide to the Galaxy;Do Androids Dream of Electric Sheep?;The Martian;Fahrenheit 451;1984;Brave New World;Journey to the Center of the Earth;Twenty Thousand Leagues Under the Seas",
    "H.G. Wells;Jules Verne;Isaac Asimov;Philip K. Dick;George Orwell;Ray Bradbury",
    "Salvador Dalí;René Magritte;M.C. Escher;Pablo Picasso;Yayoi Kusama;Max Ernst",
    "The Persistence of Memory;The Son of Man;Relativity;Drawing Hands;The Elephants;The False Mirror",
  ]],
  ["Nostalgically Evil", "Childhood nightmares, sinister fairy tales and things that traumatized generations.", [
    "Hansel and Gretel;Little Red Riding Hood;Snow White;Sleeping Beauty;Rumpelstiltskin;The Pied Piper of Hamelin;The Witches;Coraline;The Bad Seed;The Snow Queen;The Little Mermaid;Bluebeard",
    "The Brothers Grimm;Hans Christian Andersen;Roald Dahl;R.L. Stine;Neil Gaiman;Charles Perrault",
    "Tim Burton;Gustave Doré;Kay Nielsen;Edmund Dulac;John Tenniel;Maurice Sendak",
    "The Ghost of a Flea;The Headless Horseman Pursuing Ichabod Crane;The Witches' Sabbath (Goya);The Gashlycrumb Tinies;Where the Wild Things Are (illustrations);The Sleeping Gypsy",
  ]],
  ["Glorious Nonsense", "Absurdity, satire, whimsy, silliness and things that have absolutely no business making sense.", [
    "Alice's Adventures in Wonderland;Through the Looking-Glass;The Cat in the Hat;Green Eggs and Ham;The Very Hungry Caterpillar;Good Omens;Mort;Guards! Guards!;Gulliver's Travels;Don Quixote;The Princess Bride;The Hundred-Year-Old Man Who Climbed Out the Window and Disappeared",
    "Terry Pratchett;Douglas Adams;Lewis Carroll;Dr. Seuss;Oscar Wilde;P.G. Wodehouse",
    "Andy Warhol;Bob Ross;Banksy;Keith Haring;Giuseppe Arcimboldo;Marcel Duchamp",
    "Dogs Playing Poker;Campbell's Soup Cans;The Treachery of Images;Fountain;L.H.O.O.Q.;The Lobster Telephone",
  ]],
];

export const themedCategories = themes.map(([name]) => name);
export const themeDescriptions = Object.fromEntries(themes.map(([name, description]) => [name, description]));
export const themedBanks = Object.fromEntries(themes.map(([name, , groups]) => [
  name,
  groups.flatMap((answers, index) => answers.split(";").map(answer => ({ answer, type: answerTypes[index] }))),
]));
