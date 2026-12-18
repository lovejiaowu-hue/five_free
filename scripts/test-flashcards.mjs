import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const assets = {};
const listeners = {};
const storage = new Map();
const document = {
  addEventListener(name, cb) { listeners["document:" + name] = cb; },
  getElementById() { return { classList: { contains() { return true; } } }; },
  activeElement: { tagName: "BODY" }
};
const localStorage = {
  getItem(key) { return storage.get(key) || null; },
  setItem(key, val) { storage.set(key, val); }
};
const window = {
  setTimeout(callback) { return 1; },
  clearTimeout() {},
  confirm() { return true; }
};
const sandbox = { window, document, localStorage, console, Date, Map, Math, JSON,
  navigator: {}, SpeechSynthesisUtterance: undefined };
vm.runInNewContext(fs.readFileSync("assets/js/vocabulary.js", "utf8"), sandbox);
assert.equal(window.GITHUB_VOCABULARY.items.length, 234, "Original 210 + 11 AI UI/design + 12 PER + SHA");
assert.equal(window.GITHUB_VOCABULARY.items.filter(x => x.chapter === 24).length, 105);
assert.ok(window.GITHUB_VOCABULARY.items.find(x => x.id === "repository"), "Must keep old saved card IDs");
assert.ok(window.GITHUB_VOCABULARY.items.find(x => x.id === "ci"), "Original CI card remains");
assert.ok(window.GITHUB_VOCABULARY.items.find(x => x.id === "not-verified"), "New status card exists");
assert.ok(window.GITHUB_VOCABULARY.items.find(x => x.id === "agents-md"), "New AI workflow terms exist");
assert.equal(window.GITHUB_VOCABULARY.groups.length, 9);
for (const id of ["generative-ui","inline-generative-ui","inline-interactive-ui","inline-interactive-prototype","inline-interactive-wireframe","intelligent-ui","conversational-ui","adaptive-ui","wireframe","mockup","interactive-prototype"]) {
  const card = window.GITHUB_VOCABULARY.items.find(x => x.id === id);
  assert.ok(card && card.en && card.zh && card.note && card.example && card.chapter === 24 && card.category === "ai-ui-design", "GenUI card: " + id);
}
vm.runInNewContext(fs.readFileSync("assets/js/flashcards.js", "utf8"), sandbox);

const root = { dataset: {}, innerHTML: "", addEventListener(name, cb) { listeners[name] = cb; },
  querySelector() { return null; }
};
window.GithubFlashcards.mount(root);
assert.ok(root.innerHTML.includes("抽卡学习"), "Cards should render");
assert.ok(root.innerHTML.includes("data-wc-action=\"flip\""), "Flip control required");
assert.ok(root.innerHTML.includes("未掌握"), "Default practice filter required");
assert.ok(root.innerHTML.includes('data-wc-topic="ai-ui-design"'), "Dedicated AI UI topic is visible");
assert.equal(window.GITHUB_VOCABULARY.items.filter(x => x.category === "ai-ui-design").length, 11);
assert.equal(window.GITHUB_VOCABULARY.items.filter(x => x.category === "product-engineering").length, 12);
for (const id of ["per","ai-native","product-delivery-level","lv1-traditional","lv2-requirements","lv3-product-engineering","gray-validation","product-engineering-build","product-acceptance","engineering-handoff","product-evolution","lv-vs-l-document-levels"]) {
  const card = window.GITHUB_VOCABULARY.items.find(x => x.id === id);
  assert.ok(card && card.en && card.zh && card.note && card.example && card.chapter === 24 && card.category === "product-engineering", "PER card: " + id);
}
assert.equal(window.GithubFlashcards.count(), 234);\nconst shaCard = window.GITHUB_VOCABULARY.items.find(x => x.id === "sha");\nassert.ok(shaCard && shaCard.en.includes("SHA") && shaCard.zh.includes("哈希") && shaCard.note.includes("commit") && shaCard.category === "version", "SHA definition must be searchable and categorized");
// Global search handoff must open the glossary with the selected term prefilled.
window.GithubFlashcards.openSearchTerm("PER");
assert.ok(root.innerHTML.includes('value="PER"'), "Global PER search must prefill glossary search");
assert.ok(root.innerHTML.includes('data-wc-tab="list" class="active"'), "Global term search must open the glossary tab");
window.GithubFlashcards.openSearchTerm("产品工程灰度包");
assert.ok(root.innerHTML.includes('value="产品工程灰度包"'), "Chinese term search must prefill glossary search");
window.GithubFlashcards.openSearchTerm("LV3");
assert.ok(root.innerHTML.includes('value="LV3"'), "Level abbreviation search must prefill glossary search");

const first = window.GITHUB_VOCABULARY.items[0];
assert.ok(first.en && first.zh && first.note && first.example);
function click(action, wordId) {
  const found = { dataset: { wcAction: action, wcWord: wordId },
    closest(selector) { return selector === "[data-wc-action]" ? this : null; } };
  listeners.click({ target: found });
}
// Test word status and bookmark through list-initiated action.
click("mastered", first.id);
assert.equal(window.GithubFlashcards.stats().mastered, 1);
click("review", first.id);
assert.equal(window.GithubFlashcards.stats().mastered, 0);
assert.equal(window.GithubFlashcards.stats().review, 1);
click("favorite", first.id);
assert.equal(window.GithubFlashcards.stats().saved, 1);
click("favorite", first.id);
assert.equal(window.GithubFlashcards.stats().saved, 0);
assert.ok(storage.get("five-github-words-v1"), "Progress must persist");
console.log("PASS: flashcard boot, 234 terms (210 original + 11 AI UI/design + 12 PER + SHA), chapter 24, flip, marks and persistence");
