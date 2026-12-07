import mongoose from 'mongoose';
import ApiError from './ApiError.js';

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const assertValidObjectId = (id, label = 'Resource ID') => {
  if (!isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
};

export const assertRequiredFields = (data, fields) => {
  const missing = fields.filter((field) => {
    const value = data?.[field];
    return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
  });

  if (missing.length > 0) {
    throw new ApiError(400, `Missing required fields: ${missing.join(', ')}`, { missing });
  }
};

export const assertEnumValue = (value, allowedValues, label = 'value') => {
  if (value !== undefined && !allowedValues.includes(value)) {
    throw new ApiError(400, `Invalid ${label}. Allowed values: ${allowedValues.join(', ')}`);
  }
};

export const parseValidDate = (value, label = 'date') => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, `Invalid ${label}`);
  }
  return date;
};

export const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
