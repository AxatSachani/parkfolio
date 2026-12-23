export type DomainStatus = 'Live' | 'Draft' | 'Needs setup';
export type ThemeId = 'luxe' | 'launch' | 'editorial' | 'prism' | 'mono' | 'botanical';
export type SectionKind = 'hero' | 'text' | 'features' | 'faq' | 'contact';
export interface SiteSection {
  id: string;
  kind: SectionKind;
  enabled: boolean;
  eyebrow: string;
  title: string;
  body: string;
  buttonLabel: string;
}
export interface FooterLink { label: string; url: string }
export interface SiteFooter {
  notice: string;
  copyright: string;
  showAskingPrice: boolean;
  links: FooterLink[];
}
export interface SiteContent {
  seoTitle: string;
  seoDescription: string;
  socialTitle: string;
  socialDescription: string;
  sections: SiteSection[];
  footer: SiteFooter;
  customSchema: string;
}
export interface DomainRecord {
  id: string;
  name: string;
  status: DomainStatus;
  theme: ThemeId;
  price: number;
  visitors30d: number;
  inquiries: number;
  addedAt: string;
  niche: string;
  headline: string;
  description: string;
  keywords: string[];
  contactEmail: string;
  content: SiteContent;
  siteKey?: string;
  deploymentUrl?: string;
  publishedAt?: string;
  version?: number;
}
export const emptyContent = (name: string): SiteContent => ({
  seoTitle: `${name} — Premium domain for sale`,
  seoDescription: `${name} is available for acquisition. Get in touch to make this domain yours.`,
  socialTitle: `${name} is available`,
  socialDescription: `${name} is ready for its next chapter.`,
  sections: [
    { id: crypto.randomUUID(), kind: 'hero', enabled: true, eyebrow: 'A domain with room to grow', title: 'A name that opens doors.', body: 'A memorable address for your next idea. Make this domain yours and build what comes next.', buttonLabel: 'Make an inquiry' },
    { id: crypto.randomUUID(), kind: 'features', enabled: true, eyebrow: 'Why this domain', title: 'Built for a big first impression.', body: 'Short, clear, and easy to remember. A brandable foundation for a product people will love.', buttonLabel: 'Explore the opportunity' },
    { id: crypto.randomUUID(), kind: 'contact', enabled: true, eyebrow: 'Start a conversation', title: 'Make it yours.', body: 'Ask a question or make an offer. We usually reply within one business day.', buttonLabel: 'Contact the owner' },
  ],
  footer: { notice: 'This domain is offered for sale. All rights transfer upon a completed purchase.', copyright: `© ${new Date().getFullYear()} ${name}`, showAskingPrice: true, links: [{ label: 'Contact', url: 'mailto:' }] },
  customSchema: '',
});
export const newDomain = (name: string, theme: ThemeId): DomainRecord => ({
  id: crypto.randomUUID(), name, status: 'Needs setup', theme, price: 0,
  visitors30d: 0, inquiries: 0, addedAt: new Date().toISOString().slice(0,10),
  niche: '', headline: 'A name that opens doors.', description: '', keywords: [], contactEmail: '',
  content: emptyContent(name), version: 1,
});
export const themes = [
  {id:'luxe' as const,name:'Luxe',category:'Premium',description:'A warm gallery layout with a dimensional gold monogram and refined serif type.',swatch:['#f2eee7','#21342d','#a97945']},
  {id:'launch' as const,name:'Launch',category:'Technology',description:'A dark, animated orbital scene with a rotating 3D cube and neon details.',swatch:['#090d1b','#f3f4fb','#a6f078']},
  {id:'editorial' as const,name:'Editorial',category:'Magazine',description:'An asymmetrical print-inspired composition with paper layers and expressive serif type.',swatch:['#f8f5ec','#26241f','#c46145']},
  {id:'prism' as const,name:'Prism',category:'Creative tech',description:'Iridescent gradients, luminous glass geometry, and playful motion.',swatch:['#f0edff','#211945','#ff668a']},
  {id:'mono' as const,name:'Mono',category:'Brutalist',description:'Bold black-and-white typography, hard edges, and electric accent blocks.',swatch:['#f5f5f1','#111111','#d7ff35']},
  {id:'botanical' as const,name:'Botanical',category:'Organic',description:'Soft botanical colors, sculpted leaf forms, and calm natural movement.',swatch:['#eaf0e4','#1d392e','#c26e4d']},
];
