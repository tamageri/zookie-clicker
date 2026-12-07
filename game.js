"use strict";

const upgrades = [
  { name: "Turbo Zookie", label: "Turbo", image: "turbo", price: 15, amount: 1, rate: "click" },
  { name: "Big Brain Zookie", label: "Big Brain", image: "brain", price: 100, amount: 2, rate: "click" },
  { name: "Double Zookie", label: "Double", image: "double", price: 250, amount: 1, rate: "second" },
  { name: "Gigachad Zookie", label: "Gigachad", image: "giga", price: 500, amount: 5, rate: "second" },
  { name: "Golden Zookie", label: "Golden", image: "gold", price: 1000, amount: 10, rate: "second" },
  { name: "Cyber Zookie", label: "Cyber", image: "cyber", price: 5000, amount: 50, rate: "second" },
];
const secrets = [
  { name: "Swamp Zookie", image: "swamp", threshold: 10000 },
  { name: "Zookie 3000", image: "3000", threshold: 25000 },
  { name: "Cosmic Zookie", image: "cosmic", threshold: 50000 },
  { name: "Final Form Zookie", image: "final", threshold: 100000 },
];
const storageKey = "zookie-clicker-v1";
const cleanGame = () => ({
  balance: 0, lifetime: 0, clicks: 0, high: 0,
  owned: upgrades.map(() => 0), skin: "original", sound: false,
});
const readNumber = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0;
function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved) return cleanGame();
    const balance = readNumber(saved.balance);
    const lifetime = Math.max(balance, readNumber(saved.lifetime));
    return {
      balance, lifetime, clicks: readNumber(saved.clicks), high: Math.max(balance, readNumber(saved.high)),
      owned: upgrades.map((_, index) => readNumber(saved.owned?.[index])),
      skin: typeof saved.skin === "string" ? saved.skin : "original",
      sound: saved.sound === true,
    };
  } catch {
    return cleanGame();
  }
}

let game = loadGame();
const get = (id) => document.getElementById(id);
const number = new Intl.NumberFormat("en-US");
const format = (value) => number.format(value);
const displayScore = (value) => value < 100000 ? String(value).padStart(6, "0").replace(/(\d{3})$/, ",$1") : format(value);
const asset = (image) => "assets/" + image + ".png";
const priceAt = (upgrade, count) => Math.ceil(upgrade.price * 1.15 ** count);
function rates() {
  const result = { click: 1, second: 0 };
  upgrades.forEach((upgrade, index) => {
    result[upgrade.rate] += game.owned[index] * upgrade.amount;
  });
  return result;
}
function saveGame() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(game));
    get("autosave").textContent = "AUTO-SAVE: ON";
    return true;
  } catch {
    get("autosave").textContent = "AUTO-SAVE: UNAVAILABLE";
    return false;
  }
}

let statusTimer;
function announce(message) {
  const status = get("status");
  status.hidden = false;
  status.textContent = message;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { status.hidden = true; }, 3300);
}
let audio;
function playSound(upgrade = false) {
  if (!game.sound || !window.AudioContext) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    const time = audio.currentTime;
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(upgrade ? 520 : 330, time);
    oscillator.frequency.exponentialRampToValueAtTime(upgrade ? 780 : 220, time + .075);
    volume.gain.setValueAtTime(.035, time);
    volume.gain.exponentialRampToValueAtTime(.001, time + .095);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + .1);
  } catch {
    // Audio availability does not affect play.
  }
}

const rows = upgrades.map((upgrade, index) => {
  const row = document.createElement("div");
  row.className = "upgrade";
  row.innerHTML = `<img class="sprite" src="${asset(upgrade.image)}" alt="">
    <div><strong>${upgrade.name}</strong><small>+${upgrade.amount} per ${upgrade.rate}</small>
    <small class="desktop cost"></small><small class="mobile owned"></small></div>
    <span class="desktop quantity"></span>
    <button class="arcade" type="button">BUY<span class="mobile price"></span></button>`;
  const button = row.querySelector("button");
  button.addEventListener("click", () => buy(index));
  get("upgrades").append(row);
  return { button, cost: row.querySelector(".cost"), quantity: row.querySelector(".quantity"),
    owned: row.querySelector(".owned"), price: row.querySelector(".price") };
});
const collectionRoot = get("collection");
const collectionEntries = [
  ...upgrades.map((upgrade, index) => ({ ...upgrade, available: () => game.owned[index] > 0 })),
  ...secrets.map((secret) => ({ ...secret, available: () => game.lifetime >= secret.threshold })),
];
let collectionSignature;
function renderCollection() {
  const available = collectionEntries.filter((entry) => entry.available());
  if (!available.some((entry) => entry.image === game.skin)) game.skin = "original";
  const signature = [game.skin, ...available.map((entry) => entry.image)].join("/");
  if (signature === collectionSignature) return;
  collectionSignature = signature;
  const focus = collectionRoot.contains(document.activeElement) ? document.activeElement.dataset.skin : null;
  get("discovered").textContent = available.length + " / " + collectionEntries.length + " discovered";
  collectionRoot.replaceChildren(...collectionEntries.map((entry) => {
    const unlocked = entry.available();
    const figure = document.createElement("figure");
    if (!unlocked && entry.threshold) figure.className = "locked-secret";
    const tile = document.createElement(unlocked ? "button" : "div");
    tile.className = "tile";
    if (unlocked) {
      tile.type = "button";
      tile.dataset.skin = entry.image;
      const equipped = game.skin === entry.image;
      tile.setAttribute("aria-label", "Equip " + entry.name);
      tile.setAttribute("aria-pressed", String(equipped));
      if (equipped) tile.title = "Select again to equip Original Zookie";
      tile.innerHTML = `<img class="sprite" src="${asset(entry.image)}" alt="">`;
      tile.addEventListener("click", () => {
        game.skin = game.skin === entry.image ? "original" : entry.image;
        render();
        saveGame();
        announce(game.skin === "original" ? "Original Zookie equipped." : entry.name + " equipped.");
      });
    } else {
      tile.textContent = "???";
      tile.setAttribute("aria-hidden", "true");
    }
    const caption = document.createElement("figcaption");
    caption.textContent = unlocked ? (entry.label || entry.name) : (entry.threshold ? "Secret" : "Locked");
    figure.append(tile, caption);
    return figure;
  }));
  if (focus) Array.from(collectionRoot.querySelectorAll("button")).find((button) => button.dataset.skin === focus)?.focus();
  get("zookie").src = asset(game.skin);
}
function render() {
  const speed = rates();
  get("balance").textContent = displayScore(game.balance);
  get("per-click").textContent = "+" + format(speed.click);
  get("per-second").textContent = "+" + format(speed.second) + " / SEC";
  get("high-score").textContent = "HIGH SCORE: " + format(game.high);
  rows.forEach((row, index) => {
    const upgrade = upgrades[index];
    const owned = game.owned[index];
    const price = priceAt(upgrade, owned);
    const label = Number.isSafeInteger(price) ? format(price) + " Z" : "MAX";
    row.cost.textContent = label;
    row.price.textContent = label;
    row.quantity.textContent = format(owned);
    row.owned.textContent = "Owned: " + format(owned);
    row.button.setAttribute("aria-label", "Buy " + upgrade.name + " for " + label);
    row.button.setAttribute("aria-disabled", String(!Number.isSafeInteger(price) || game.balance < price));
  });
  const next = secrets.find((secret) => game.lifetime < secret.threshold);
  get("next-secret").textContent = next ? "Next secret: " + format(next.threshold) + " Z" : "All secret Zookies discovered";
  get("first").classList.toggle("earned", game.clicks > 0);
  get("century").classList.toggle("earned", game.lifetime >= 100);
  document.querySelectorAll("[data-sound]").forEach((button) => {
    button.textContent = "Sound " + (game.sound ? "on" : "off");
    button.setAttribute("aria-pressed", String(game.sound));
  });
  renderCollection();
  if (get("stats").open) renderStats();
}
function earn(amount) {
  const before = game.lifetime;
  game.balance = Math.min(Number.MAX_SAFE_INTEGER, game.balance + amount);
  game.lifetime = Math.min(Number.MAX_SAFE_INTEGER, game.lifetime + amount);
  game.high = Math.max(game.high, game.balance);
  const unlocked = secrets.filter((secret) => before < secret.threshold && secret.threshold <= game.lifetime);
  if (unlocked.length) announce("Secret unlocked: " + unlocked.map((secret) => secret.name).join(", "));
}
function clickZookie() {
  const amount = rates().click;
  game.clicks = Math.min(Number.MAX_SAFE_INTEGER, game.clicks + 1);
  earn(amount);
  const pop = get("pop");
  pop.textContent = "+" + format(amount);
  pop.classList.remove("pop");
  void pop.offsetWidth;
  pop.classList.add("pop");
  playSound();
  render();
  saveGame();
}
function buy(index) {
  const upgrade = upgrades[index];
  const price = priceAt(upgrade, game.owned[index]);
  if (!Number.isSafeInteger(price) || game.balance < price) return;
  game.balance -= price;
  game.owned[index] += 1;
  playSound(true);
  render();
  saveGame();
  announce(upgrade.name + " purchased.");
}
function renderStats() {
  const speed = rates();
  get("stats-summary").innerHTML = [
    ["Available Zookies", game.balance], ["Lifetime Zookies", game.lifetime],
    ["Highest balance", game.high], ["Total clicks", game.clicks],
    ["Zookies per click", speed.click], ["Zookies per second", speed.second],
  ].map(([label, value]) => `<dt>${label}</dt><dd>${format(value)}</dd>`).join("");
}
get("portrait").addEventListener("click", clickZookie);
get("click").addEventListener("click", clickZookie);
document.querySelectorAll("[data-stats]").forEach((button) => button.addEventListener("click", () => {
  renderStats();
  get("stats").showModal();
}));
document.querySelectorAll("[data-sound]").forEach((button) => button.addEventListener("click", () => {
  game.sound = !game.sound;
  playSound();
  render();
  saveGame();
}));
document.querySelector("[data-save]").addEventListener("click", () => announce(saveGame() ? "Game saved." : "Saving is unavailable in this browser."));
get("reset").addEventListener("click", () => {
  get("reset-dialog").returnValue = "";
  get("reset-dialog").showModal();
});
get("reset-dialog").addEventListener("close", () => {
  if (get("reset-dialog").returnValue !== "reset") return;
  game = cleanGame();
  render();
  saveGame();
  announce("Game reset.");
});
setInterval(() => {
  const { second } = rates();
  if (!second || document.hidden) return;
  earn(second);
  render();
  saveGame();
}, 1000);
render();
saveGame();
