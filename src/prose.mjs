// Reads a text for the habits that make it sound like a machine wrote it. One of them proves nothing, and people do all
// of these too: it's the crowd that gives it away. So it counts, and says how to put each right.
//
//   prose(text) -> { score, found: [{ line, what, say, text }] }     score: how many for every hundred words
//
// The lists come from published counts of what models overuse; skill/blocks-md/references/writing.md has the sources
// and says what to do instead.

const WORDS = "delve|delves|delving|tapestry|testament|pivotal|crucial|intricate|intricacies|underscore|underscores|underscoring|showcase|showcases|showcasing|realm|meticulous|meticulously|commendable|groundbreaking|multifaceted|vibrant|bolster|bolstered|foster|fosters|fostering|garner|garnered|interplay|seamless|seamlessly|robust|leverage|leverages|leveraging|elevate|elevates|empower|empowers|unlock|unlocks|supercharge|game-changing|game-changer|cutting-edge|transformative|holistic|ever-evolving|fast-paced|effortless|effortlessly|streamline|streamlines|comprehensive|enduring|palpable|camaraderie|indelible";
const SIGNS = [
  ["dash", /\u2014| \u2013 |(?<=\w) -- (?=\w)/g, "Use a full stop, a comma or brackets."],
  ["word", new RegExp(`\\b(?:${WORDS})\\b`, "gi"), "Use the plain word, or say what you mean by it."],
  ["ornate verb", /\b(?:serves? as|stands? as|boasts?|plays? an? (?:\w+ )?role|is a testament to)\b/gi, "Is and has are fine."],
  ["not this but that", /\b(?:not (?:just|only|merely|simply)\b[^.!?\n]{2,60}?(?:,|;|:| but)\s*(?:it|they|this|but|we)|isn't (?:just|about)[^.!?\n]{2,60}[,.;:] (?:it|they)'(?:s|re)|less about [^.!?\n]{2,50} more about)/gi, "Nobody said it was. Say what it is."],
  ["tail", /, (?:highlighting|underscoring|emphasi[sz]ing|reflecting|showcasing|ensuring|fostering|enabling|allowing|demonstrating|symboli[sz]ing|contributing to|making it|paving|marking|solidifying|cementing) [^.!?\n]{4,}/gi, "End the sentence before it, or give the proof its own."],
  ["opener", /\b(?:in today's|in the (?:ever|fast|dynamic|world of)|when it comes to|let's (?:dive|unpack|explore|delve)|here's the (?:thing|deal|kicker)|here's why|it(?:'s| is) (?:important|worth) (?:to )?(?:note|noting|mention\w*)|whether you're an? )/gi, "Start with the thing itself."],
  ["closer", /(?:^|\. )(?:in (?:conclusion|summary)|overall|ultimately|to sum up),/gim, "It has been said. Stop."],
  ["joining word", /(?:^|\. )(?:furthermore|moreover|additionally|consequently|notably|importantly),/gim, "Leave it out, or use also."],
  ["nobody in particular", /\b(?:experts (?:say|agree|believe)|studies (?:show|suggest)|research (?:shows|suggests)|many (?:believe|argue)|it is widely)\b/gi, "Say who, with a link."],
  ["big claim", /\b(?:(?:marks?|represents?) an? (?:\w+ )?(?:shift|turning point|milestone|moment)|turning point|paradigm shift|setting the stage|rich (?:history|heritage)|exciting times)\b/gi, "Say what changed, by how much."],
  ["chat", /\b(?:i hope this helps|let me know if|as an ai|as of my (?:last|knowledge)|certainly!|great question|happy to help|feel free to)\b/gi, "This was meant for somebody else."],
  ["emoji", /[\u{1F300}-\u{1FAFF}\u2705\u2728\u26A1\u2B50]/gu, "Leave it out."],
  ["label", /^\s*[-*+] \*\*[^*\n]{2,40}(?::\*\*|\*\*:)/gm, "Write it as a sentence, or use a table."],
];
export function prose(text) {
  // Code, addresses and quotations from others aren't yours to put right.
  const blank = (m) => m.replace(/[^\n]/g, " "), own = text.replace(/^(`{3,}|~{3,})[^]*?^\1/gm, blank).replace(/<[^>]*>/g, blank).replace(/`[^`\n]*`/g, blank).replace(/\]\([^)]*\)/g, blank).replace(/https?:\S+/g, blank);
  const found = [];
  for (const [what, sign, say] of SIGNS) for (const m of own.matchAll(sign)) found.push({ line: own.slice(0, m.index).split("\n").length, what, say, text: m[0].trim().slice(0, 60) });
  // Sentences all of one length read like a metronome.
  const lengths = own.replace(/^\s*(?:[#>|].*|[-*+] .*)$/gm, "").split(/[.!?]+\s/).map((s) => s.trim().split(/\s+/).filter((w) => /\w/.test(w)).length).filter((n) => n > 2);
  if (lengths.length > 11) { const mean = lengths.reduce((a, b) => a + b) / lengths.length, spread = Math.sqrt(lengths.reduce((a, n) => a + (n - mean) ** 2, 0) / lengths.length) / mean; if (spread < 0.34) found.push({ line: 1, what: "rhythm", say: "Nearly every sentence is as long as the last. Break one, join two.", text: `about ${Math.round(mean)} words each` }); }
  const count = own.split(/\s+/).filter((w) => /\w/.test(w)).length;
  return { score: +((found.length / Math.max(100, count)) * 100).toFixed(1), found: found.sort((a, b) => a.line - b.line) };
}
