import { coachTranscript } from "../src/lib/coach";
import { SEED_TRACKS, STRONG_TRANSCRIPT, THIN_TRANSCRIPT } from "../src/lib/samples";

const tracks = SEED_TRACKS.map((track) => ({ ...track, id: track.code }));
const strong = coachTranscript(STRONG_TRANSCRIPT, tracks);
const thin = coachTranscript(THIN_TRANSCRIPT, tracks);
let failed = false;

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(message);
    failed = true;
  }
}

assert(strong.score === 100, `Expected strong score 100, got ${strong.score}.`);
assert(strong.present === 5, `Expected 5 present tracks on the strong call, got ${strong.present}.`);
assert(strong.hits.every((hit) => hit.present), "A strong-call track was missing.");
assert(thin.score === 20, `Expected thin score 20, got ${thin.score}.`);
assert(
  thin.hits.filter((hit) => hit.present).map((hit) => hit.code).join(",") === "next_step",
  `Thin call should only hit next_step, got ${thin.hits.filter((hit) => hit.present).map((hit) => hit.code).join(",")}.`,
);
assert(strong.summary.includes(strong.opening), "Strong summary is missing the opening line.");
assert(strong.summary.includes(strong.closing), "Strong summary is missing the closing line.");
assert(thin.summary.includes("Missing:"), "Thin summary should name the missing tracks.");
assert(!strong.summary.toLowerCase().includes("lorem"), "Summary contains placeholder copy.");
assert(strong.score === Math.round((strong.present / strong.total) * 100), "Score formula drifted.");

if (failed) {
  console.error(JSON.stringify({ strong, thin }, null, 2));
  process.exit(1);
}

console.log(`Strong call scored ${strong.score}. Thin call scored ${thin.score}.`);
