import type { PayloadDiff } from '../types';

/**
 * Service for comparing two webhook payloads and showing differences.
 *
 * Produces a structured diff that can be rendered in the dashboard or
 * printed to the console. Supports nested objects and arrays.
 */
export class PayloadDiffer {
  /**
   * Compare two webhook payloads and return an array of differences.
   *
   * @param oldPayload - The previous webhook payload.
   * @param newPayload - The new webhook payload.
   * @param basePath   - Starting JSON-path prefix (default: '').
   */
  diff(
    oldPayload: Record<string, unknown>,
    newPayload: Record<string, unknown>,
    basePath = ''
  ): PayloadDiff[] {
    const diffs: PayloadDiff[] = [];
    const allKeys = new Set([...Object.keys(oldPayload), ...Object.keys(newPayload)]);

    for (const key of allKeys) {
      const path = basePath ? `${basePath}.${key}` : key;
      const oldValue = key in oldPayload ? oldPayload[key] : undefined;
      const newValue = key in newPayload ? newPayload[key] : undefined;

      if (!(key in oldPayload)) {
        diffs.push({ path, oldValue: undefined, newValue, type: 'added' });
      } else if (!(key in newPayload)) {
        diffs.push({ path, oldValue, newValue: undefined, type: 'removed' });
      } else if (this.isObject(oldValue) && this.isObject(newValue)) {
        diffs.push(
          ...this.diff(
            oldValue as Record<string, unknown>,
            newValue as Record<string, unknown>,
            path
          )
        );
      } else if (Array.isArray(oldValue) && Array.isArray(newValue)) {
        diffs.push(...this.diffArrays(oldValue as unknown[], newValue as unknown[], path));
      } else if (oldValue !== newValue) {
        diffs.push({ path, oldValue, newValue, type: 'changed' });
      }
    }

    return diffs;
  }

  /**
   * Format a diff array into a human-readable string.
   */
  format(diffs: PayloadDiff[]): string {
    if (diffs.length === 0) {
      return 'No differences found — payloads are identical.';
    }

    const lines: string[] = [`${diffs.length} difference(s) found:\n`];

    for (const d of diffs) {
      switch (d.type) {
        case 'added':
          lines.push(`  + ${d.path}: ${JSON.stringify(d.newValue)}`);
          break;
        case 'removed':
          lines.push(`  - ${d.path}: ${JSON.stringify(d.oldValue)}`);
          break;
        case 'changed':
          lines.push(`  ~ ${d.path}: ${JSON.stringify(d.oldValue)} → ${JSON.stringify(d.newValue)}`);
          break;
      }
    }

    return lines.join('\n');
  }

  // ── Private helpers ──────────────────────────────────────────────────

  private isObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  private diffArrays(oldArr: unknown[], newArr: unknown[], path: string): PayloadDiff[] {
    const diffs: PayloadDiff[] = [];
    const maxLen = Math.max(oldArr.length, newArr.length);

    for (let i = 0; i < maxLen; i++) {
      const itemPath = `${path}[${i}]`;

      if (i >= oldArr.length) {
        diffs.push({ path: itemPath, oldValue: undefined, newValue: newArr[i], type: 'added' });
      } else if (i >= newArr.length) {
        diffs.push({ path: itemPath, oldValue: oldArr[i], newValue: undefined, type: 'removed' });
      } else if (this.isObject(oldArr[i]) && this.isObject(newArr[i])) {
        diffs.push(
          ...this.diff(
            oldArr[i] as Record<string, unknown>,
            newArr[i] as Record<string, unknown>,
            itemPath
          )
        );
      } else if (oldArr[i] !== newArr[i]) {
        diffs.push({ path: itemPath, oldValue: oldArr[i], newValue: newArr[i], type: 'changed' });
      }
    }

    return diffs;
  }
}
