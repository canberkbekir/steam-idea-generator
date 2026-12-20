// Built-in word pools. Genre and theme entries are based on Steam store tags.
// Twist, emotion, mechanic and art pools are design-practice prompts.
// Add your own words in the app's "Word pools" panel; they are stored in the browser.

const CATEGORIES = {
  genre: {
    label: "Genre",
    builtIn: [
      "Action", "Adventure", "RPG", "Strategy", "Simulation", "Puzzle",
      "Platformer", "Roguelike", "Roguelite", "Metroidvania", "Souls-like",
      "Deckbuilding", "Card Game", "City Builder", "Colony Sim", "Farming Sim",
      "Survival", "Survival Horror", "Visual Novel", "Tower Defense", "Racing",
      "Sports", "Fighting", "Rhythm", "Shoot 'Em Up", "Bullet Hell",
      "Hack and Slash", "Immersive Sim", "Stealth", "Life Sim", "Dating Sim",
      "Management", "Automation", "Sandbox", "Open World", "Walking Simulator",
      "Point & Click", "Hidden Object", "Turn-Based Tactics", "RTS",
      "Grand Strategy", "4X", "Auto Battler", "MOBA", "Battle Royale",
      "Party Game", "Idler", "Clicker", "Match 3", "Interactive Fiction",
      "Dungeon Crawler", "JRPG", "CRPG", "Action RPG", "Tactical RPG",
      "Looter Shooter", "Extraction Shooter", "Arena Shooter", "Boomer Shooter",
      "Twin Stick Shooter", "Beat 'em up", "Physics", "Puzzle Platformer",
      "Sokoban", "Board Game", "Trading", "Base Building", "Crafting",
      "Fishing", "Cooking", "Flight", "Space Sim", "Mystery", "Detective",
      "Escape Room", "Typing", "Word Game", "Trivia", "Creature Collector",
      "Survivors-like", "Social Deduction", "Precision Platformer",
      "Asynchronous Multiplayer", "Programming", "Job Simulator"
    ]
  },
  theme: {
    label: "Theme",
    builtIn: [
      "Cyberpunk", "Post-apocalyptic", "Space", "Dark Fantasy", "High Fantasy",
      "Sci-fi", "Steampunk", "Medieval", "Western", "Pirates", "Underwater",
      "Lovecraftian", "Mythology", "Dinosaurs", "Zombies", "Vampire", "Cats",
      "Mechs", "Noir", "Alternate History", "Dystopian", "Nature", "Magic",
      "Samurai", "Robots", "Aliens", "Time Travel", "Supernatural", "Folklore",
      "Solarpunk", "Small Town", "Post Office", "Hospital", "Night Shift",
      "Haunted House", "Ancient Rome", "Desert", "Arctic", "Jungle",
      "Office", "School", "Circus", "Dreams", "Inside a Computer", "Bakery"
    ]
  },
  twist: {
    label: "Twist",
    builtIn: [
      "One button only", "No combat", "Sessions last 5 minutes",
      "The player can't die", "Every action costs time", "No text or UI",
      "Played backwards in time", "You play the villain", "Only 3 colors",
      "Everything is permanent", "The map is tiny", "No player character",
      "Two players share one controller", "The world forgets you each day",
      "Enemies are your allies' past selves", "Sound is the main mechanic",
      "You control the level, not the hero", "Resources are your health",
      "Gravity changes often", "The game lies to the player",
      "Must be playable with one hand", "Everything is procedurally named",
      "A day lasts 60 seconds", "Inventory is only 3 slots",
      "Undo is a core mechanic", "Turn-based but with a real-time clock"
    ]
  },
  emotion: {
    label: "Emotion",
    builtIn: [
      "Feel clever", "Feel powerful", "Feel lonely", "Feel cozy",
      "Feel tense", "Feel curious", "Feel guilty", "Feel nostalgic",
      "Feel overwhelmed", "Feel proud", "Feel helpless", "Feel playful",
      "Feel awe", "Feel paranoid", "Feel calm", "Feel responsible",
      "Feel betrayed", "Feel hopeful", "Feel mischievous", "Feel melancholy"
    ]
  },
  mechanic: {
    label: "Mechanic",
    builtIn: [
      "Time loop", "Grid movement", "Dice rolling", "Drafting", "Bidding",
      "Push your luck", "Worker placement", "Physics stacking",
      "Line of sight", "Momentum", "Crafting recipes", "Dialogue choices",
      "Tile laying", "Hand management", "Pathfinding puzzles",
      "Rewinding", "Shape fitting", "Hacking minigame", "Grappling hook",
      "Possession", "Day/night cycle", "Permadeath", "Combo chains",
      "Area control", "Stealth vision cones", "Negotiation"
    ]
  },
  art: {
    label: "Art style",
    builtIn: [
      "Pixel art", "Low poly", "Hand-drawn", "Watercolor", "Paper cutout",
      "Claymation", "1-bit", "Vector", "Cel-shaded", "Voxel",
      "Photo collage", "ASCII", "Isometric", "Monochrome", "Neon",
      "Children's book", "Woodcut", "PS1 style"
    ]
  }
};

// Optional categories the user can toggle on, in display order.
const FLAG_KEYS = ["theme", "twist", "emotion", "mechanic", "art"];
