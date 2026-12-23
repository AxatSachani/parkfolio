import { DomainRecord, newDomain } from '@/lib/model';

export function createThemePreview(theme: DomainRecord['theme'], hostname='northstar.ai'): DomainRecord {
  const domain = newDomain(hostname, theme);
  domain.price = 24900;
  domain.niche = 'AI & technology';
  domain.contactEmail = `hello@${hostname}`;
  domain.keywords = ['AI brand name', 'technology domain', 'startup domain'];
  domain.headline = 'A clearer name for what comes next.';
  domain.description = 'A premium technology domain for a company ready to lead its category.';
  domain.content = {
    ...domain.content,
    seoTitle: `${hostname} — A name for what comes next`,
    seoDescription: `A premium AI domain for your next big idea. Explore the opportunity and get in touch.`,
    socialTitle: `Meet ${hostname}`,
    socialDescription: 'A clear, confident name for the next generation of technology.',
    sections: [
      { id: 'hero', kind: 'hero', enabled: true, eyebrow: 'A premium AI domain', title: 'A clearer name for what comes next.', body: 'Northstar.ai gives your next idea a memorable home. Build a product, platform, or company with a name made to lead.', buttonLabel: 'Make an inquiry' },
      { id: 'opportunity', kind: 'text', enabled: true, eyebrow: 'The opportunity', title: 'Give your ambition a name people remember.', body: 'Short, confident, and easy to share, Northstar.ai can help your business make a strong first impression from day one.', buttonLabel: '' },
      { id: 'features', kind: 'features', enabled: true, eyebrow: 'Why this domain', title: 'A strong foundation for a bold idea.', body: 'Distinctive naming. Clear category fit. A trusted .ai address that is easy to say, spell, and remember.', buttonLabel: 'Explore the opportunity' },
      { id: 'faq', kind: 'faq', enabled: true, eyebrow: 'Common questions', title: 'A straightforward path to ownership.', body: 'How do I acquire it? Send an inquiry and we will respond with the next steps. Is the transfer secure? The domain can be transferred through your preferred registrar or a trusted escrow service.', buttonLabel: '' },
      { id: 'contact', kind: 'contact', enabled: true, eyebrow: 'Start a conversation', title: 'Let’s talk about your next move.', body: 'Ask a question or make an offer. Share a little about your plans and we will get back to you.', buttonLabel: 'Send inquiry' },
    ],
    footer: { ...domain.content.footer, notice: `${hostname} is available for acquisition. Transfer terms can be discussed directly.`, copyright: `© ${hostname} · Premium domain listing`, showAskingPrice: true, links: [{ label: 'Contact', url: `mailto:hello@${hostname}` }] },
  };
  return domain;
}
