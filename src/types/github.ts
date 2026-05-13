export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  type: 'User' | 'Bot';
}

export interface GitHubPR {
  number: number;
  title: string;
  state: 'open' | 'closed';
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  merged_at: string | null;
  user: GitHubUser | null;
  labels: Array<{ name: string }>;
  additions: number;
  deletions: number;
  changed_files: number;
  comments: number;
  review_comments: number;
  commits: number;
  draft: boolean;
  html_url: string;
  body: string | null;
  merged_by: GitHubUser | null;
  author_association: string;
}

export interface GitHubReview {
  id: number;
  user: GitHubUser | null;
  body: string;
  state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED' | 'PENDING';
  submitted_at: string;
  author_association: string;
}

export interface GitHubComment {
  id: number;
  user: GitHubUser | null;
  body: string;
  created_at: string;
}

export interface GitHubPRFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
}

export interface GitHubIssue {
  number: number;
  title: string;
  state: string;
  user: GitHubUser | null;
  assignees: GitHubUser[];
  labels: Array<{ name: string }>;
  created_at: string;
  closed_at: string | null;
  comments: number;
  html_url: string;
}
