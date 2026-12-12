export interface Dictionary {
  readonly [key: string]: string | Dictionary;
}

type VariableValue = string | number | boolean | null | undefined | Variables;

export interface Variables {
  readonly [key: string]: VariableValue;
}

export type Translate = (key: string, variables?: Variables) => string;

function readPath(source: unknown, path: string): unknown {
  let value = source;
  for (const part of path.split('.')) {
    if (value === null || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, part)) {
      return undefined;
    }
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

export function createTranslate(dictionary: Dictionary, fallback: Dictionary): Translate {
  return (key, variables) => {
    const active = readPath(dictionary, key);
    const message = typeof active === 'string' ? active : readPath(fallback, key);
    if (typeof message !== 'string') return key;

    return message.replace(/\{\{\s*([^{}\s]+)\s*\}\}/g, (token, path: string) => {
      const value = readPath(variables, path);
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
      }
      return token;
    });
  };
}
