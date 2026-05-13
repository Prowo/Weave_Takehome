import fs from 'fs';
import path from 'path';
import type { EngineerData, NormalizedPR } from '../types/normalized';

const DATA_DIR = path.resolve(__dirname, '../../public/data');
const NORMALIZED_FILE = path.join(DATA_DIR, 'normalized.json');
const OUTPUT_FILE = path.join(DATA_DIR, 'engineers.json');

// ---------- bot detection heuristics ----------

const BOT_LOGIN_PATTERNS = [
  /\[bot\]/i,
  /^dependabot$/i,
  /^renovate/i,
  /^github-actions$/i,
  /-bot$/i,
  /^bot-/i,
];

const BOT_TITLE_PATTERNS = [
  /chore\(deps\)/i,
  /^bump\s/i,
  /update dependency/i,
  /^automated/i,
  /^generated/i,
  /^sync\s/i,
  /^format/i,
  /^lint/i,
  /update.*dependencies/i,
];

const BOT_LABEL_PATTERNS = ['automated', 'automerge', 'dependencies', 'dependency'];

export function isBotLogin(login: string): boolean {
  return BOT_LOGIN_PATTERNS.some((pattern) => pattern.test(login));
}

export function hasBotTitle(prs: NormalizedPR[]): boolean {
  return prs.some((pr) => BOT_TITLE_PATTERNS.some((pattern) => pattern.test(pr.title)));
}

export function hasBotLabels(prs: NormalizedPR[]): boolean {
  return prs.some((pr) =>
    pr.labels.some((label) =>
      BOT_LABEL_PATTERNS.some(
        (botLabel) => label.toLowerCase().includes(botLabel)
      )
    )
  );
}

export function computeBotConfidence(engineer: EngineerData): number {
  let confidence = 0;
  const login = engineer.login;

  // 1. Check login patterns — strong signal
  if (BOT_LOGIN_PATTERNS.some((p) => p.test(login))) {
    confidence += 0.7;
  }

  // 2. Check if all PRs look automated
  if (engineer.pullRequests.length > 0) {
    const botTitleCount = engineer.pullRequests.filter((pr) =>
      BOT_TITLE_PATTERNS.some((p) => p.test(pr.title))
    ).length;
    const botTitleRatio = botTitleCount / engineer.pullRequests.length;
    if (botTitleRatio > 0.8) {
      confidence += 0.6;
    } else if (botTitleRatio > 0.5) {
      confidence += 0.3;
    }

    // 3. Check bot labels
    const botLabelCount = engineer.pullRequests.filter((pr) =>
      pr.labels.some((label) =>
        BOT_LABEL_PATTERNS.some((bl) => label.toLowerCase().includes(bl))
      )
    ).length;
    const botLabelRatio = botLabelCount / engineer.pullRequests.length;
    if (botLabelRatio > 0.5) {
      confidence += 0.2;
    }
  }

  // 4. Check if engineer has zero reviews and zero comments (common for bots)
  if (
    engineer.reviewsGiven.length === 0 &&
    engineer.commentsGiven.length === 0 &&
    engineer.pullRequests.length > 0
  ) {
    confidence += 0.1;
  }

  // Cap at 1.0
  return Math.min(confidence, 1.0);
}

// ---------- main ----------

function detectBots(dryRun: boolean): void {
  if (dryRun) {
    console.log('[detect-bots] Dry run mode — skipping bot detection.');
    if (!fs.existsSync(OUTPUT_FILE)) {
      fs.writeFileSync(OUTPUT_FILE, JSON.stringify({ engineers: [], bots: [] }, null, 2));
    }
    console.log('[detect-bots] Wrote empty placeholder to engineers.json');
    return;
  }

  if (!fs.existsSync(NORMALIZED_FILE)) {
    throw new Error('normalized.json not found. Run normalize.ts first.');
  }

  const data = JSON.parse(fs.readFileSync(NORMALIZED_FILE, 'utf-8'));
  const engineers: EngineerData[] = data.engineers;
  console.log(`[detect-bots] Analyzing ${engineers.length} engineers for bot patterns`);

  const humans: EngineerData[] = [];
  const bots: EngineerData[] = [];

  for (const engineer of engineers) {
    // Check API-reported bot type
    const apiBotFlag = engineer.pullRequests.some((pr) => pr.isBotAuthored);
    const loginBot = isBotLogin(engineer.login);
    const titleBot = hasBotTitle(engineer.pullRequests);
    const labelBot = hasBotLabels(engineer.pullRequests);

    let isBot = false;
    let botConfidence = computeBotConfidence(engineer);

    // Override: API explicitly says Bot type
    if (apiBotFlag) {
      isBot = true;
      botConfidence = 1.0;
    }

    // Strong login match
    if (loginBot) {
      isBot = true;
      botConfidence = Math.max(botConfidence, 0.9);
    }

    // High confidence from heuristic scoring
    if (botConfidence >= 0.7) {
      isBot = true;
    }

    // Mark automation label on PRs if applicable
    if (titleBot || labelBot) {
      for (const pr of engineer.pullRequests) {
        const matchedTitlePattern = BOT_TITLE_PATTERNS.find((p) => p.test(pr.title));
        const matchedLabel = pr.labels.find((label) =>
          BOT_LABEL_PATTERNS.some((bl) => label.toLowerCase().includes(bl))
        );
        if (matchedTitlePattern) {
          pr.automationLabel = `title:${matchedTitlePattern.source}`;
        } else if (matchedLabel) {
          pr.automationLabel = `label:${matchedLabel}`;
        }
      }
    }

    engineer.isBot = isBot;
    engineer.botConfidence = botConfidence;

    if (isBot) {
      bots.push(engineer);
    } else {
      humans.push(engineer);
    }
  }

  console.log(`[detect-bots] Detected ${bots.length} bots, ${humans.length} human engineers`);

  if (bots.length > 0) {
    console.log(
      `[detect-bots] Bots excluded: ${bots.map((b) => `${b.login} (${b.botConfidence.toFixed(2)})`).join(', ')}`
    );
  }

  const output = {
    engineers: humans,
    bots,
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  console.log(`[detect-bots] Saved ${humans.length} human engineers to ${OUTPUT_FILE}`);
}

// Allow running directly
if (require.main === module || process.argv[1]?.endsWith('detect-bots.ts')) {
  const dryRun = process.argv.includes('--dry-run');
  detectBots(dryRun);
}

export { detectBots };
