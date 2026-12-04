import { escapeHtml, renderDocument } from './html.mjs';

export { escapeHtml } from './html.mjs';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-([012]\d|3[01])$/;

function rejectUnknownKeys(value, allowed, path, errors) {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`${path} contains unsupported field "${key}".`);
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function isPublicHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    return url.protocol === 'https:'
      && !url.username
      && !url.password
      && Boolean(hostname)
      && hostname !== 'localhost'
      && !hostname.endsWith('.local');
  } catch {
    return false;
  }
}

export function validateProfile(profile) {
  const errors = [];
  if (!isPlainObject(profile)) return ['Profile must be a JSON object.'];

  rejectUnknownKeys(profile, ['$schema', 'schemaVersion', 'id', 'name', 'headline', 'summary', 'url', 'sameAs', 'skills', 'experience', 'review'], 'Profile', errors);

  if (profile.schemaVersion !== '1.0') errors.push('schemaVersion must be "1.0".');
  if (!isPublicHttpsUrl(profile.id)) errors.push('id must be a public HTTPS URL.');
  if (!isNonEmptyString(profile.name, 120)) errors.push('name must be a non-empty string of at most 120 characters.');
  if (!isNonEmptyString(profile.headline, 180)) errors.push('headline must be a non-empty string of at most 180 characters.');
  if (!isNonEmptyString(profile.summary, 800)) errors.push('summary must be a non-empty string of at most 800 characters.');
  if (!isPublicHttpsUrl(profile.url)) errors.push('url must be a public HTTPS URL.');

  if (profile.sameAs !== undefined) {
    if (!Array.isArray(profile.sameAs)) {
      errors.push('sameAs must be an array when present.');
    } else {
      const unique = new Set(profile.sameAs);
      if (unique.size !== profile.sameAs.length) errors.push('sameAs must not contain duplicates.');
      profile.sameAs.forEach((url, index) => {
        if (!isPublicHttpsUrl(url)) errors.push(`sameAs[${index}] must be a public HTTPS URL.`);
      });
    }
  }

  if (!Array.isArray(profile.skills) || profile.skills.length === 0) {
    errors.push('skills must contain at least one evidence-backed skill.');
  } else {
    profile.skills.forEach((skill, index) => {
      if (!isPlainObject(skill)) {
        errors.push(`skills[${index}] must be an object.`);
        return;
      }
      rejectUnknownKeys(skill, ['name', 'evidenceUrl'], `skills[${index}]`, errors);
      if (!isNonEmptyString(skill.name, 100)) errors.push(`skills[${index}].name is required and must be at most 100 characters.`);
      if (!isPublicHttpsUrl(skill.evidenceUrl)) errors.push(`skills[${index}].evidenceUrl must be a public HTTPS URL.`);
    });
  }

  if (profile.experience !== undefined) {
    if (!Array.isArray(profile.experience)) {
      errors.push('experience must be an array when present.');
    } else {
      profile.experience.forEach((entry, index) => {
        if (!isPlainObject(entry)) {
          errors.push(`experience[${index}] must be an object.`);
          return;
        }
        rejectUnknownKeys(entry, ['role', 'organization', 'start', 'end', 'highlights'], `experience[${index}]`, errors);
        if (!isNonEmptyString(entry.role, 120)) errors.push(`experience[${index}].role is required.`);
        if (!isNonEmptyString(entry.organization, 120)) errors.push(`experience[${index}].organization is required.`);
        if (!MONTH_PATTERN.test(entry.start || '')) errors.push(`experience[${index}].start must use YYYY-MM.`);
        if (entry.end !== null && entry.end !== undefined && !MONTH_PATTERN.test(entry.end)) errors.push(`experience[${index}].end must be null or use YYYY-MM.`);
        if (MONTH_PATTERN.test(entry.start || '') && MONTH_PATTERN.test(entry.end || '') && entry.end < entry.start) {
          errors.push(`experience[${index}].end must not be earlier than start.`);
        }
        if (!Array.isArray(entry.highlights) || entry.highlights.length === 0 || entry.highlights.some((item) => !isNonEmptyString(item, 300))) {
          errors.push(`experience[${index}].highlights must contain non-empty strings of at most 300 characters.`);
        }
      });
    }
  }

  if (!isPlainObject(profile.review)) {
    errors.push('review is required.');
  } else {
    rejectUnknownKeys(profile.review, ['lastReviewed', 'publicDataOnly', 'indexable'], 'review', errors);
    const reviewDate = profile.review.lastReviewed || '';
    const parsed = new Date(`${reviewDate}T00:00:00Z`);
    if (!DATE_PATTERN.test(reviewDate) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== reviewDate) {
      errors.push('review.lastReviewed must be a valid YYYY-MM-DD date.');
    }
    if (profile.review.publicDataOnly !== true) errors.push('review.publicDataOnly must be true before publication.');
    if (typeof profile.review.indexable !== 'boolean') errors.push('review.indexable must be true or false.');
  }

  return errors;
}

export function toJsonLd(profile) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': profile.id,
    name: profile.name,
    url: profile.url,
    description: profile.summary,
    sameAs: profile.sameAs || [],
    knowsAbout: profile.skills.map((skill) => ({
      '@type': 'Thing',
      name: skill.name,
      subjectOf: skill.evidenceUrl
    }))
  };
}

export function renderHtml(profile) {
  const skills = profile.skills.map((skill) => `
          <li><a href="${escapeHtml(skill.evidenceUrl)}">${escapeHtml(skill.name)}</a></li>`).join('');
  const experience = (profile.experience || []).map((entry) => {
    const period = `${entry.start} — ${entry.end || 'present'}`;
    const highlights = entry.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
    return `<article><h3>${escapeHtml(entry.role)}</h3><p>${escapeHtml(entry.organization)} · ${escapeHtml(period)}</p><ul>${highlights}</ul></article>`;
  }).join('\n');

  return renderDocument({
    title: `${profile.name} — ${profile.headline}`,
    description: profile.summary,
    url: profile.url,
    indexable: profile.review.indexable,
    jsonLd: toJsonLd(profile),
    body: `    <header>
      <p class="eyebrow">Portable professional profile</p>
      <h1>${escapeHtml(profile.name)}</h1>
      <p class="summary"><strong>${escapeHtml(profile.headline)}</strong><br>${escapeHtml(profile.summary)}</p>
    </header>
    <section><h2>Evidence-backed skills</h2><ul>${skills}
        </ul></section>
    ${experience ? `<section><h2>Experience</h2>${experience}</section>` : ''}
    <footer>Last reviewed ${escapeHtml(profile.review.lastReviewed)} · <a href="./profile.json">Source JSON</a> · <a href="./profile.jsonld">JSON-LD</a></footer>`
  });
}
