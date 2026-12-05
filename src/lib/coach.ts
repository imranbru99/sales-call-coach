export type TrackInput = {
  id: string;
  code: string;
  label: string;
  keywords: string;
};

export type HitDraft = {
  trackId: string;
  code: string;
  label: string;
  present: boolean;
  excerpt: string;
};

export type CoachResult = {
  opening: string;
  closing: string;
  hits: HitDraft[];
  present: number;
  total: number;
  score: number;
  summary: string;
};

const SPEAKER = /^[A-Za-z][A-Za-z .'-]{0,40}:\s+/;

export function splitKeywords(keywords: string) {
  return keywords
    .split(/[\n,]/)
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length >= 2);
}

export function substantiveLines(transcript: string) {
  const lines: string[] = [];
  for (const raw of transcript.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const body = line.replace(SPEAKER, "").trim();
    if (body.length >= 12) lines.push(body);
  }
  return lines;
}

function escapeReg(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function keywordIndex(text: string, keyword: string) {
  const needle = keyword.toLowerCase();
  if (needle.length <= 3) {
    const re = new RegExp(`(?:^|[^a-z0-9])(${escapeReg(needle)})(?=[^a-z0-9]|$)`, "i");
    const match = re.exec(text);
    if (!match || match.index === undefined) return -1;
    return match.index + match[0].toLowerCase().indexOf(needle);
  }
  return text.toLowerCase().indexOf(needle);
}

export function lineAt(text: string, index: number) {
  const start = text.lastIndexOf("\n", Math.max(0, index - 1));
  const lineStart = start === -1 ? 0 : start + 1;
  const end = text.indexOf("\n", index);
  return text.slice(lineStart, end === -1 ? text.length : end).trim();
}

export function scoreFromCounts(present: number, total: number) {
  if (total <= 0) return 0;
  const score = Math.round((present / total) * 100);
  return Math.max(0, Math.min(100, score));
}

export function buildSummary(opening: string, closing: string, hits: HitDraft[]) {
  const parts: string[] = [];
  if (opening) parts.push(opening);
  if (closing && closing !== opening) parts.push(closing);
  if (!opening && !closing) parts.push("No substantive lines in this transcript.");
  const found = hits.filter((hit) => hit.present);
  if (found.length) {
    parts.push(found.map((hit) => `${hit.label}: ${hit.excerpt}`).join("\n"));
  }
  const missing = hits.filter((hit) => !hit.present).map((hit) => hit.label);
  if (missing.length) parts.push(`Missing: ${missing.join(", ")}.`);
  return parts.join("\n\n");
}

export function coachTranscript(transcript: string, tracks: TrackInput[]): CoachResult {
  const lines = substantiveLines(transcript);
  const opening = lines[0] || "";
  const closing = lines.length > 0 ? lines[lines.length - 1] : "";
  const hits: HitDraft[] = tracks.map((track) => {
    let best = -1;
    for (const keyword of splitKeywords(track.keywords)) {
      const index = keywordIndex(transcript, keyword);
      if (index >= 0 && (best === -1 || index < best)) best = index;
    }
    const excerpt = best >= 0 ? lineAt(transcript, best) : "";
    return {
      trackId: track.id,
      code: track.code,
      label: track.label,
      present: excerpt.length > 0,
      excerpt,
    };
  });
  const present = hits.filter((hit) => hit.present).length;
  const total = tracks.length;
  const score = scoreFromCounts(present, total);
  return {
    opening,
    closing,
    hits,
    present,
    total,
    score,
    summary: buildSummary(opening, closing, hits),
  };
}
