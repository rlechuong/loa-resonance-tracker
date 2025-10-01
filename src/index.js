import "./styles.css";

// Game data constants
const STATS = ["Damage", "Time", "Space", "Discharge", "Distortion", "Special"];
const RANKS = ["C", "B", "A", "S", "SS"];

// Storage keys
const STORAGE_KEYS = {
  CHARACTERS: "lostArk_characters",
  COUNTER: "lostArk_characterCounter",
  POINT_VALUES: "lostArk_pointValues",
};

// Application state
let characters = [];
let characterIdCounter = 0;

// DOM Elements
const charactersContainer = document.getElementById("characters");
const priorityList = document.getElementById("priorityList");
const addCharacterBtn = document.getElementById("addCharacterBtn");

// Point value input elements
const pointInputs = {
  C: document.getElementById("pointC"),
  B: document.getElementById("pointB"),
  A: document.getElementById("pointA"),
  S: document.getElementById("pointS"),
  SS: document.getElementById("pointSS"),
};

/**
 * Save data to localStorage
 */
function saveToStorage() {
  try {
    // Save characters data
    localStorage.setItem(STORAGE_KEYS.CHARACTERS, JSON.stringify(characters));

    // Save character ID counter
    localStorage.setItem(STORAGE_KEYS.COUNTER, characterIdCounter.toString());

    // Save point values
    const pointValues = getPointValues();
    localStorage.setItem(
      STORAGE_KEYS.POINT_VALUES,
      JSON.stringify(pointValues),
    );

    console.log("Data saved successfully");
  } catch (error) {
    console.error("Error saving data:", error);
  }
}

/**
 * Load data from localStorage
 */
function loadFromStorage() {
  try {
    // Load characters
    const savedCharacters = localStorage.getItem(STORAGE_KEYS.CHARACTERS);
    if (savedCharacters) {
      characters = JSON.parse(savedCharacters);
    }

    // Load character counter
    const savedCounter = localStorage.getItem(STORAGE_KEYS.COUNTER);
    if (savedCounter) {
      characterIdCounter = parseInt(savedCounter);
    }

    // Load point values
    const savedPointValues = localStorage.getItem(STORAGE_KEYS.POINT_VALUES);
    if (savedPointValues) {
      const pointValues = JSON.parse(savedPointValues);
      Object.keys(pointValues).forEach((rank) => {
        if (pointInputs[rank]) {
          pointInputs[rank].value = pointValues[rank];
        }
      });
    }

    console.log("Data loaded successfully");
  } catch (error) {
    console.error("Error loading data:", error);
    // If there's an error, start fresh
    characters = [];
    characterIdCounter = 0;
  }
}

/**
 * Clear all stored data (useful for debugging or reset)
 */
function clearStorage() {
  if (
    confirm(
      "Are you sure you want to clear all saved data? This cannot be undone.",
    )
  ) {
    localStorage.removeItem(STORAGE_KEYS.CHARACTERS);
    localStorage.removeItem(STORAGE_KEYS.COUNTER);
    localStorage.removeItem(STORAGE_KEYS.POINT_VALUES);

    // Reset application state
    characters = [];
    characterIdCounter = 0;

    // Reset point values to defaults
    Object.values(pointInputs).forEach((input) => {
      input.value = 1;
    });

    // Re-render
    renderCharacters();
    updatePriority();

    console.log("All data cleared");
  }
}

/**
 * Get current point values from the UI
 * @returns {Object} Point values for each rank
 */
function getPointValues() {
  return {
    C: parseInt(pointInputs.C.value) || 1,
    B: parseInt(pointInputs.B.value) || 2,
    A: parseInt(pointInputs.A.value) || 3,
    S: parseInt(pointInputs.S.value) || 4,
    SS: parseInt(pointInputs.SS.value) || 5,
  };
}

/**
 * Create a new character with default node configuration
 * @param {string} name - Character name
 * @returns {Object} Character object
 */
function createCharacter(name) {
  const character = {
    id: characterIdCounter++,
    name: name,
    nodes: [],
  };

  // Create 6 nodes with default stats
  for (let i = 0; i < 6; i++) {
    const node = {
      id: i,
      stats: {},
    };

    // Initialize all stats to 'C' rank
    STATS.forEach((stat) => {
      node.stats[stat] = "C";
    });

    character.nodes.push(node);
  }

  return character;
}

/**
 * Add a new character to the application
 */
function addCharacter() {
  const name = prompt("Enter character name:");
  if (!name || name.trim() === "") return;

  const character = createCharacter(name.trim());
  characters.push(character);

  // Save to storage after adding
  saveToStorage();

  renderCharacters();
  updatePriority();
}

/**
 * Delete a character from the application
 * @param {number} characterId - ID of character to delete
 */
function deleteCharacter(characterId) {
  if (!confirm("Are you sure you want to delete this character?")) return;

  characters = characters.filter((char) => char.id !== characterId);

  // Save to storage after deleting
  saveToStorage();

  renderCharacters();
  updatePriority();
}

/**
 * Update a specific stat for a node
 * @param {number} characterId - Character ID
 * @param {number} nodeId - Node ID
 * @param {string} stat - Stat name
 * @param {string} value - New rank value
 */
function updateStat(characterId, nodeId, stat, value) {
  const character = characters.find((char) => char.id === characterId);
  if (!character) return;

  character.nodes[nodeId].stats[stat] = value;

  // Save to storage after updating
  saveToStorage();

  renderCharacters();
  updatePriority();
}

/**
 * Calculate progress for a specific node
 * @param {Object} node - Node object
 * @returns {Object} Progress information
 */
function calculateNodeProgress(node) {
  const points = getPointValues();
  const damageRank = node.stats["Damage"];

  // If Damage is not SS, node is not ready for progress calculation
  if (damageRank !== "SS") {
    return {
      progress: 0,
      status: "Damage not SS",
      needsDamage: true,
    };
  }

  // Calculate total points from non-damage stats
  let totalPoints = 0;
  STATS.forEach((stat) => {
    if (stat !== "Damage") {
      totalPoints += points[node.stats[stat]];
    }
  });

  return {
    progress: totalPoints,
    status: `${totalPoints} pts`,
    needsDamage: false,
  };
}

/**
 * Create HTML for a single stat input
 * @param {string} stat - Stat name
 * @param {string} currentValue - Current rank value
 * @param {number} characterId - Character ID
 * @param {number} nodeIndex - Node index
 * @returns {string} HTML string
 */
function createStatHTML(stat, currentValue, characterId, nodeIndex) {
  const statClass = stat.toLowerCase() === "damage" ? "damage" : "";
  const options = RANKS.map(
    (rank) =>
      `<option value="${rank}" ${currentValue === rank ? "selected" : ""}>${rank}</option>`,
  ).join("");

  return `
        <div class="stat">
            <span class="stat-name ${statClass}">${stat}</span>
            <select onchange="updateStat(${characterId}, ${nodeIndex}, '${stat}', this.value)">
                ${options}
            </select>
        </div>
    `;
}

/**
 * Create HTML for a single node
 * @param {Object} node - Node object
 * @param {number} nodeIndex - Node index
 * @param {number} characterId - Character ID
 * @param {boolean} isLowestProgress - Whether this node has the lowest progress among ready nodes
 * @returns {string} HTML string
 */
function createNodeHTML(
  node,
  nodeIndex,
  characterId,
  isLowestProgress = false,
) {
  const progress = calculateNodeProgress(node);
  let priorityClass = "";

  if (progress.needsDamage) {
    priorityClass = "priority";
  } else if (isLowestProgress) {
    priorityClass = "lowest-progress";
  }

  const statsHTML = STATS.map((stat) =>
    createStatHTML(stat, node.stats[stat], characterId, nodeIndex),
  ).join("");

  return `
        <div class="node ${priorityClass}">
            <div class="node-header">
                <div class="node-title">Node ${nodeIndex + 1}</div>
                <div class="node-progress">${progress.status}</div>
            </div>
            <div class="stats">
                ${statsHTML}
            </div>
        </div>
    `;
}

/**
 * Create HTML for a character card
 * @param {Object} character - Character object
 * @returns {string} HTML string
 */
function createCharacterHTML(character) {
  // Calculate progress for all nodes
  const nodeProgressData = character.nodes.map((node, nodeIndex) => ({
    node,
    nodeIndex,
    progress: calculateNodeProgress(node),
  }));

  // Find nodes that are ready (damage at SS) and their lowest progress
  const readyNodes = nodeProgressData.filter(
    (data) => !data.progress.needsDamage,
  );
  let lowestProgress = Infinity;
  let lowestProgressNodeIndex = -1;

  if (readyNodes.length > 0) {
    readyNodes.forEach((data) => {
      if (data.progress.progress < lowestProgress) {
        lowestProgress = data.progress.progress;
        lowestProgressNodeIndex = data.nodeIndex;
      }
    });
  }

  const nodesHTML = character.nodes
    .map((node, nodeIndex) =>
      createNodeHTML(
        node,
        nodeIndex,
        character.id,
        nodeIndex === lowestProgressNodeIndex,
      ),
    )
    .join("");

  return `
        <div class="character">
            <div class="character-header">
                <div class="character-name">${character.name}</div>
                <div>
                    <button class="delete-btn" onclick="deleteCharacter(${character.id})">Delete</button>
                </div>
            </div>
            <div class="nodes">
                ${nodesHTML}
            </div>
        </div>
    `;
}

/**
 * Render all characters to the DOM
 */
function renderCharacters() {
  charactersContainer.innerHTML = characters.map(createCharacterHTML).join("");
}

/**
 * Update the priority list showing which nodes to upgrade next
 */
function updatePriority() {
  // Collect all nodes with their progress information
  const allNodes = [];

  characters.forEach((character) => {
    character.nodes.forEach((node, nodeIndex) => {
      const progress = calculateNodeProgress(node);
      allNodes.push({
        character: character.name,
        nodeIndex: nodeIndex + 1,
        progress: progress.progress,
        status: progress.status,
        needsDamage: progress.needsDamage,
      });
    });
  });

  // Sort nodes: damage-needed first, then by lowest progress
  allNodes.sort((a, b) => {
    if (a.needsDamage && !b.needsDamage) return -1;
    if (!a.needsDamage && b.needsDamage) return 1;
    return a.progress - b.progress;
  });

  // Render priority list
  const priorityHTML = allNodes
    .map((node) => {
      const needsDamageClass = node.needsDamage ? "needs-damage" : "";
      return `
            <div class="priority-item ${needsDamageClass}">
                <span>${node.character} - Node ${node.nodeIndex}</span>
                <span>${node.status}</span>
            </div>
        `;
    })
    .join("");

  priorityList.innerHTML = priorityHTML;
}

/**
 * Handle point value changes
 */
function handlePointValueChange() {
  // Save the new point values
  saveToStorage();

  // Re-render to update progress calculations
  renderCharacters();
  updatePriority();
}

/**
 * Add a debug panel for development (optional)
 */
function addDebugPanel() {
  // Only add in development
  if (window.location.hostname === "localhost") {
    const debugPanel = document.createElement("div");
    debugPanel.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0,0,0,0.8);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-size: 12px;
            z-index: 1000;
        `;

    debugPanel.innerHTML = `
            <div>Debug Panel</div>
            <button onclick="clearStorage()" style="margin-top: 5px; padding: 5px;">Clear All Data</button>
            <button onclick="console.log(JSON.stringify(characters, null, 2))" style="margin-top: 5px; padding: 5px;">Log Data</button>
        `;

    document.body.appendChild(debugPanel);
  }
}

/**
 * Initialize the application
 */
function initializeApp() {
  // Load saved data first
  loadFromStorage();

  // Add event listener for add character button
  addCharacterBtn.addEventListener("click", addCharacter);

  // Add event listeners for point value changes
  Object.values(pointInputs).forEach((input) => {
    input.addEventListener("input", handlePointValueChange);
  });

  // Render the loaded data
  renderCharacters();
  updatePriority();

  // Add debug panel in development
  addDebugPanel();

  console.log("Lost Ark Tracker initialized");
}

// Initialize the app when the DOM is loaded
document.addEventListener("DOMContentLoaded", initializeApp);

// Make functions available globally for onclick handlers
window.addCharacter = addCharacter;
window.deleteCharacter = deleteCharacter;
window.updateStat = updateStat;
window.clearStorage = clearStorage;
