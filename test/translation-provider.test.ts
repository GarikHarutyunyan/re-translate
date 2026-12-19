import assert from 'node:assert/strict';
import test from 'node:test';

import { JSDOM } from 'jsdom';
import { act, createElement, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

import { TranslationProvider, useTranslation } from '../src';
import type { Dictionary, Translation, TranslationOptions } from '../src';

let cleanup: (() => Promise<void>) | undefined;

test.afterEach(async () => {
  const dispose = cleanup;
  cleanup = undefined;
  await dispose?.();
});

async function renderTranslation(options: TranslationOptions) {
  const { window } = new JSDOM('<main></main>');
  const globals = { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true };
  const previous = new Map<string, PropertyDescriptor | undefined>();

  for (const [key, value] of Object.entries(globals)) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }

  const container = window.document.querySelector('main');
  assert.ok(container);
  const root = createRoot(container);
  let currentTranslation: Translation | undefined;

  cleanup = async () => {
    try {
      await act(async () => {
        root.unmount();
      });
    } finally {
      window.close();

      for (const [key, descriptor] of previous) {
        if (descriptor) {
          Object.defineProperty(globalThis, key, descriptor);
        } else {
          Reflect.deleteProperty(globalThis, key);
        }
      }
    }
  };

  const Consumer = () => {
    const translation = useTranslation();
    const title = translation.t('title');

    useEffect(() => {
      currentTranslation = translation;
    }, [translation]);

    return createElement('p', null, title);
  };

  await act(async () => {
    root.render(createElement(TranslationProvider, options, createElement(Consumer)));
  });

  const read = () => {
    assert.ok(currentTranslation);

    return currentTranslation;
  };

  const select = async (language: string) => {
    let isApplied = false;
    await act(async () => {
      isApplied = await read().changeLanguage(language);
    });

    return isApplied;
  };

  return { read, select, container };
}

function deferredDictionary() {
  let resolve!: (dictionary: Dictionary) => void;
  const promise = new Promise<Dictionary>((complete) => {
    resolve = complete;
  });

  return { promise, resolve };
}

const initialDictionary = { title: 'Hello', fallback: 'Fallback' };

test('renders the initial language, lazily loads another, and reuses it on return', async () => {
  const nextDictionary = deferredDictionary();
  const calls: string[] = [];
  const preview = await renderTranslation({
    initialLanguage: 'en',
    initialDictionary,
    loaders: {
      hy: () => {
        calls.push('hy');

        return nextDictionary.promise;
      },
      fr: async () => {
        calls.push('fr');

        return { title: 'Bonjour' };
      },
    },
  });

  assert.equal(preview.container.textContent, 'Hello');
  assert.deepEqual(calls, []);

  let pending!: Promise<boolean>;
  await act(async () => {
    pending = preview.read().changeLanguage('hy');
  });

  assert.equal(preview.read().language, 'en');
  assert.equal(preview.read().loadingLanguage, 'hy');
  assert.equal(preview.container.textContent, 'Hello');

  await act(async () => {
    nextDictionary.resolve({ title: 'Բարև' });
    assert.equal(await pending, true);
  });

  assert.equal(preview.container.textContent, 'Բարև');
  assert.equal(preview.read().t('fallback'), 'Fallback');
  assert.equal(await preview.select('en'), true);
  assert.equal(await preview.select('hy'), true);
  assert.deepEqual(calls, ['hy']);
});

test('shares pending loads and keeps the latest selection after an older response', async () => {
  const armenian = deferredDictionary();
  let loads = 0;
  const preview = await renderTranslation({
    initialLanguage: 'en',
    initialDictionary,
    loaders: {
      hy: () => {
        loads++;

        return armenian.promise;
      },
      fr: async () => {
        return { title: 'Bonjour' };
      },
    },
  });

  let first!: Promise<boolean>;
  let second!: Promise<boolean>;
  await act(async () => {
    first = preview.read().changeLanguage('hy');
    second = preview.read().changeLanguage('hy');
  });

  assert.equal(preview.read().loadingLanguage, 'hy');
  assert.equal(preview.container.textContent, 'Hello');
  assert.equal(await preview.select('fr'), true);

  await act(async () => {
    armenian.resolve({ title: 'Բարև' });
    assert.deepEqual(await Promise.all([first, second]), [false, false]);
  });

  assert.equal(preview.read().language, 'fr');
  assert.equal(preview.container.textContent, 'Bonjour');
  assert.equal(await preview.select('hy'), true);
  assert.equal(preview.container.textContent, 'Բարև');
  assert.equal(loads, 1);
});

test('keeps the current language on failure and retries through the hook', async () => {
  const failure = new Error('Network unavailable');
  let attempts = 0;
  const preview = await renderTranslation({
    initialLanguage: 'en',
    initialDictionary,
    loaders: {
      hy: async () => {
        if (attempts++ === 0) {
          throw failure;
        }

        return { title: 'Բարև' };
      },
    },
  });

  assert.equal(await preview.select('hy'), false);
  assert.equal(preview.container.textContent, 'Hello');
  assert.equal(preview.read().language, 'en');
  assert.equal(preview.read().loadingLanguage, null);
  assert.equal(preview.read().error, failure);
  assert.equal(await preview.select('hy'), true);
  assert.equal(preview.container.textContent, 'Բարև');
  assert.equal(preview.read().error, null);
  assert.equal(attempts, 2);

  assert.equal(await preview.select('constructor'), false);
  assert.match(preview.read().error?.message ?? '', /No dictionary loader/);
  assert.equal(preview.read().language, 'hy');
});

test('choosing the current locale cancels a pending switch', async () => {
  const armenian = deferredDictionary();
  const preview = await renderTranslation({
    initialLanguage: 'en',
    initialDictionary,
    loaders: {
      hy: () => {
        return armenian.promise;
      },
    },
  });

  let pending!: Promise<boolean>;
  await act(async () => {
    pending = preview.read().changeLanguage('hy');
  });

  assert.equal(await preview.select('en'), true);

  await act(async () => {
    armenian.resolve({ title: 'Բարև' });
    assert.equal(await pending, false);
  });

  assert.equal(preview.read().language, 'en');
  assert.equal(preview.read().loadingLanguage, null);
  assert.equal(preview.container.textContent, 'Hello');
});

test('uses the latest cached selection when two changes occur before a render', async () => {
  const preview = await renderTranslation({
    initialLanguage: 'en',
    initialDictionary,
    loaders: {
      hy: async () => {
        return { title: 'Բարև' };
      },
    },
  });

  assert.equal(await preview.select('hy'), true);

  await act(async () => {
    const { changeLanguage } = preview.read();
    const first = changeLanguage('en');
    const second = changeLanguage('hy');
    assert.deepEqual(await Promise.all([first, second]), [true, true]);
  });

  assert.equal(preview.read().language, 'hy');
  assert.equal(preview.container.textContent, 'Բարև');
});

test('rejects invalid JSON dictionaries and retries without caching them', async () => {
  const responses = ['[]', 'null', '{"account":{"welcome":42}}', '{"title":"Բարև"}'];
  let attempts = 0;
  const preview = await renderTranslation({
    initialLanguage: 'en',
    initialDictionary,
    loaders: {
      hy: async () => {
        return JSON.parse(responses[attempts++]);
      },
    },
  });

  for (let attempt = 0; attempt < 3; attempt++) {
    assert.equal(await preview.select('hy'), false);
    assert.equal(preview.read().language, 'en');
    assert.equal(preview.read().loadingLanguage, null);
    assert.equal(preview.container.textContent, 'Hello');
    assert.match(preview.read().error?.message ?? '', /Invalid dictionary for "hy"/);
  }

  assert.equal(await preview.select('hy'), true);
  assert.equal(preview.container.textContent, 'Բարև');
  assert.equal(attempts, responses.length);
});
