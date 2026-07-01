export const USER_ROLES = {
  ADMIN: 'admin',
  USER: 'user',
} as const;

export const PROGRAMMING_LEVELS = {
  BEGINNER: 'beginner',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
} as const;

export const DIFFICULTY_LEVELS = {
  BASIC: 'basic',
  INTERMEDIATE: 'intermediate',
  ADVANCED: 'advanced',
} as const;

export const ENROLLMENT_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  DROPPED: 'dropped',
} as const;

export const SUBMISSION_STATUS = {
  PENDING: 'pending',
  PASSED: 'passed',
  FAILED: 'failed',
  ERROR: 'error',
} as const;

export const INTERACTION_TYPES = {
  CODE_REVIEW: 'codereview',
  QA: 'qa',
  CODE_HELP: 'codehelp',
  EXERCISE_GEN: 'exercisegen',
} as const;

export const VIDEO_PROVIDERS = {
  YOUTUBE: 'youtube',
  LOCAL: 'local',
} as const;
