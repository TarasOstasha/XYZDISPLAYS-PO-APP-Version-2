export const KIT_MULTIPLIER_MAX = 99;

const STRICT_DELIMITER = ' // ';
const TOLERANT_DELIMITER = /\s*\/\/\s*/;
const VALID_MULTIPLIER = /^([^:]+):([1-9]\d*)$/;

const splitGroup = (group, mode) => {
  const value = String(group ?? '');
  return mode === 'tolerant'
    ? value.split(TOLERANT_DELIMITER)
    : value.split(STRICT_DELIMITER);
};

export const parseKitToken = (rawToken) => {
  const token = String(rawToken ?? '').trim();
  if (!token) {
    return { ok: true, empty: true, token: '', code: '', qty: 0 };
  }

  if (!token.includes(':')) {
    return { ok: true, empty: false, token, code: token, qty: 1 };
  }

  const match = token.match(VALID_MULTIPLIER);
  if (!match) {
    return {
      ok: false,
      empty: false,
      token,
      code: token,
      qty: 1,
      reason:
        'Quantity multiplier must use CODE:N, where N is a whole number from 1 to 99.',
    };
  }

  const qty = parseInt(match[2], 10);
  if (qty > KIT_MULTIPLIER_MAX) {
    return {
      ok: false,
      empty: false,
      token,
      code: token,
      qty: 1,
      reason: `Quantity multiplier cannot exceed ${KIT_MULTIPLIER_MAX}.`,
    };
  }

  return {
    ok: true,
    empty: false,
    token,
    code: match[1],
    qty,
  };
};

export const expandGoogleAgeGroup = (group, { mode = 'strict' } = {}) => {
  const tokens = [];
  const errors = [];

  splitGroup(group, mode).forEach((part) => {
    const parsed = parseKitToken(part);
    if (parsed.empty) return;
    if (!parsed.ok) {
      errors.push(parsed);
      return;
    }
    for (let i = 0; i < parsed.qty; i += 1) {
      tokens.push(parsed.code);
    }
  });

  return {
    tokens,
    errors,
    ok: errors.length === 0,
  };
};

export const collectGoogleAgeGroupErrors = (
  groups,
  { mode = 'strict' } = {},
) => {
  const list = Array.isArray(groups) ? groups : groups != null ? [groups] : [];
  return list.flatMap((group) => expandGoogleAgeGroup(group, { mode }).errors);
};

export const formatKitMultiplierError = (error) => {
  const productCode = String(error?.productCode || '').trim() || 'Unknown';
  const invalidTokens = (error?.invalidTokens || [])
    .map((token) => String(token || '').trim())
    .filter(Boolean);
  const group = String(error?.group || '').trim();
  const tokenText = invalidTokens.length
    ? invalidTokens.join(', ')
    : 'Unknown token';
  return `ProductCode ${productCode}: invalid kit multiplier "${tokenText}" in "${group}".`;
};
