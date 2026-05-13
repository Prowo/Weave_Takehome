export interface NormalizedPR {
  number: number;
  title: string;
  author: string;
  state: 'open' | 'closed' | 'merged';
  createdAt: string;
  mergedAt: string | null;
  labels: string[];
  additions: number;
  deletions: number;
  changedFiles: number;
  commitCount: number;
  reviewCount: number;
  commentCount: number;
  isDraft: boolean;
  url: string;
  conventionalType: string | null;
  scope: string | null;
  reviews: NormalizedReview[];
  comments: NormalizedComment[];
  files: NormalizedFile[];
  isBotAuthored: boolean;
  automationLabel: string | null;
  mergedBy: string | null;
  linesChanged: number;
  sizeCategory: 'tiny' | 'small' | 'medium' | 'large' | 'XL';
}

export interface NormalizedReview {
  id: number;
  author: string;
  state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED';
  body: string;
  submittedAt: string;
  isBot: boolean;
  wordCount: number;
  prNumber: number;
}

export interface NormalizedComment {
  id: number;
  author: string;
  body: string;
  createdAt: string;
  isBot: boolean;
  wordCount: number;
  prNumber: number;
}

export interface NormalizedFile {
  filename: string;
  extension: string;
  additions: number;
  deletions: number;
  status: string;
  directory: string;
}

export interface NormalizedIssue {
  number: number;
  title: string;
  author: string;
  assignees: string[];
  labels: string[];
  createdAt: string;
  closedAt: string | null;
  commentCount: number;
  url: string;
}

export interface EngineerData {
  login: string;
  avatarUrl: string;
  pullRequests: NormalizedPR[];
  reviewsGiven: NormalizedReview[];
  reviewsReceived: NormalizedReview[];
  commentsGiven: NormalizedComment[];
  issues: NormalizedIssue[];
  isBot: boolean;
  botConfidence: number;
}
