import {
  KIT_MULTIPLIER_MAX,
  collectGoogleAgeGroupErrors,
  expandGoogleAgeGroup,
  parseKitToken,
} from './parseGoogleAgeGroup';

const REPEATED =
  'BLM-2000F-K // WFA36-H-NS // WFA36-H-NS // WFPS36 // WFPS36 // WFPS36 // WFPS36 // WFPS36 // WFPS36 // BLM#105 // BLM#105';
const COMPRESSED =
  'BLM-2000F-K // WFA36-H-NS:2 // WFPS36:6 // BLM#105:2';
const EXPECTED_COMPRESSED_TOKENS = [
  'BLM-2000F-K',
  'WFA36-H-NS',
  'WFA36-H-NS',
  'WFPS36',
  'WFPS36',
  'WFPS36',
  'WFPS36',
  'WFPS36',
  'WFPS36',
  'BLM#105',
  'BLM#105',
];

describe('parseKitToken', () => {
  test('defaults to quantity 1 when no multiplier is specified', () => {
    expect(parseKitToken('WFPS36')).toMatchObject({
      ok: true,
      code: 'WFPS36',
      qty: 1,
    });
  });

  test('parses a valid :N multiplier', () => {
    expect(parseKitToken('WFPS36:3')).toMatchObject({
      ok: true,
      code: 'WFPS36',
      qty: 3,
    });
  });

  test('keeps product codes containing * unchanged', () => {
    expect(parseKitToken('IFD-P-29*5')).toMatchObject({
      ok: true,
      code: 'IFD-P-29*5',
      qty: 1,
    });
  });

  test('keeps hash codes and accepts a multiplier', () => {
    expect(parseKitToken('BLM#105:2')).toMatchObject({
      ok: true,
      code: 'BLM#105',
      qty: 2,
    });
  });

  test.each([
    'WFPS36:',
    'WFPS36:0',
    'WFPS36:-2',
    'WFPS36:2.5',
    'WFPS36:abc',
    'WFPS36:03',
    'WFPS36:2:3',
  ])('rejects invalid multiplier %s', (token) => {
    const parsed = parseKitToken(token);
    expect(parsed.ok).toBe(false);
    expect(parsed.token).toBe(token);
  });

  test('accepts the expansion limit and rejects values above it', () => {
    expect(parseKitToken(`WFPS36:${KIT_MULTIPLIER_MAX}`)).toMatchObject({
      ok: true,
      qty: KIT_MULTIPLIER_MAX,
    });
    expect(parseKitToken(`WFPS36:${KIT_MULTIPLIER_MAX + 1}`).ok).toBe(false);
  });
});

describe('expandGoogleAgeGroup', () => {
  test('preserves existing repeated tokens', () => {
    expect(expandGoogleAgeGroup('WFPS36 // WFPS36 // WFPS36').tokens).toEqual([
      'WFPS36',
      'WFPS36',
      'WFPS36',
    ]);
  });

  test('expands :N into repeated component tokens', () => {
    expect(expandGoogleAgeGroup('WFPS36:3').tokens).toEqual([
      'WFPS36',
      'WFPS36',
      'WFPS36',
    ]);
  });

  test('expands mixed repeated and multiplier formats identically', () => {
    expect(expandGoogleAgeGroup('WFPS36 // WFPS36:2').tokens).toEqual([
      'WFPS36',
      'WFPS36',
      'WFPS36',
    ]);
  });

  test('expands the compressed kit example to the repeated-token equivalent', () => {
    expect(expandGoogleAgeGroup(REPEATED).tokens).toEqual(
      EXPECTED_COMPRESSED_TOKENS,
    );
    expect(expandGoogleAgeGroup(COMPRESSED).tokens).toEqual(
      EXPECTED_COMPRESSED_TOKENS,
    );
  });

  test('does not expand invalid multipliers', () => {
    const result = expandGoogleAgeGroup('WFPS36:0 // BLM#105');
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].token).toBe('WFPS36:0');
    expect(result.tokens).toEqual(['BLM#105']);
  });

  test('strict mode keeps the existing spaced // delimiter behavior', () => {
    expect(
      expandGoogleAgeGroup('WFPS36//WFPS36', { mode: 'strict' }).tokens,
    ).toEqual(['WFPS36//WFPS36']);
    expect(
      expandGoogleAgeGroup('WFPS36 // WFPS36', { mode: 'strict' }).tokens,
    ).toEqual(['WFPS36', 'WFPS36']);
  });

  test('tolerant mode keeps the existing optional-space // delimiter behavior', () => {
    expect(
      expandGoogleAgeGroup('WFPS36//WFPS36:2', { mode: 'tolerant' }).tokens,
    ).toEqual(['WFPS36', 'WFPS36', 'WFPS36']);
  });

  test('collects invalid tokens across Google_Age_Group values', () => {
    const errors = collectGoogleAgeGroupErrors([
      'WFPS36:3',
      'BLM#105:0',
      'WFA36-H-NS:abc',
    ]);
    expect(errors.map((error) => error.token)).toEqual([
      'BLM#105:0',
      'WFA36-H-NS:abc',
    ]);
  });
});

describe('kit processing regression cases', () => {
  const expandForVendorLookup = (group, mode) =>
    expandGoogleAgeGroup(group, { mode }).tokens;

  test('repeated, compressed, and mixed kits resolve to the same vendor lookup codes', () => {
    const repeated = expandForVendorLookup(
      'WFPS36 // WFPS36 // WFPS36',
      'strict',
    );
    const compressed = expandForVendorLookup('WFPS36:3', 'strict');
    const mixed = expandForVendorLookup('WFPS36 // WFPS36:2', 'strict');
    expect(compressed).toEqual(repeated);
    expect(mixed).toEqual(repeated);
    expect(new Set(compressed)).toEqual(new Set(['WFPS36']));
  });

  test('compressed kit example looks up bare component codes only', () => {
    const tokens = expandForVendorLookup(COMPRESSED, 'strict');
    expect(tokens).toEqual(EXPECTED_COMPRESSED_TOKENS);
    expect(tokens.every((token) => !token.includes(':'))).toBe(true);
  });

  test('invalid multipliers are reported and are not treated as vendor codes', () => {
    const result = expandGoogleAgeGroup(
      'BLM-2000F-K // WFPS36:0 // BLM#105:2',
      { mode: 'strict' },
    );
    expect(result.ok).toBe(false);
    expect(result.errors[0].token).toBe('WFPS36:0');
    expect(result.tokens).not.toContain('WFPS36:0');
  });

  test('second-level cardboard multipliers expand before quantity counting', () => {
    const tokens = expandGoogleAgeGroup(
      'XV5s // cardboard_box:2',
      { mode: 'tolerant' },
    ).tokens.map((token) => token.toLowerCase());
    expect(tokens.filter((token) => token === 'cardboard_box')).toHaveLength(2);
    expect(tokens).toContain('xv5s');
  });

  test('option-style star codes remain literal vendor lookup values', () => {
    expect(expandForVendorLookup('IFD-P-29*5', 'strict')).toEqual([
      'IFD-P-29*5',
    ]);
    expect(
      expandForVendorLookup('2*LUM-LED2-ORL-S+SPT-CASE', 'strict'),
    ).toEqual(['2*LUM-LED2-ORL-S+SPT-CASE']);
  });
});
