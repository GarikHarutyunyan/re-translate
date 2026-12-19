import assert from 'node:assert/strict';
import test from 'node:test';

import { createTranslate } from '../src/messages';

test('resolves nested text, fallbacks, and intentionally empty strings', () => {
  const t = createTranslate(
    { account: { empty: '', welcome: 'Բարի գալուստ' }, settings: {} },
    { account: { empty: 'Fallback', welcome: 'Welcome', signOut: 'Sign out' }, settings: 'Settings' },
  );

  assert.equal(t('account.welcome'), 'Բարի գալուստ');
  assert.equal(t('account.signOut'), 'Sign out');
  assert.equal(t('account.empty'), '');
  assert.equal(t('settings'), 'Settings');
  assert.equal(t('account'), 'account');
  assert.equal(t('missing.key'), 'missing.key');
});

test('interpolates nested, repeated and literal variable values', () => {
  const t = createTranslate({
    message: '{{user.name}} / {{ user.name }} / {{count}} / {{ready}} / {{missing}} / {{nil}}',
  }, {});

  assert.equal(t('message', {
    user: { name: '{{count}}' },
    count: 0,
    ready: false,
    nil: null,
  }), '{{count}} / {{count}} / 0 / false / {{missing}} / {{nil}}');
});

test('ignores inherited dictionary and variable properties', () => {
  const dictionary = Object.assign(Object.create({ hidden: 'Inherited' }), { label: '{{hidden}}' });
  const variables = Object.create({ hidden: 'Inherited' });
  const t = createTranslate(dictionary, {});

  assert.equal(t('hidden'), 'hidden');
  assert.equal(t('label', variables), '{{hidden}}');
});

test('accepts interpolation values backed by TypeScript interfaces', () => {
  interface IUser {
    name: string;
  }

  const user: IUser = { name: 'Ani' };
  const t = createTranslate({ nested: 'Hello, {{user.name}}!', direct: 'Hello, {{name}}!' }, {});

  assert.equal(t('nested', { user }), 'Hello, Ani!');
  assert.equal(t('direct', user), 'Hello, Ani!');
});
