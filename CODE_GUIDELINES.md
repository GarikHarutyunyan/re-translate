# Code guidelines

This is a living document for Re Translate. Add project-wide coding decisions here so contributors and coding assistants can apply them consistently.

## TypeScript

- Write repository source, tests, and tooling scripts in TypeScript. Use `.tsx` for files containing JSX. Use the existing compiler to run developer tooling on supported Node versions.
- Prefix every TypeScript interface name with uppercase `I`, for example `ITranslationProviderProps`. Preserve public names unless the release includes an API change.
- Start every boolean variable, parameter, state value and internal boolean prop with a predicate such as `is`, `has`, `can` or `should`. Use `isOpen`, `hasErrors`, `canSave` and `shouldRefresh`. Keep external names such as HTML `disabled` and public API keys intact. Alias them locally when needed.
- Keep compiled tests and tooling in the ignored dist/test-runtime directory. Commit the TypeScript source.

```ts
// test/example.test.ts compiles into dist/test-runtime/test/example.test.js
interface IOptions { disabled: boolean; }

const canSubmit = ({ disabled: isDisabled }: IOptions) => {
  return !isDisabled;
};
```

## React

- Define React components, hooks, and named functions in React source with `const` and arrow syntax. Use `export const` for named exports.
- Define JSX event handlers outside the returned JSX and pass them by reference, for example `onClick={handleClick}`.

```tsx
export const useDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const handleOpen = () => { setIsOpen(true); };

  return { isOpen, handleOpen };
};
```

## React layout and syntax

- Give each component its own folder and matching filename, for example `Button/Button.tsx` exports `Button`.
- Keep related types in `Button.types.ts`. Put only the props interface in the component file, immediately before its declaration.

```tsx
interface IButtonProps { label: string; }

export const Button = ({ label }: IButtonProps) => {
  return <button>{label}</button>;
};
```

- Use braces for arrow-function bodies and control-flow bodies, including single statements, for example `const double = (n: number) => { return n * 2; };` and `if (isReady) { save(); }`.
- Keep logic outside JSX. Pass literals or direct references as props. Compute comparisons, combined conditions, function calls and formatted values in named variables before the return. Prepare lists outside JSX and compute row-specific values before each row's return.
- For conditional rendering, use a named boolean with `&&`, for example `{isReady && <Button label="Save" />}`.
- Avoid nested ternaries throughout the code. Use `if` blocks for multiple decisions, for example `if (isBusy) { return 'Saving'; } return 'Save';`.

```tsx
const hasReviewErrors = review.some(row => { return Boolean(row.error); });
const isConfirmDisabled = isBusy || !isOpen || review.length !== uploads.length || hasReviewErrors;

return <button disabled={isConfirmDisabled} onClick={onConfirm}>Import</button>;
```

## Component CSS

- Keep all component styles beside the component in `ComponentName.module.css`. Each component imports only its own CSS module as `styles`. Keep page-wide base styles in the application entry point. A child component owns its own styling.
- Use PascalCase for every local class and CSS custom property name, retaining the required `--` prefix. Access classes with dot notation such as `styles.Button` and `styles.ButtonLabel`.

```text
Button/
  Button.tsx
  Button.module.css
  Button.types.ts
```

```css
/* Button.module.css */
.Button {
  --ButtonPadding: 0.5rem;
  padding: var(--ButtonPadding);
}

.ButtonLabel {
  font-weight: 600;
}
```

```tsx
// Button.tsx
import styles from './Button.module.css';

interface IButtonProps { label: string; onClick: () => void; }

export const Button = ({ label, onClick }: IButtonProps) => {
  return (
    <button className={styles.Button} onClick={onClick}>
      <span className={styles.ButtonLabel}>{label}</span>
    </button>
  );
};
```

In React preview and example apps, use `clsx` when combining multiple class names, including conditional classes. Compute the result before returning JSX. For a single class, use `className={styles.Button}` directly.

```tsx
import clsx from 'clsx';

import styles from './Button.module.css';

// Inside Button
const buttonClassName = clsx(styles.Button, isActive && styles.Active, className);

return <button className={buttonClassName}>{label}</button>;
```

## Spacing

- Group consecutive `useState` declarations without blank lines. Keep related variable declarations together. Use one blank line between logical groups, around separate effects and between functions.
- Leave one blank line before the final `return` in a multiline component, hook or helper when another statement precedes it in the same block.

```tsx
const [isOpen, setIsOpen] = useState(false);
const [isBusy, setIsBusy] = useState(false);

useEffect(() => {
  load();
}, []);

const handleOpen = () => {
  setIsOpen(true);
};

const handleClose = () => {
  setIsOpen(false);
};
```

- Separate import groups, export groups, and the surrounding code with blank lines. Keep related statements together within a group.

```ts
import { useState } from 'react';

import type { IButtonState } from './Button.types';

const initialState: IButtonState = { isReady: false };

export { Button };

export type { IButtonState };
```

- Leave a blank line before and after an entire `if / else if / else` chain when adjacent statements exist in the same block. Keep `else` attached to its conditional chain.

```ts
const isReady = validate();

if (isReady) {
  save();
} else {
  showError();
}

refresh();
```

## Verification

Run `npm test` for type checking, the package build and unit tests. Review the style and React conventions above when reviewing the diff.

## Before opening or updating a pull request

- Review the complete diff against its target branch before opening a PR. Repeat the review after addressing feedback, including earlier commits in the PR.
- Follow the affected workflows through their normal entry points. Check upgrades, changed settings, empty inputs, reruns, and partial failures where relevant. For file changes, verify that user-owned files survive, including same-name files the tool did not generate.
- Reproduce and fix actionable findings, add regression coverage, then review the revised diff and run the required checks before opening or updating the PR. Report the checks that ran and any remaining findings or verification gaps.

## Unit tests

- Every utility function added or changed must have unit tests in the same PR. Cover its normal behavior, relevant edge cases, and any error paths it handles.
- Test internal helpers through their observable behavior when they are part of a larger utility. Keep implementation details private where possible.
- Use Node's built-in test runner and assertions. Place tests under test/ and keep fixtures isolated from the source checkout.
- Run `npm test` before opening or updating a PR. Add a regression test when fixing a utility bug.
- The **Unit tests** GitHub Actions workflow runs on PRs into release branches and master, and on pushes to master.
