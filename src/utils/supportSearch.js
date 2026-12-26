/**
 * Frontend-only RAG search utility for SmartPlace support chatbot.
 * Matches user questions against the static knowledge base using
 * keyword matching and n-gram similarity scoring.
 */

import { supportKnowledge } from '../data/supportKnowledge';

/**
 * Remove Vietnamese diacritical marks for fuzzy matching.
 */
const removeDiacritics = (text) => text
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D');

/**
 * Normalize text: lowercase, remove diacritics, trim extra spaces.
 */
const normalize = (text) =>
  removeDiacritics(text.toLowerCase().trim()).replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Tokenize text into individual words.
 */
const tokenize = (text) => normalize(text).split(' ').filter(Boolean);

/**
 * Generate character-level n-grams from text.
 */
const generateNgrams = (text, n = 3) => {
  const normalized = normalize(text);
  const ngrams = new Set();
  for (let i = 0; i <= normalized.length - n; i++) {
    ngrams.add(normalized.slice(i, i + n));
  }
  return ngrams;
};

/**
 * Calculate Jaccard similarity between two sets of n-grams.
 */
const ngramSimilarity = (textA, textB, n = 3) => {
  const ngramsA = generateNgrams(textA, n);
  const ngramsB = generateNgrams(textB, n);
  if (ngramsA.size === 0 || ngramsB.size === 0) return 0;

  let intersection = 0;
  for (const ngram of ngramsA) {
    if (ngramsB.has(ngram)) intersection++;
  }

  return intersection / (ngramsA.size + ngramsB.size - intersection);
};

/**
 * Score a single knowledge entry against the user query.
 * Combines keyword matching, question similarity, and variant matching.
 */
const scoreEntry = (entry, queryTokens, queryText) => {
  let score = 0;
  const normalizedQuery = normalize(queryText);

  // 1. Keyword exact match (highest weight)
  const matchedKeywords = entry.keywords.filter((keyword) => {
    const normalizedKeyword = normalize(keyword);
    const keywordTokens = normalizedKeyword.split(' ');

    // Single-word keyword: check if any query token matches
    if (keywordTokens.length === 1) {
      return queryTokens.some((qt) => qt === normalizedKeyword || qt.includes(normalizedKeyword) || normalizedKeyword.includes(qt));
    }

    // Multi-word keyword: check if the full phrase appears in query
    return normalizedQuery.includes(normalizedKeyword);
  });

  score += matchedKeywords.length * 0.35;

  // 2. Main question similarity
  const questionSimilarity = ngramSimilarity(queryText, entry.question);
  score += questionSimilarity * 0.3;

  // 3. Best variant similarity
  const variantScores = entry.questionVariants.map(
    (variant) => ngramSimilarity(queryText, variant)
  );
  const bestVariantScore = variantScores.length > 0 ? Math.max(...variantScores) : 0;
  score += bestVariantScore * 0.25;

  // 4. Category bonus: if query contains the category name
  const normalizedCategory = normalize(entry.category);
  if (queryTokens.some((qt) => qt === normalizedCategory || normalizedCategory.includes(qt))) {
    score += 0.1;
  }

  return score;
};

/**
 * Default "not found" response in both languages.
 */
const NOT_FOUND_RESPONSE = {
  found: false,
  answer: 'Xin lỗi, tôi không có thông tin về vấn đề này. Bạn có thể thử hỏi về: tài khoản, tìm kiếm địa điểm, GPS, SOS, nhóm, cài đặt, hoặc thanh toán.\n\nSorry, I don\'t have information about this topic. You can try asking about: accounts, place search, GPS, SOS, groups, settings, or payments.',
  category: null,
  matchScore: 0
};

/**
 * Minimum score threshold for a match to be considered valid.
 */
const MATCH_THRESHOLD = 0.25;

/**
 * Search the knowledge base for the best matching answer.
 *
 * @param {string} query - User's question text
 * @returns {{ found: boolean, answer: string, category: string|null, matchScore: number }}
 */
const searchKnowledge = (query) => {
  if (!query || typeof query !== 'string' || !query.trim()) {
    return NOT_FOUND_RESPONSE;
  }

  const queryText = query.trim();
  const queryTokens = tokenize(queryText);

  if (queryTokens.length === 0) {
    return NOT_FOUND_RESPONSE;
  }

  const scoredEntries = supportKnowledge.map((entry) => ({
    entry,
    score: scoreEntry(entry, queryTokens, queryText)
  }));

  scoredEntries.sort((a, b) => b.score - a.score);

  const best = scoredEntries[0];

  if (!best || best.score < MATCH_THRESHOLD) {
    return NOT_FOUND_RESPONSE;
  }

  return {
    found: true,
    answer: best.entry.answer,
    category: best.entry.category,
    matchScore: Number(best.score.toFixed(4))
  };
};

export { searchKnowledge, NOT_FOUND_RESPONSE, MATCH_THRESHOLD };
