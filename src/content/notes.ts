// Cross-links to the sister sites, shown on the topic they belong to and on the Sources page.

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

/** Pages carrying guideline links and the author's own text. None in this app. */
export const NOTES: Note[] = [];

/** Where a subject this site leaves out is covered. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {
  'pityriasis-lichen': { text: 'Lichen sclerosus and other genital skin disease are taught with gynecology.', links: [{ label: 'See OB/GYN Master', url: 'https://obgyn-master.vercel.app/learn/vaginitis' }] },
  exanthems: { text: 'Vaccine schedules, catch-up and contraindications are taught elsewhere.', links: [{ label: 'See Prevention Pro', url: 'https://prevention-pro-mocha.vercel.app' }] },
  cellulitis: { text: 'Culture, stains, susceptibility and resistance in the laboratory are taught elsewhere.', links: [{ label: 'See MicroPath Master', url: 'https://micropath-master.vercel.app' }] },
  'newborn-blisters': { text: 'The same infections seen from the pregnancy side are taught with obstetrics.', links: [{ label: 'See OB/GYN Master', url: 'https://obgyn-master.vercel.app/learn/torch' }] },
  'bedside-tests': { text: 'Histopathology and immunohistochemistry have a site of their own; here each disease gets one line.', links: [{ label: 'See Dermatopath Master', url: 'https://dermatopath-master.vercel.app' }] },
};
