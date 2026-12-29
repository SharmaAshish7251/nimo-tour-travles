export interface AdvisorPackageDTO {
  slug: string;
  title: string;
  subtitle: string;
  destinationName: string;
  coverImage: string;
  nights: number;
  days: number;
  pricePerPersonBase: number;
  packageType: string;
  themes: string[];
  routeSummary: string;
  highlights: string[];
}

export interface AdvisorPlanDTO {
  title: string;
  destination: string;
  nights: number;
  days: number;
  estimatedTotalINR: number;
  travelersLabel: string;
  routeSummary: string;
  coverImage: string;
  highlights: string[];
  itineraryDays: { day: number; title: string; summary: string; meals?: string }[];
  hotels: { name: string; starRating: number; location: string; pricePerNightBase: number }[];
  budgetBreakdown: { label: string; amountINR: number }[];
}

export interface AdvisorFaqDTO {
  question: string;
  answer: string;
  category: string;
}

export interface AdvisorContactDTO {
  brandName: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  address: string;
}

export interface ChatMessageDTO {
  id: string;
  role: "user" | "assistant";
  content: string;
  inScope?: boolean;
  notFoundInCatalog?: boolean;
  requestedDestination?: string;
  action?: "open_quote";
  packages?: AdvisorPackageDTO[];
  comparePackages?: AdvisorPackageDTO[];
  faqs?: AdvisorFaqDTO[];
  chips?: string[];
}

export const ADVISOR_STORAGE_KEY = "nimo_advisor_state_v1";

export function createAdvisorSessionId(): string {
  return `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loadSavedAdvisorState(): {
  sessionId?: string;
  messages: ChatMessageDTO[];
  plan: AdvisorPlanDTO | null;
  contact: AdvisorContactDTO | null;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ADVISOR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      sessionId: typeof parsed?.sessionId === "string" ? parsed.sessionId : undefined,
      messages: Array.isArray(parsed?.messages) ? parsed.messages : [],
      plan: parsed?.plan ?? null,
      contact: parsed?.contact ?? null,
    };
  } catch {
    return null;
  }
}

export function saveAdvisorState(payload: {
  sessionId?: string;
  messages: ChatMessageDTO[];
  plan: AdvisorPlanDTO | null;
  contact: AdvisorContactDTO | null;
}) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADVISOR_STORAGE_KEY, JSON.stringify(payload));
  } catch {}
}

export function clearAdvisorState() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ADVISOR_STORAGE_KEY);
  } catch {}
}
