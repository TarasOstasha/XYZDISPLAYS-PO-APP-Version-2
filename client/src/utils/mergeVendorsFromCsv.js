import Papa from 'papaparse';

export const REQUIRED_VENDOR_CSV_COLUMNS = [
  'name',
  'address',
  'discount',
  'code',
  'shipInfo',
  'shipInfoDescription',
  'email',
];

const normalizeEmails = (email) => {
  if (Array.isArray(email)) {
    return email
      .flatMap((e) => String(e).split(/[;|]/))
      .map((e) => e.trim())
      .filter(Boolean);
  }
  if (email == null || email === '') return [];
  return String(email)
    .split(/[;|]/)
    .map((e) => e.trim())
    .filter(Boolean);
};

const normalizeCode = (code) => {
  if (code == null || code === '') return null;
  return String(code).trim().toLowerCase();
};

export const parseVendorCsvFile = (file) =>
  new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      transform: (v) => (typeof v === 'string' ? v.trim() : v),
      complete: (results) => {
        const fields = (results.meta.fields || [])
          .map((f) => String(f || '').trim().toLowerCase())
          .filter(Boolean);

        const missing = REQUIRED_VENDOR_CSV_COLUMNS.filter(
          (c) => !fields.includes(c)
        );
        const unexpected = fields.filter(
          (c) => !REQUIRED_VENDOR_CSV_COLUMNS.includes(c)
        );

        if (missing.length || unexpected.length) {
          const parts = [];
          if (missing.length) {
            parts.push(`Missing columns: ${missing.join(', ')}`);
          }
          if (unexpected.length) {
            parts.push(`Unexpected columns: ${unexpected.join(', ')}`);
          }
          parts.push(`Expected: ${REQUIRED_VENDOR_CSV_COLUMNS.join(', ')}`);
          reject(new Error(parts.join('. ')));
          return;
        }

        resolve(results.data);
      },
      error: (err) => reject(err),
    });
  });

export const mergeVendorsFromCsv = (existingVendors, csvRows) => {
  const patchByCode = new Map();

  for (const r of csvRows) {
    const code = normalizeCode(r.code);
    if (!code) continue;

    const discount =
      r.discount !== '' && r.discount != null ? Number(r.discount) : 0;

    patchByCode.set(code, {
      name: r.name ?? '',
      address: r.address ?? '',
      discount: Number.isFinite(discount) ? discount : 0,
      code,
      shipInfo: r.shipInfo ?? '',
      shipInfoDescription: r.shipInfoDescription ?? '',
      email: normalizeEmails(r.email),
    });
  }

  const placeholder = existingVendors.find((v) => v.code == null) || {
    name: 'Choose Vendor',
    address: '',
    code: null,
  };

  const rest = existingVendors.filter((v) => v.code != null && v.code !== '');

  const merged = rest.map((vendor) => {
    const key = normalizeCode(vendor.code);
    const patch = patchByCode.get(key);
    if (!patch) {
      return {
        ...vendor,
        email: normalizeEmails(vendor.email),
      };
    }
    patchByCode.delete(key);
    return patch;
  });

  const newOnes = [...patchByCode.values()];

  return [placeholder, ...merged, ...newOnes];
};

export const appendVendor = (existingVendors, vendor) => {
  const code = normalizeCode(vendor.code);
  if (!code) {
    throw new Error('Vendor code is required');
  }

  const alreadyExists = existingVendors.some(
    (v) => normalizeCode(v.code) === code
  );
  if (alreadyExists) {
    throw new Error(`Vendor with code "${code}" already exists`);
  }

  const next = {
    name: String(vendor.name || '').trim(),
    address: String(vendor.address || '').trim(),
    discount: Number(vendor.discount) || 0,
    code,
    shipInfo: String(vendor.shipInfo || '').trim(),
    shipInfoDescription: String(vendor.shipInfoDescription || '').trim(),
    email: normalizeEmails(vendor.email),
  };

  return [...existingVendors, next];
};
