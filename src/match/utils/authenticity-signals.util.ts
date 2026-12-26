export interface DeterministicAuthenticitySignals {
  jdOverlapPercent: number;
  copiedPhrases: string[];
  aiBuzzwordsFound: string[];
  metricsCount: number;
  linksCount: number;
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'has',
  'have',
  'in',
  'is',
  'it',
  'of',
  'on',
  'or',
  'that',
  'the',
  'to',
  'was',
  'were',
  'will',
  'with',
  'your',
  'our',
  'you',
  'we',
  'their',
  'this',
  'these',
  'those',
  'using',
  'used',
  'strong',
  'experience',
  'skills',
  'ability',
  'work',
  'working',
  'team',
  'role',
  'responsibilities',
  'requirements',
  'looking',
  'candidate',
  'years',
]);

const AI_BUZZWORDS = [
  'spearheaded',
  'leveraged cutting-edge',
  'cutting-edge',
  'results-driven professional',
  'results-driven',
  'dynamic and motivated',
  'proven track record',
  'seamless user experience',
  'synergy',
  'orchestrated end-to-end',
  'passionate about leveraging',
  'detail-oriented professional',
  'fast-paced environment',
  'utilizing best practices',
  'state-of-the-art',
  'revolutionized',
  'transformative',
  'holistic approach',
  'robust and scalable',
  'highly motivated',
  'self-starter',
  'think outside the box',
  'go-getter',
  'visionary leader',
  'best-in-class',
  'paradigm shift',
  'value-added',
];

function tokenizeMeaningful(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function buildNgrams(tokens: string[], size: number): Set<string> {
  const grams = new Set<string>();
  for (let i = 0; i <= tokens.length - size; i++) {
    grams.add(tokens.slice(i, i + size).join(' '));
  }
  return grams;
}

export function extractDeterministicAuthenticitySignals(
  resumeText: string,
  jobDescriptionText: string,
): DeterministicAuthenticitySignals {
  const resumeTokens = tokenizeMeaningful(resumeText);
  const jdTokens = tokenizeMeaningful(jobDescriptionText);

  const jdFourGrams = buildNgrams(jdTokens, 4);
  const resumeFourGrams = buildNgrams(resumeTokens, 4);

  let matchedFourGrams = 0;
  for (const gram of jdFourGrams) {
    if (resumeFourGrams.has(gram)) {
      matchedFourGrams++;
    }
  }

  const jdOverlapPercent =
    jdFourGrams.size > 0
      ? Math.min(100, Math.round((matchedFourGrams / jdFourGrams.size) * 100))
      : 0;

  // Collect exact verbatim copied phrases (5-word+ windows from normalized text)
  const cleanText = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const normalizedResume = cleanText(resumeText);
  const jdWords = cleanText(jobDescriptionText).split(' ').filter(Boolean);
  const copiedSet = new Set<string>();

  for (let i = 0; i <= jdWords.length - 6; i++) {
    const phrase = jdWords.slice(i, i + 6).join(' ');
    const meaningfulCount = tokenizeMeaningful(phrase).length;
    if (meaningfulCount >= 4 && normalizedResume.includes(phrase)) {
      copiedSet.add(phrase);
    }
  }

  // Merge overlapping short phrases by keeping distinct longest-first matches
  const sortedPhrases = Array.from(copiedSet).sort(
    (a, b) => b.length - a.length,
  );
  const copiedPhrases: string[] = [];
  for (const phrase of sortedPhrases) {
    const alreadyCovered = copiedPhrases.some(
      (existing) =>
        existing.includes(phrase) ||
        phrase
          .split(' ')
          .slice(0, 4)
          .every((w) => existing.includes(w)),
    );
    if (!alreadyCovered) {
      copiedPhrases.push(phrase);
    }
    if (copiedPhrases.length >= 8) break;
  }

  const aiBuzzwordsFound = AI_BUZZWORDS.filter((phrase) =>
    normalizedResume.includes(phrase),
  );

  // Quantified impact / metrics (e.g., 40%, 10x, $50k, 100+, 500ms, 3 years)
  const metricMatches = resumeText.match(
    /\b\d+(?:\.\d+)?\s*(?:%|x|ms|s|k|m|b|\+|users|clients|requests|projects|apis|endpoints|days|months)\b/gi,
  );
  const linkMatches = resumeText.match(
    /(?:https?:\/\/|github\.com\/|linkedin\.com\/in\/|gitlab\.com\/|bitbucket\.org\/)\S+/gi,
  );

  return {
    jdOverlapPercent,
    copiedPhrases,
    aiBuzzwordsFound,
    metricsCount: metricMatches?.length ?? 0,
    linksCount: linkMatches?.length ?? 0,
  };
}
