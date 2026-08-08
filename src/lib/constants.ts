export const PLATFORMS = [
  { value: "facebook", label: "Facebook", icon: "facebook" },
  { value: "instagram", label: "Instagram", icon: "instagram" },
  { value: "meta_business", label: "Meta Business Suite", icon: "meta" },
  { value: "meta_ads", label: "Meta Ads", icon: "meta" },
  { value: "business_manager", label: "Business Manager", icon: "meta" },
  { value: "youtube", label: "YouTube", icon: "youtube" },
  { value: "google", label: "Google Account", icon: "google" },
  { value: "gmail", label: "Gmail", icon: "gmail" },
  { value: "adsense", label: "AdSense", icon: "google" },
  { value: "google_play", label: "Google Play Console", icon: "google" },
  { value: "copyright", label: "Copyright", icon: "copyright" },
  { value: "trademark", label: "Trademark", icon: "trademark" },
  { value: "monetization", label: "Monetization", icon: "monetization" },
  { value: "other", label: "Other / Not sure", icon: "other" },
] as const;

export type PlatformValue = (typeof PLATFORMS)[number]["value"];

export const CHAT_MODES = [
  { value: "chat", label: "Chat" },
  { value: "recovery_guide", label: "Recovery Guide" },
  { value: "appeal", label: "Appeal" },
  { value: "additional_info", label: "Additional Information" },
  { value: "email_reply", label: "Email Reply" },
  { value: "customer_message", label: "Customer Message" },
  { value: "follow_up", label: "Follow-up" },
] as const;

export const MODE_LABELS: Record<string, string> = {
  chat: "Chat",
  recovery_guide: "Recovery Guide",
  appeal: "Appeal",
  additional_info: "Additional Information",
  email_reply: "Email Reply",
  customer_message: "Customer Message",
  follow_up: "Follow-up",
};

export const SUPPORTED_UPLOAD_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/pdf",
];

export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB

export const STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_STORAGE_BUCKET || "uploads";

export const SUGGESTED_PROMPTS: Array<{ label: string; prompt: string }> = [
  {
    label: "Facebook disabled",
    prompt: "My Facebook account was disabled. What should I do?",
  },
  {
    label: "Instagram hacked",
    prompt: "My Instagram was hacked and I can't log in. How do I recover it?",
  },
  {
    label: "YouTube terminated",
    prompt:
      "My YouTube channel got terminated for a policy violation. Can I appeal?",
  },
  {
    label: "Meta Additional Information",
    prompt:
      "Meta requested Additional Information for my Business Manager account. How should I respond?",
  },
  {
    label: "Gmail disabled",
    prompt: "My Gmail account was disabled. What are my options?",
  },
  {
    label: "AdSense suspended",
    prompt:
      "My AdSense account is suspended for invalid traffic. How can I appeal?",
  },
];
