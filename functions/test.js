const assert = require("assert");
const { benachrichtigung } = require("./nachricht");

assert.deepStrictEqual(benachrichtigung({ name: "Marcel", text: "Hallo\n du" }), { title: "Marcel", body: "Hallo du" });
assert.deepStrictEqual(benachrichtigung({ name: "Anna", bild: "data:...", text: "" }), { title: "Anna", body: "📷 Foto" });
assert.deepStrictEqual(benachrichtigung({ name: "Anna", bild: "data:...", text: "Schau" }), { title: "Anna", body: "📷 Foto: Schau" });
assert.deepStrictEqual(benachrichtigung({ name: "Anna", audio: "data:...", dauer: 75 }), { title: "Anna", body: "🎤 Sprachnachricht (1:15)" });
assert.strictEqual(benachrichtigung({ name: "A", text: "x".repeat(300) }).body.length, 140);
assert.deepStrictEqual(benachrichtigung({}), { title: "Neue Nachricht", body: "Neue Nachricht" });
console.log("Alle Tests bestanden");
