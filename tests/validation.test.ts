import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyContent } from '../lib/model';
import { domainCreateSchema, hostnameSchema, parseCustomSchema } from '../lib/domain-validation';

test('hostnames', () => {
  for (const ok of ['example.com', 'my-site.co.uk', 'EXAMPLE.AI']) assert.ok(hostnameSchema.safeParse(ok).success, ok);
  for (const bad of ['localhost', '-bad.com', 'bad-.com', 'a b.com', 'http://example.com', 'example.com/path', 'x'.repeat(250) + '.com'])
    assert.ok(!hostnameSchema.safeParse(bad).success, bad);
  assert.equal(hostnameSchema.parse(' Example.COM '), 'example.com');
});

const valid = () => ({
  name: 'example.com', theme: 'luxe', price: 1000, niche: 'AI', contactEmail: '', keywords: ['ai'],
  content: emptyContent('example.com'),
});

test('domain input limits', () => {
  assert.ok(domainCreateSchema.safeParse(valid()).success);
  assert.ok(!domainCreateSchema.safeParse({ ...valid(), price: -1 }).success);
  assert.ok(!domainCreateSchema.safeParse({ ...valid(), theme: 'unknown' }).success);
  assert.ok(!domainCreateSchema.safeParse({ ...valid(), contactEmail: 'not-an-email' }).success);
  const content = emptyContent('example.com');
  content.footer.links = [{ label: 'x', url: 'javascript:alert(1)' }];
  assert.ok(!domainCreateSchema.safeParse({ ...valid(), content }).success);
});

test('custom JSON-LD must be a schema.org object', () => {
  assert.equal(parseCustomSchema('  '), null);
  assert.deepEqual(parseCustomSchema('{"@context":"https://schema.org","@type":"Product"}'), { '@context': 'https://schema.org', '@type': 'Product' });
  assert.throws(() => parseCustomSchema('[]'));
  assert.throws(() => parseCustomSchema('{"@type":"Product"}'));
  assert.throws(() => parseCustomSchema('{"@context":"https://schema.org"}'));
  assert.throws(() => parseCustomSchema('not json'));
});
