import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newDomain } from '../lib/model';
import { renderListingSite } from '../lib/site-html';

const domain = () => {
  const record = newDomain('example.com', 'luxe');
  record.price = 25000;
  record.contactEmail = 'owner@example.com';
  return record;
};

test('page text is HTML-escaped', () => {
  const record = domain();
  record.content.seoTitle = '</title><script>alert(1)</script>';
  record.content.sections[0]!.title = '<img src=x onerror=alert(1)>';
  const html = renderListingSite(record);
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;/title&gt;&lt;script&gt;'));
});

test('custom JSON-LD cannot close its script tag', () => {
  const html = renderListingSite(domain(), undefined, {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: '</script><script>alert(1)</script>',
  });
  const start = html.indexOf('<script type="application/ld+json">') + '<script type="application/ld+json">'.length;
  const block = html.slice(start, html.indexOf('</script>', start));
  // The whole value stays inside the JSON-LD block and parses back unchanged.
  assert.equal((JSON.parse(block) as { name: string }).name, '</script><script>alert(1)</script>');
});

test('footer links only allow https: and mailto:', () => {
  const record = domain();
  record.content.footer.links = [
    { label: 'Evil', url: 'javascript:alert(1)' },
    { label: 'Site', url: 'https://example.org' },
  ];
  const html = renderListingSite(record);
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('href="https://example.org"'));
});

test('the tracker is embedded only when configured, with its values JSON-encoded', () => {
  assert.ok(!renderListingSite(domain()).includes('siteKey'));
  const html = renderListingSite(domain(), { endpoint: 'https://dash.example.com/api/track', siteKey: 'k"</script>' });
  assert.ok(html.includes('"https://dash.example.com/api/track"'));
  assert.ok(!html.includes('k"</script>'));
});
