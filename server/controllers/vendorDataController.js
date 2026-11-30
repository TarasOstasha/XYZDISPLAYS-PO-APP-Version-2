const createHttpError = require('http-errors');
const fs = require('fs');
const path = require('path');

const VENDORS_DATA_PATH = path.join(
  __dirname,
  '../../client/src/utils/vendorsData.js'
);

const loadVendorsData = () => {
  const fileContent = fs.readFileSync(VENDORS_DATA_PATH, 'utf-8');
  const withoutLineComments = fileContent.replace(/^\s*\/\/.*$/gm, '');
  const match = withoutLineComments.match(
    /export\s+const\s+VENDOR_LIST\s*=\s*([\s\S]*?)\s*;?\s*$/
  );
  if (!match) {
    throw createHttpError(500, 'Could not parse vendorsData.js');
  }

  try {
    // Prefer JSON (file after a clean save)
    const jsonText = match[1].replace(/,\s*([\]}])/g, '$1');
    return JSON.parse(jsonText);
  } catch (_) {
    // Fall back for legacy template-literal / JS syntax
    try {
      return new Function(`"use strict"; return (${match[1]});`)();
    } catch (err) {
      throw createHttpError(
        500,
        `Could not parse vendorsData.js: ${err.message}`
      );
    }
  }
};

const csvEscape = (value) => {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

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

const vendorsToCsv = (vendorsArray) => {
  const header = [
    'name',
    'address',
    'discount',
    'code',
    'shipInfo',
    'shipInfoDescription',
    'email',
  ];

  const rows = vendorsArray
    .filter((v) => v.code != null && v.code !== '')
    .map((v) =>
      [
        v.name ?? '',
        v.address ?? '',
        v.discount ?? 0,
        v.code ?? '',
        v.shipInfo ?? '',
        v.shipInfoDescription ?? '',
        normalizeEmails(v.email).join('; '),
      ]
        .map(csvEscape)
        .join(',')
    );

  return [header.join(','), ...rows].join('\n');
};

module.exports.exportVendors = async (req, res, next) => {
  try {
    const vendorsArray = loadVendorsData();

    if (!Array.isArray(vendorsArray) || !vendorsArray.length) {
      throw createHttpError(404, 'No vendors found');
    }

    const csv = vendorsToCsv(vendorsArray);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="vendorsData.csv"'
    );
    return res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports.saveVendorsFile = async (req, res, next) => {
  try {
    const vendorsArray = req.body;

    if (!Array.isArray(vendorsArray)) {
      return res.status(400).json({ message: 'Invalid data' });
    }

    const fileContent = `export const VENDOR_LIST = ${JSON.stringify(
      vendorsArray,
      null,
      2
    )};\n`;

    fs.writeFileSync(VENDORS_DATA_PATH, fileContent, 'utf-8');

    res.json({ message: 'vendorsData.js updated successfully' });
  } catch (error) {
    next(error);
  }
};
