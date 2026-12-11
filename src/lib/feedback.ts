/**
 * Feedback to the site administration travels as notifications (no extra table):
 * each administrator gets one whose link starts with FEEDBACK_LINK and carries the
 * sender id (absent when anonymous) so the administrator can reply. Replies reach
 * the sender signed only as «Сайт әкімшілігі» — administrators' names stay private.
 */
export const FEEDBACK_LINK = "/admin/feedback";
export const FEEDBACK_CATEGORIES = ["Ұсыныс", "Пікір", "Кері байланыс", "Қате туралы хабар", "Сұрақ"] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export const ADMIN_SIGNATURE = "Сайт әкімшілігі";

export function feedbackLink(senderId: string | null): string {
  return senderId ? `${FEEDBACK_LINK}?from=${senderId}` : FEEDBACK_LINK;
}

export function parseFeedbackLink(link: string | null): { isFeedback: boolean; from: string | null; replied: boolean } {
  if (!link || !link.startsWith(FEEDBACK_LINK)) return { isFeedback: false, from: null, replied: false };
  const q = new URLSearchParams(link.split("?")[1] ?? "");
  return { isFeedback: true, from: q.get("from"), replied: q.get("replied") === "1" };
}
