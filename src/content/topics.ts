import type { Pillar, Topic } from './types';
import { DOMAINS } from './all';

export const PILLARS: Record<Pillar, { name: string; blurb: string; hue: number }> = {
  basics: { name: 'Reading and treating skin', blurb: 'How skin is built, the words for a rash, skin of every color, bedside tests, topical and systemic drugs, light and small surgery', hue: 24 },
  urgent: { name: 'Emergencies', blurb: 'The sick patient with a rash, purpura with fever, necrotizing infection, toxic shock, burns and erythroderma', hue: 0 },
  children: { name: 'Newborns, birthmarks and genes', blurb: 'The first weeks of life, diaper rash, hemangiomas and other marks, neurofibromatosis, epidermolysis bullosa, ichthyosis', hue: 330 },
  infection: { name: 'Infections and infestations', blurb: 'Childhood exanthems, Kawasaki disease, bacteria, ticks and syphilis, herpes, warts, fungi, scabies and lice', hue: 95 },
  rash: { name: 'Eczema and psoriasis', blurb: 'Atopic and contact dermatitis, hand and leg eczema, psoriasis, pityriasis rosea and lichen planus', hue: 12 },
  reaction: { name: 'Drugs, hives and blisters', blurb: 'Drug eruptions from mild to deadly, erythema multiforme, urticaria, angioedema, pemphigus and pemphigoid', hue: 285 },
  acne: { name: 'Acne and its relatives', blurb: 'Acne from newborn to adult, rosacea, perioral dermatitis and hidradenitis suppurativa', hue: 40 },
  hair: { name: 'Hair, nails and pigment', blurb: 'Shedding, patchy and scarring hair loss, nails, vitiligo, dark marks and sun rashes', hue: 200 },
  systemic: { name: 'Skin and the rest of the body', blurb: 'Lupus, dermatomyositis, scleroderma, granulomas, vasculitis, skin signs of internal disease, leg ulcers', hue: 255 },
  cancer: { name: 'Moles and skin cancer', blurb: 'Moles, dermoscopy, melanoma from first look to treatment, basal and squamous cell cancer and the rare ones', hue: 220 },
};

export const PILLAR_ORDER: Pillar[] = ['basics', 'urgent', 'children', 'infection', 'rash', 'reaction', 'acne', 'hair', 'systemic', 'cancer'];

/** Topics in teaching order: grouped by pillar, domain order within a pillar. */
export const TOPICS: Topic[] = PILLAR_ORDER.flatMap((p) => DOMAINS.flatMap((d) => d.topics).filter((t) => t.pillar === p));
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
