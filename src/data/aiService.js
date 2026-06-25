// src/data/aiService.js
import * as SecureStore from 'expo-secure-store';

// ⚠️  Replace with your actual Anthropic API key
const ANTHROPIC_API_KEY = '';
const API_URL = 'https://api.anthropic.com/v1/messages';

/**
 * Retrieve the Anthropic API key from SecureStore, falling back to the default constant
 */
export async function getApiKey() {
  try {
    const saved = await SecureStore.getItemAsync('anthropic_api_key');
    if (saved && saved.trim()) {
      return saved.trim();
    }
  } catch (err) {
    console.error('Failed to load API key from SecureStore', err);
  }
  return ANTHROPIC_API_KEY;
}

/**
 * Analyze a bug bounty program scope and generate a full hunt package
 * @param {string} programUrl  - e.g. https://bugcrowd.com/tesla
 * @param {string} scopeText   - pasted scope/rules text from the program page
 * @param {string} platform    - Bugcrowd | HackerOne | etc.
 */
export async function analyzeProgramScope({ programUrl, scopeText, platform, programName }) {
  const prompt = buildPrompt({ programUrl, scopeText, platform, programName });

  const apiKey = await getApiKey();

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 4000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();
  const raw = data.content?.[0]?.text || '';

  return parseAIResponse(raw);
}

// ─── Prompt builder ──────────────────────────────────────────────────────────

function buildPrompt({ programUrl, scopeText, platform, programName }) {
  return `You are a senior bug bounty hunter with 10+ years of experience on ${platform || 'HackerOne and Bugcrowd'}. 

A hunter has provided you with a bug bounty program's scope and rules. Your job is to deeply analyze it and produce a complete, professional hunt package.

PROGRAM: ${programName || 'Unknown'}
PLATFORM: ${platform || 'Unknown'}
URL: ${programUrl || 'Not provided'}

SCOPE & RULES:
---
${scopeText}
---

Analyze this and respond with ONLY a valid JSON object (no markdown, no explanation outside JSON) in this exact structure:

{
  "summary": "2-3 sentence executive summary of the program",
  "targetTypes": ["web", "api", "mobile", "cloud"],
  "highValueTargets": [
    { "target": "string", "reason": "string", "priority": "Critical|High|Medium" }
  ],
  "outOfScope": ["string"],
  "attackPaths": [
    {
      "id": "string",
      "title": "string",
      "target": "string",
      "description": "string",
      "steps": ["string"],
      "likelihood": "High|Medium|Low",
      "potentialBounty": "string",
      "vulnTypes": ["string"]
    }
  ],
  "todoList": [
    {
      "id": "string",
      "task": "string",
      "category": "Recon|Scanning|Fuzzing|Manual|Reporting",
      "tool": "string",
      "priority": "Critical|High|Medium|Low",
      "estimatedTime": "string",
      "why": "string"
    }
  ],
  "toolStack": [
    {
      "tool": "string",
      "purpose": "string",
      "command": "string",
      "category": "Recon|Scanning|Fuzzing|Exploitation|Utilities"
    }
  ],
  "customFramework": [
    {
      "phaseId": 1,
      "phaseName": "string",
      "emoji": "string",
      "color": "#hexcolor",
      "tasks": [
        { "label": "string", "tool": "string", "method": "string", "priority": "High|Medium|Low" }
      ]
    }
  ],
  "tips": ["string"],
  "estimatedBountyRange": "string",
  "difficultyLevel": "Beginner|Intermediate|Advanced|Expert",
  "focusAreas": ["string"]
}

Be specific to this program's actual scope. Generate realistic, actionable content a real hunter would use.
For attackPaths generate 4-8 realistic attack paths based on what's in scope.
For todoList generate 15-25 specific tasks ordered by priority.
For toolStack generate 10-20 specific tools with real commands using actual scope targets.
For customFramework generate 5 phases tailored to this specific program.`;
}

// ─── Response parser ─────────────────────────────────────────────────────────

function parseAIResponse(raw) {
  // Strip any markdown fences if present
  const clean = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(clean);
  } catch (e) {
    // Try to extract JSON from within the text
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch { }
    }
    throw new Error('Could not parse AI response. Try again.');
  }
}

// ─── Save/load AI analyses ───────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';

const AI_ANALYSES_KEY = 'bh_ai_analyses';

export const saveAnalysis = async (analysis) => {
  try {
    const raw = await AsyncStorage.getItem(AI_ANALYSES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex(a => a.id === analysis.id);
    if (idx >= 0) list[idx] = analysis; else list.unshift(analysis);
    await AsyncStorage.setItem(AI_ANALYSES_KEY, JSON.stringify(list));
  } catch { }
};

export const getAnalyses = async () => {
  try {
    const raw = await AsyncStorage.getItem(AI_ANALYSES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
};

export const getAnalysisById = async (id) => {
  const all = await getAnalyses();
  return all.find(a => a.id === id) || null;
};

export const deleteAnalysis = async (id) => {
  const all = await getAnalyses();
  await AsyncStorage.setItem(AI_ANALYSES_KEY, JSON.stringify(all.filter(a => a.id !== id)));
};
