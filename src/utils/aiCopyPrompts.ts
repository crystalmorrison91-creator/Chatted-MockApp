export interface AICopyPromptTemplate {
  id: string;
  title: string;
  category: string;
  durationLabel: string;
  summary: string;
  participantsHint: string;
  promptText: string;
}

const STRICT_OUTPUT_FORMAT_RULES = `STRICT OUTPUT FORMAT RULES (MUST FOLLOW SO THE SCRIPT IMPORTS 100% ACCURATELY):
1. Output ONLY the raw conversation script inside a single plain-text block — NO intro sentence, NO explanation, NO summary before or after, and NO bullet points.
2. Separate every new day using a standalone divider line on its own line (WITHOUT any clock time on the divider line):
   ### DAY 1 - MONDAY, SEPTEMBER 7, 2026
   (Increment Day number, weekday, and real calendar date accurately across the full timeline.)
3. Format EVERY message line on its own line as:
   8:32 AM — [Name]: [message]
   (Use realistic 12-hour AM/PM times progressing forward chronologically inside each day. Do NOT wrap timestamps or names in **bold** markdown.)
4. CONSECUTIVE MESSAGES (IMPORTANT): Include realistic back-to-back consecutive messages from the SAME sender (for example, 2 to 4 separate timestamped lines in a row by the same person sending follow-up thoughts, screenshots, or questions before the other person replies). Do NOT make it strictly 1-for-1 ping-pong every time.
5. Include media tokens on their own message lines where natural:
   - Use "📷 Sent a photo" for screenshots/photos
   - Use "[Voice note 0:18]" for voice messages
   - Use "[Document]" for PDFs/statements/agreements
   - Use "[Video]" for screen recordings/clips
   - You may optionally append "(reacted ❤️)" or "(reacted 👍)" at the end of a message line.
6. Use natural emojis sparingly where realistic.`;

export const AI_CONVERSATION_PROMPTS: AICopyPromptTemplate[] = [
  {
    id: 'prompt-2month-investment',
    title: '2-Month Steady Portfolio & Investment Check-In',
    category: 'Finance · 2 Months',
    durationLabel: 'Up to 2 Months (60 Days)',
    summary: 'Steady multi-week progression from onboarding to Week 8 results, with consecutive multi-message follow-ups.',
    participantsHint: 'John (Investor) & Gideon (Account Manager)',
    promptText: `Generate a realistic, steady, chronological 2-month (60-day) two-person messaging conversation spanning from September 7, 2026 to November 6, 2026 between:
- John (Investor)
- Gideon (Account Manager)

Story progression across the 2 months (cover 14+ active check-in days spread evenly across Week 1 through Week 8):
- Week 1 (Sep 7 – Sep 11): Initial goal discussion, risk limits, onboarding guide ("📷 Sent a photo"), $1,500 deposit confirmation ("📷 Sent a photo"), and first steady +3.2% gain.
- Week 2–3 (Sep 15 – Sep 25): Mid-month portfolio adjustment, John sending 3 consecutive messages asking about compounding and volatility before Gideon responds with a "[Voice note 0:24]" and a mid-month breakdown.
- Month 1 Milestone (Oct 5 – Oct 9): End-of-month net summary ("📄 [Document]" statement), John adding capital after reviewing numbers, Gideon sending back-to-back confirmation messages and chart screenshot ("📷 Sent a photo").
- Week 6–7 (Oct 19 – Oct 29): Temporary market dip handled calmly with clear risk controls; Gideon sends consecutive reassuring breakdown messages plus a photo chart update ("📷 Sent a photo").
- Month 2 Close (Nov 2 – Nov 6, 2026): Final 2-month review, partial profit payout screenshot ("📷 Sent a photo"), reactions, and next-quarter plan.

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-2month-brand-deal',
    title: '2-Month Creator Sponsorship & Campaign Retainer',
    category: 'Creator · 2 Months',
    durationLabel: 'Up to 2 Months (56 Days)',
    summary: 'Full 8-week creator-brand collaboration with deliverable bursts, draft videos, approvals, and payout.',
    participantsHint: 'Maya (Creator) & Daniel (Brand Partnerships)',
    promptText: `Generate a realistic, steady 2-month (8-week) two-person messaging script from August 3, 2026 to September 28, 2026 between:
- Maya (Content Creator)
- Daniel (Brand Partnerships Lead)

Timeline across the 2 months (include 12+ dated conversation days spanning August and September):
- Week 1 (Aug 3 – Aug 6): Campaign brief discussion, deliverable scope (4 short-form videos + story links), and signed agreement ("[Document]"). Maya sends 3 consecutive messages clarifying usage rights and timeline before Daniel replies.
- Week 2–3 (Aug 12 – Aug 21): Product box arrival unboxing photo ("📷 Sent a photo"), hook brainstorm, and Draft #1 upload ("[Video]"). Daniel sends back-to-back revision notes plus "(reacted 🔥)".
- Week 4–5 (Aug 29 – Sep 8): Campaign launch analytics screenshot ("📷 Sent a photo"), strong click-through numbers, and bonus tier unlock. Maya follows up with 2 consecutive analytics screenshots ("📷 Sent a photo") and a voice note ("[Voice note 0:19]").
- Week 6–8 (Sep 16 – Sep 28, 2026): Final sponsored post metrics, invoice submission ("[Document]"), payout confirmation screenshot ("📷 Sent a photo"), and renewal offer for Q4.

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-2month-real-estate',
    title: '2-Month Property Search, Inspection & Closing',
    category: 'Real Estate · 2 Months',
    durationLabel: 'Up to 2 Months (58 Days)',
    summary: 'Covers viewing tours, back-to-back buyer questions, inspection photos, escrow milestones, and key handover.',
    participantsHint: 'Marcus (Buyer) & Claire (Property Advisor)',
    promptText: `Generate a realistic 2-month (58-day) two-person conversation spanning from May 4, 2026 to July 1, 2026 between:
- Marcus (Home Buyer)
- Claire (Senior Real Estate Advisor)

Story arc across 13+ dated days over the 2 months:
- Early May (May 4 – May 10): Pre-approval verification, neighborhood criteria, and Claire sending 3 consecutive messages with listing links and exterior photos ("📷 Sent a photo").
- Mid May (May 16 – May 24): Walkthrough impressions ("[Voice note 0:31]"), video walkthrough of the backyard ("[Video]"), and submitting the initial offer ("[Document]"). Marcus sends 4 rapid consecutive messages asking about closing credits and earnest money deadlines.
- Early June (Jun 2 – Jun 15): Home inspection day photos ("📷 Sent a photo"), minor roof credit negotiation, and lender appraisal approval screenshot ("📷 Sent a photo").
- Late June – July 1, 2026: Final walkthrough checklist, closing disclosure review ("[Document]"), wire confirmation photo ("📷 Sent a photo"), and getting the keys ("📷 Sent a photo" (reacted 🎉)).

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-2month-saas-build',
    title: '2-Month App Design & Software Sprint Retainer',
    category: 'Tech · 2 Months',
    durationLabel: 'Up to 2 Months (60 Days)',
    summary: 'Realistic product founder and lead engineer thread across 4 bi-weekly sprints with bug bursts & UI drops.',
    participantsHint: 'Elena (Founder) & Liam (Lead Developer)',
    promptText: `Generate a realistic 2-month (60-day) conversation from July 6, 2026 to September 4, 2026 between:
- Elena (Startup Founder)
- Liam (Lead Full-Stack Developer)

Milestone progression across 14+ active workdays over the 2 months:
- Sprint 1 (Jul 6 – Jul 15): Scope lock ("[Document]"), wireframe concepts ("📷 Sent a photo"), and backend API architecture choices. Elena sends 3 back-to-back messages listing priority edge cases.
- Sprint 2 (Jul 22 – Aug 3): Authentication & billing prototype video ("[Video]"), staging link walkthrough ("[Voice note 0:22]"), and responsive mobile tweak screenshots ("📷 Sent a photo").
- Sprint 3 (Aug 11 – Aug 22): QA testing burst where Elena sends 4 consecutive messages flagging UI polish details and screenshots ("📷 Sent a photo"), followed by Liam replying consecutively as each fix deploys.
- Sprint 4 & Launch (Aug 28 – Sep 4, 2026): Production metrics screenshot ("📷 Sent a photo"), final sprint sign-off, and post-launch v1.1 roadmap planning.

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-6week-custom-supplier',
    title: '6-Week VIP Custom Manufacturing & Logistics Order',
    category: 'E-Commerce · 6 Weeks',
    durationLabel: '6 Weeks (42 Days)',
    summary: 'Buyer & factory rep handling sample revisions, bulk QC photos, tracking docs, and fast back-to-back updates.',
    participantsHint: 'Noah (Store Owner) & Kevin (Production Manager)',
    promptText: `Generate a realistic 6-week (42-day) two-person business conversation from April 6, 2026 to May 18, 2026 between:
- Noah (Boutique Brand Owner)
- Kevin (Factory Production Manager)

Progression across 10+ dated days:
- Week 1 (Apr 6 – Apr 10): Material specs PDF ("[Document]"), Pantone color matching photo ("📷 Sent a photo"), and Noah sending 3 consecutive messages confirming packaging dimensions and logo embossing depth.
- Week 2–3 (Apr 17 – Apr 26): Pre-production sample video ("[Video]"), minor stitching feedback, and revised sample photo ("📷 Sent a photo" (reacted 👍)).
- Week 4–5 (May 2 – May 10): Bulk production line clip ("[Video]"), quality inspection checklist ("[Document]"), and cartons ready for dispatch ("📷 Sent a photo"). Kevin sends back-to-back tracking and airway bill messages.
- Week 6 (May 18, 2026): Warehouse delivery unboxing photo ("📷 Sent a photo"), zero defects confirmed, and planning reorder quantity.

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-4week-mentorship',
    title: '1-Month Trading Mentorship & Chart Execution Log',
    category: 'Mentorship · 1 Month',
    durationLabel: '30 Days (4 Weeks)',
    summary: 'Daily session markups, student sending consecutive chart questions, mentor voice breakdowns, and recap.',
    participantsHint: 'Sam (Student) & Victor (Senior Mentor)',
    promptText: `Generate a realistic 30-day two-person mentorship chat from October 1, 2026 to October 31, 2026 between:
- Sam (Trading Student)
- Victor (Market Mentor)

Progression across 10+ trading days:
- Week 1 (Oct 1 – Oct 5): Watchlist setup, Sam sending 3 consecutive messages with morning chart markups ("📷 Sent a photo") and entry doubts before Victor responds with a breakdown ("[Voice note 0:28]").
- Week 2 (Oct 11 – Oct 15): Live London/NY session recap, disciplined stop-loss follow-through, and clean +2.1R trade screenshot ("📷 Sent a photo").
- Week 3 (Oct 20 – Oct 24): Navigating a losing streak without revenge trading; Victor sends consecutive mindset and risk-sizing rules plus a screen recording ("[Video]").
- Week 4 (Oct 31, 2026): Full monthly journal spreadsheet ("[Document]"), equity curve screenshot ("📷 Sent a photo"), and consistency goals for November.

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-3week-relationship-reunion',
    title: '3-Week Warm Personal Reunion & Trip Planning',
    category: 'Personal · 3 Weeks',
    durationLabel: '21 Days',
    summary: 'Natural everyday conversation with rapid-fire double/triple texts, photos, reactions, and voice notes.',
    participantsHint: 'Hannah & Lucas',
    promptText: `Generate a warm, natural 3-week two-person personal chat spanning from June 1, 2026 to June 22, 2026 between:
- Hannah
- Lucas

Progression across 8+ dated days:
- Early June (Jun 1 – Jun 5): Catching up after work, Hannah sending 3 consecutive rapid-fire messages about concert tickets and dinner plans plus a quick selfie ("📷 Sent a photo" (reacted ❤️)).
- Mid June (Jun 10 – Jun 15): Weekend coastal trip itinerary brainstorm, voice note sharing morning coffee thoughts ("[Voice note 0:15]"), and Lucas sending back-to-back hotel booking screenshots ("📷 Sent a photo") + sunset clip ("[Video]").
- Reunion Day (Jun 21 – Jun 22, 2026): Airport arrival double-texts ("Landed!!", "Wait by gate B4 👋"), dinner photo ("📷 Sent a photo"), and sweet next-day recap.

${STRICT_OUTPUT_FORMAT_RULES}`
  },
  {
    id: 'prompt-multiday-support-desk',
    title: 'Multi-Day Priority Client Onboarding & Recovery Desk',
    category: 'Support · Multi-Day',
    durationLabel: '5 Active Days',
    summary: 'Fast-paced troubleshooting with consecutive error screenshots, verification docs, and verified resolution.',
    participantsHint: 'Olivia (Client) & Ethan (Priority Support Lead)',
    promptText: `Generate a focused 5-day two-person priority support conversation spanning from November 9, 2026 to November 13, 2026 between:
- Olivia (VIP Client)
- Ethan (Priority Account Specialist)

Progression across 5 consecutive days:
- Day 1 (Nov 9): Olivia sends 4 consecutive messages describing a two-factor lock issue along with error screen captures ("📷 Sent a photo"). Ethan responds calmly with ticket reference and verification steps.
- Day 2 (Nov 10): Document verification upload ("[Document]"), security check video clip ("[Video]"), and Ethan sending back-to-back status updates.
- Day 3–4 (Nov 11 – Nov 12): Account unlock confirmation, backup recovery code checklist, and Olivia sending test login screenshot ("📷 Sent a photo" (reacted 🙌)).
- Day 5 (Nov 13, 2026): Security audit sign-off ("[Voice note 0:14]") and warm thank-you wrap-up.

${STRICT_OUTPUT_FORMAT_RULES}`
  }
];
