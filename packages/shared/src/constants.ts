export const POSTED_WITHIN_LABELS: Record<string, string> = {
  "24_hours": "Last 24 Hours",
  "3_days": "Last 3 Days",
  "7_days": "Last 7 Days",
  "2_weeks": "Last 2 Weeks",
  "1_month": "Last 1 Month",
};

export const JSEARCH_DATE_MAP: Record<string, string> = {
  "24_hours": "today",
  "3_days": "3days",
  "7_days": "week",
  "2_weeks": "2weeks",
  "1_month": "month",
};

export const DEFAULT_LOCATIONS = [
  "Kerala",
  "Bangalore",
  "Chennai",
  "Hyderabad",
  "Remote",
];

export const DEFAULT_SKILLS = [
  "Node.js",
  "React.js",
  "Java",
  "Python",
  "AWS",
  "DevOps",
];

export const SEARCH_CACHE_TTL = 15 * 60;
export const JOB_ITEM_CACHE_TTL = 30 * 60;
export const ALERT_SEEN_TTL = 24 * 60 * 60;
