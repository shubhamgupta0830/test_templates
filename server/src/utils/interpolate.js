/**
 * Resolves {{variableName}} tokens inside a plain-text script body.
 * @param {string} scriptText - The raw script text containing {{token}} placeholders
 * @param {Object|Map} variableValues - Key-value map of variable values
 * @returns {string} Script text with all known tokens replaced
 */
export function resolveText(scriptText, variableValues) {
  const values = variableValues instanceof Map
    ? Object.fromEntries(variableValues)
    : (variableValues ?? {});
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
