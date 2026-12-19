import assert from 'node:assert/strict';
import test from 'node:test';

import { createLocaleStore } from '../src/locale-store';
import type { IDictionary } from '../src/messages';

test('loads only the requested locale and reuses the cached dictionary', async () => {
  const calls: string[] = [];
  const store = createLocaleStore({
    initialLanguage: 'en',
    initialDictionary: { title: 'Hello', fallback: 'Fallback' },
    loaders: {
      hy: async () => {
        calls.push('hy');
        return { title: 'Բարև' };
      },
      fr: async () => {
        calls.push('fr');
        return { title: 'Bonjour' };
      },
    },
  });

  assert.deepEqual(calls, []);
  const observed: Array<[string, string | null]> = [];
  const unsubscribe = store.subscribe(() => {
    const { language, loadingLanguage } = store.getSnapshot();
    observed.push([language, loadingLanguage]);
  });
  assert.equal(await store.changeLanguage('hy'), true);
  assert.deepEqual(observed, [['en', 'hy'], ['hy', null]]);
  assert.equal(store.getSnapshot().t('title'), 'Բարև');
  assert.equal(store.getSnapshot().t('fallback'), 'Fallback');

  unsubscribe();
  await store.changeLanguage('en');
  await store.changeLanguage('hy');
  assert.deepEqual(calls, ['hy']);
  assert.equal(observed.length, 2);
});

test('deduplicates pending imports and applies only the latest selection', async () => {
  let resolveArmenian!: (dictionary: IDictionary) => void;
  const armenian = new Promise<IDictionary>((resolve) => {
    resolveArmenian = resolve;
  });
  let loads = 0;
  const store = createLocaleStore({
    initialLanguage: 'en',
    initialDictionary: {},
    loaders: {
      hy: () => {
        loads++;
        return armenian;
      },
      fr: async () => {
        return { hello: 'Bonjour' };
      },
    },
  });

  const first = store.changeLanguage('hy');
  const second = store.changeLanguage('hy');
  assert.equal(store.getSnapshot().language, 'en');
  assert.equal(await store.changeLanguage('fr'), true);

  resolveArmenian({ hello: 'Բարև' });
  assert.equal(await first, false);
  assert.equal(await second, false);
  assert.equal(store.getSnapshot().language, 'fr');
  assert.equal(await store.changeLanguage('hy'), true);
  assert.equal(store.getSnapshot().language, 'hy');
  assert.equal(loads, 1);
});

test('keeps the active locale on failure and retries the next selection', async () => {
  const failure = new Error('Network unavailable');
  let attempts = 0;
  const store = createLocaleStore({
    initialLanguage: 'en',
    initialDictionary: { title: 'Hello' },
    loaders: {
      hy: async () => {
        if (attempts++ === 0) {
          throw failure;
        }

        return { title: 'Բարև' };
      },
    },
  });

  assert.equal(await store.changeLanguage('hy'), false);
  assert.equal(store.getSnapshot().language, 'en');
  assert.equal(store.getSnapshot().t('title'), 'Hello');
  assert.equal(store.getSnapshot().loadingLanguage, null);
  assert.equal(store.getSnapshot().error, failure);
  assert.equal(await store.changeLanguage('hy'), true);
  assert.equal(store.getSnapshot().error, null);
  assert.equal(await store.changeLanguage('constructor'), false);
  assert.match(store.getSnapshot().error?.message ?? '', /No dictionary loader/);
  assert.equal(store.getSnapshot().language, 'hy');
});

test('choosing the active locale supersedes a pending request', async () => {
  const store = createLocaleStore({
    initialLanguage: 'en',
    initialDictionary: {},
    loaders: {
      hy: async () => {
        return {};
      },
    },
  });

  const pending = store.changeLanguage('hy');
  assert.equal(await store.changeLanguage('en'), true);
  assert.equal(await pending, false);
  assert.equal(store.getSnapshot().language, 'en');
  assert.equal(store.getSnapshot().loadingLanguage, null);
});

test('rejects invalid JSON dictionaries without caching them', async () => {
  const responses = ['[]', 'null', '{"account":{"welcome":42}}', '{"account":{"welcome":"Բարև"}}'];
  let attempts = 0;
  const store = createLocaleStore({
    initialLanguage: 'en',
    initialDictionary: { account: { welcome: 'Hello' } },
    loaders: {
      hy: async () => {
        return JSON.parse(responses[attempts++]);
      },
    },
  });

  for (let attempt = 0; attempt < 3; attempt++) {
    assert.equal(await store.changeLanguage('hy'), false);
    const snapshot = store.getSnapshot();
    assert.equal(snapshot.language, 'en');
    assert.equal(snapshot.loadingLanguage, null);
    assert.equal(snapshot.t('account.welcome'), 'Hello');
    assert.match(snapshot.error?.message ?? '', /Invalid dictionary for "hy"/);
  }

  assert.equal(await store.changeLanguage('hy'), true);
  assert.equal(store.getSnapshot().language, 'hy');
  assert.equal(store.getSnapshot().t('account.welcome'), 'Բարև');
  assert.equal(attempts, responses.length);
});
