import assert from 'node:assert/strict';
import { test } from 'node:test';
import { credentialsMatch, crossSiteWriteReason, parseBasicAuth, safeEqual } from '../lib/request-guard';

const basic = (user: string, password: string) =>
  'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(`${user}:${password}`)));

test('safeEqual compares whole strings', () => {
  assert.ok(safeEqual('secret', 'secret'));
  assert.ok(!safeEqual('secret', 'secreT'));
  assert.ok(!safeEqual('secret', 'secret-longer'));
  assert.ok(!safeEqual('', 'x'));
});

test('Basic auth: right and wrong credentials, UTF-8 passwords, malformed headers', () => {
  assert.ok(credentialsMatch(basic('owner', 'pässwörd'), 'owner', 'pässwörd'));
  assert.ok(credentialsMatch(basic('owner', 'a:b:c'), 'owner', 'a:b:c'));
  assert.ok(!credentialsMatch(basic('owner', 'wrong'), 'owner', 'pässwörd'));
  assert.ok(!credentialsMatch(basic('other', 'pässwörd'), 'owner', 'pässwörd'));
  assert.ok(!credentialsMatch(null, 'owner', 'x'));
  assert.ok(!credentialsMatch('Bearer abc', 'owner', 'x'));
  assert.equal(parseBasicAuth('Basic !!!not-base64'), null);
  assert.equal(parseBasicAuth('Basic ' + btoa('no-colon')), null);
});

const write = (overrides: Partial<Parameters<typeof crossSiteWriteReason>[0]>) =>
  crossSiteWriteReason({
    method: 'POST',
    host: 'dash.example.com',
    origin: 'https://dash.example.com',
    secFetchSite: 'same-origin',
    contentType: 'application/json',
    ...overrides,
  });

test('same-origin JSON writes and all reads are allowed', () => {
  assert.equal(write({}), null);
  assert.equal(write({ contentType: 'application/json; charset=utf-8' }), null);
  assert.equal(write({ method: 'GET', secFetchSite: 'cross-site', contentType: null }), null);
  assert.equal(write({ secFetchSite: null, origin: null }), null); // curl / scripts with credentials
});

test('cross-site browser writes are refused', () => {
  assert.ok(write({ secFetchSite: 'cross-site', origin: 'https://evil.example' }));
  assert.ok(write({ secFetchSite: 'same-site', origin: 'https://other.example.com' }));
  // Older browsers: no Sec-Fetch-Site, so Origin is compared with the host.
  assert.ok(write({ secFetchSite: null, origin: 'https://evil.example' }));
  assert.ok(write({ secFetchSite: null, origin: 'null' }));
});

test('behind a reverse proxy, X-Forwarded-Host counts as this host', () => {
  assert.equal(write({ secFetchSite: null, host: '127.0.0.1:3000', forwardedHost: 'dash.example.com' }), null);
  assert.ok(write({ secFetchSite: null, host: '127.0.0.1:3000', forwardedHost: null }));
});

test('writes must be JSON (form and text/plain posts need no CORS preflight)', () => {
  assert.ok(write({ contentType: 'text/plain;charset=UTF-8' }));
  assert.ok(write({ contentType: 'application/x-www-form-urlencoded' }));
  assert.ok(write({ contentType: null }));
  assert.ok(write({ method: 'PATCH', contentType: 'multipart/form-data; boundary=x' }));
});
