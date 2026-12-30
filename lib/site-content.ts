export const orderOptions = {
  sections: { hero: "Introduction", trust: "Care message", services: "Services", specialties: "Specialized care", about: "About Dalton", visit: "Visit us", payments: "Payment details", insurance: "Insurance" },
  specialties: { tmj: "TMJ question", tmjPrep: "TMJ visit guide", schroth: "Schroth question", schrothPrep: "Scoliosis visit guide", firstVisit: "First visit question", dryNeedling: "Dry needling question" },
  schrothGuide: { bring: "What to bring", imaging: "Imaging details", wear: "What to wear", expect: "What to expect" },
} as const;
export type OrderGroup = keyof typeof orderOptions;
export type LayoutOrder = { [K in OrderGroup]: Array<keyof typeof orderOptions[K]> };
export const defaultOrder: LayoutOrder = {
  sections: ["hero", "trust", "services", "specialties", "about", "visit", "payments", "insurance"],
  specialties: ["tmj", "tmjPrep", "schroth", "schrothPrep", "firstVisit", "dryNeedling"],
  schrothGuide: ["bring", "imaging", "wear", "expect"],
};
export function normalizeOrder(input: unknown): LayoutOrder {
  const candidate = input && typeof input === "object" ? input as Record<string, unknown> : {};
  return Object.fromEntries(Object.entries(defaultOrder).map(([key, defaults]) => {
    const values = Array.isArray(candidate[key]) ? candidate[key] as unknown[] : [];
    return [key, [...new Set([...values.filter(value => typeof value === "string" && (defaults as string[]).includes(value)), ...defaults])]];
  })) as LayoutOrder;
}

export type Service = { number: string; title: string; detail: string };

const dryNeedlingService: Service = {
  number: "05",
  title: "Dry needling",
  detail: "Learn how dry needling targets sensitive areas in muscles. Ask us about availability.",
};

export type SiteContent = {
  layoutOrder: LayoutOrder;
  phone: string;
  bookingUrl: string;
  paymentUrl: string;
  paymentDetails: string;
  topbar: string;
  heroTitle: string;
  heroEmphasis: string;
  heroIntro: string;
  heroNote: string;
  trustStrip: string;
  services: Service[];
  tmjAnswer: string;
  tmjExpectTitle: string;
  tmjExpectBody: string;
  schrothAnswer: string;
  schrothBring: string;
  schrothImagingDetails: string;
  schrothWear: string;
  schrothExpect: string;
  firstVisitAnswer: string;
  dryNeedlingAnswer: string;
  aboutLead: string;
  aboutBody: string;
  visitIntro: string;
  addressLine1: string;
  addressLine2: string;
  hours: string;
  visitActionTitle: string;
  visitActionText: string;
};

export const defaultContent: SiteContent = {
  layoutOrder: defaultOrder,
  phone: "973-396-7694",
  bookingUrl: "#booking-placeholder",
  paymentUrl: "#payment-placeholder",
  paymentDetails: "For questions about your bill, payment options, or insurance coverage, please call our office.",
  topbar: "Now accepting new patients in Denville",
  heroTitle: "Move better.",
  heroEmphasis: "Feel like yourself.",
  heroIntro: "Thoughtful, one-on-one physical therapy for the way you live, work, train, and recover.",
  heroNote: "Please call the office with questions about insurance.",
  trustStrip: "Care that connects the dots — from today’s symptoms to the confidence to keep moving.",
  services: [
    { number: "01", title: "Orthopedic physical therapy", detail: "Pain, injury, post-surgical recovery, strength, and return to activity." },
    { number: "02", title: "TMJ therapy", detail: "A whole-person approach to jaw pain, headaches, clenching, and comfortable movement." },
    { number: "03", title: "Vestibular rehabilitation", detail: "Support for dizziness, balance concerns, vertigo, and confidence on your feet." },
    { number: "04", title: "Schroth & scoliosis care", detail: "Scoliosis-specific exercise and education tailored to your unique curve pattern." },
    dryNeedlingService,
  ],
  tmjAnswer: "TMJ symptoms can be influenced by the jaw, neck, posture, breathing, and daily movement habits. Physical therapy can help assess these connected areas and build a personalized plan to improve mobility, reduce sensitivity, and support more comfortable function.",
  tmjExpectTitle: "What to expect for TMJ care",
  tmjExpectBody: "Your first visit includes a conversation about your symptoms, a gentle assessment of your jaw, neck, posture, and movement, and a personalized plan. Treatment may include education, hands-on techniques, mobility work, and practical exercises to support more comfortable daily function.",
  schrothAnswer: "The Schroth Method is a scoliosis-specific exercise approach that uses individualized posture, breathing, and strengthening strategies. Dalton holds PSSE–Schroth Level 1 certification and tailors care to each patient’s curve pattern and goals.",
  schrothBring: "Please bring a scoliosis series X-ray and any braces you wear. If you wear a brace, remove it at least 6 hours before your first appointment.",
  schrothImagingDetails: "For scoliosis X-rays, please provide a full-spine image in both PA and lateral views, or valid stitched imaging, including the femoral heads. EOS X-rays are recommended for children who need repeated imaging because they use significantly less radiation. Screenshots are acceptable; phone photos of X-rays are not.",
  schrothWear: "Wear clothing that exposes your back for posture-grid photos. This helps us determine your curve type and fully assess your posture.",
  schrothExpect: "Expect an individualized assessment of posture, breathing, movement, and your curve pattern. You’ll learn personalized corrections and exercises, plus clear guidance for practicing them at home.",
  dryNeedlingAnswer: "Dry needling uses thin, sterile needles to target sensitive areas in muscles and surrounding tissue. No medication is injected. It may help reduce muscle discomfort and improve mobility when combined with exercise and other physical therapy treatments. A physical therapist can explain the benefits and risks and help you decide if it’s right for you.",
  firstVisitAnswer: "We’ll start with a conversation about what matters to you, then complete a focused movement assessment. You’ll leave with clarity about your plan and practical next steps.",
  aboutLead: "Dalton Gilligan, DPT brings a whole-body perspective to every plan of care—helping people understand what’s happening, move with less fear, and build lasting confidence.",
  aboutBody: "With extensive training in TMJ and vestibular rehabilitation and PSSE–Schroth Level 1 certification, Dalton combines specialized knowledge with practical, patient-centered treatment.",
  visitIntro: "Conveniently located on Route 10 East in Denville.",
  addressLine1: "3175 Route 10 East",
  addressLine2: "Denville, NJ 07834",
  hours: "Please call the office for current hours.",
  visitActionTitle: "Ready when you are.",
  visitActionText: "Book online, give us a call, or make a secure payment.",
};

export function normalizeContent(input: unknown): SiteContent {
  if (!input || typeof input !== "object") return defaultContent;
  const candidate = input as Partial<SiteContent>;
  const services = Array.isArray(candidate.services) ? candidate.services : defaultContent.services;
  // Existing content predates this service. Add its default once without
  // overwriting saved descriptions, identifiers, or the editor’s card order.
  const hasDryNeedling = services.some(service => service.number === dryNeedlingService.number);
  const content = { ...defaultContent, ...candidate, services: hasDryNeedling ? services : [...services, dryNeedlingService] };
  content.layoutOrder = normalizeOrder(candidate.layoutOrder);
  return content;
}
