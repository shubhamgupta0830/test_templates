/**
 * Client-side mirror of server/src/utils/interpolate.js
 * Resolves {{variableName}} tokens in a plain-text script body.
 */
export function resolveText(scriptText, variableValues) {
  const values = variableValues ?? {};
  return (scriptText ?? '').replace(/\{\{(\w+)\}\}/g, (_, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : `{{${key}}}`
  );
}

/** Extract unique {{variableName}} token keys from a script text string */
export function extractTokens(scriptText) {
  const tokens = new Set();
  const matches = (scriptText ?? '').matchAll(/\{\{(\w+)\}\}/g);
  for (const m of matches) tokens.add(m[1]);
  return [...tokens];
}
