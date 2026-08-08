export type ChatMode =
  | "chat"
  | "recovery_guide"
  | "appeal"
  | "additional_info"
  | "email_reply"
  | "customer_message"
  | "follow_up";

export type UserRole = "user" | "admin";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  preferred_language: "en" | "bn";
  created_at: string;
  updated_at: string;
}

export interface Chat {
  id: string;
  user_id: string;
  title: string;
  mode: ChatMode;
  platform: string | null;
  status: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  user_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  mode: ChatMode | null;
  platform: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Upload {
  id: string;
  user_id: string;
  chat_id: string | null;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  storage_bucket: string;
  public_url: string | null;
  extracted_text: string | null;
  extracted_data: Record<string, unknown>;
  ocr_engine: string | null;
  ocr_status: string;
  ocr_error: string | null;
  created_at: string;
}

export interface GeneratedAppeal {
  id: string;
  user_id: string;
  chat_id: string | null;
  platform: string;
  case_id: string | null;
  reference_number: string | null;
  title: string | null;
  body: string;
  language: string;
  status: string;
  created_at: string;
}

export interface GeneratedAdditionalInfo {
  id: string;
  user_id: string;
  chat_id: string | null;
  platform: string;
  case_id: string | null;
  reference_number: string | null;
  body: string;
  language: string;
  status: string;
  created_at: string;
}

export interface GeneratedEmailReply {
  id: string;
  user_id: string;
  chat_id: string | null;
  platform: string | null;
  original_email_id: string | null;
  subject: string | null;
  body: string;
  language: string;
  status: string;
  created_at: string;
}

export interface GeneratedCustomerReply {
  id: string;
  user_id: string;
  chat_id: string | null;
  client_name: string | null;
  body: string;
  language: string;
  status: string;
  created_at: string;
}

/** Structured data the AI extracts from OCR text / user input. */
export interface ExtractedCaseInfo {
  platform?: string;
  error?: string;
  notice?: string;
  report_number?: string;
  case_id?: string;
  reference_number?: string;
  email?: string;
  reason?: string;
  required_action?: string;
  account_name?: string;
  account_type?: string;
  issued_at?: string;
}

/** Chat history message sent to the AI. */
export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Attachments uploaded with a chat message. */
export interface ChatAttachment {
  id?: string;
  name: string;
  type: string;
  size: number;
  url?: string;
  /** Already-extracted OCR text when available. */
  extractedText?: string;
  /** Structured facts extracted from the file. */
  extractedData?: ExtractedCaseInfo;
}

/** Payload for the /api/chat endpoint. */
export interface ChatRequest {
  chatId?: string | null;
  messages: AiMessage[];
  attachments?: ChatAttachment[];
  language?: "en" | "bn";
  stream?: boolean;
}

/** Decision from the smart mode router. */
export interface ModeDecision {
  mode: ChatMode;
  platform: string | null;
  needsFollowUp: boolean;
  followUpQuestions: string[];
  reason: string;
  detectedLanguage: "en" | "bn";
  extracted: ExtractedCaseInfo;
}
