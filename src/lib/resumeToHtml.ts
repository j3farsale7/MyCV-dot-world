// src/lib/resumeToHtml.ts

import type { ResumeDocument, ResumeBlock, ResumeRow, BulletListRow, LinkRow, InfoRow, LanguageRow, TextRow, TitleRow, DateRow, LocationRow, NameRow, ContactRow, PhotoRow, TagsRow,TitleDateRow, SubtitleLocationRow } from '@/components/ResumeData/resumeTypes';
import { formatDateRow, formatLocationRow, isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import { escapeHtml, sanitizeUrl, sanitizePhotoSrc } from './htmlSanitizer';
import { readPhoto, photoType } from './photoStorage';

function renderRow(row: ResumeRow): string {
  if (isRowEmpty(row)) return '';
  switch (row.type) {
    case 'nameRow': {
      const r = row as NameRow;
      const nameParts = [r.prefix, r.firstName, r.showMiddleName ? r.middleName : '', r.lastName]
        .filter(Boolean)
        .map(escapeHtml);
      return `<h1 class="identityName">${nameParts.join(' ')}</h1>`;
    }
case 'contactRow': {
  const r = row as ContactRow;
  const location = [r.city, r.state, r.country]
    .filter(Boolean)
    .map(escapeHtml)
    .join(', ');

  // Phone, email, and location stay the same
  const contactParts = [
    location,
    escapeHtml(r.phone),
    escapeHtml(r.email),
  ].filter(part => part);

  // Links: displayed exactly as typed, but href becomes a full URL
  const linkParts = (r.links ?? [])
    .filter(link => link && typeof link.url === 'string' && link.url.trim())
    .map(link => {
      const raw = link.url.trim();

      // Determine the full URL for the href attribute
      let fullUrl: string;
      if (/^https?:\/\//i.test(raw)) {
        fullUrl = raw; // already has protocol
      } else {
        fullUrl = `http://${raw}`; // prepend https://
      }

      // Display text: exactly what the user typed, with minimal escaping
      const display = raw
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

      // Escape the fullUrl for href
      const safeHref = fullUrl
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;');

      return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer" style="color: inherit; text-decoration: none;">${display}</a>`;
    })
    .filter(Boolean);

  const allParts = [...contactParts, ...linkParts].filter(Boolean);

  return allParts.length > 0
    ? `<div class="identityContactLine">${allParts.join(' | ')}</div>`
    : '';
}
    case 'titleRow': {
      const r = row as TitleRow;
      const primary = escapeHtml(r.primary || '');
      const secondary = r.secondary ? `<span> — </span><span class="titleSecondary">${escapeHtml(r.secondary)}</span>` : '';
      return `<h3 class="titleLine"><span class="titlePrimary">${primary}</span>${secondary}</h3>`;
    }
    case 'dateRow': {
      const r = row as DateRow;
      const dateText = formatDateRow(r);
      return dateText ? `<div class="metaLine">${escapeHtml(dateText)}</div>` : '';
    }
    case 'locationRow': {
      const r = row as LocationRow;
      const locText = formatLocationRow(r);
      return locText ? `<div class="metaLine">${escapeHtml(locText)}</div>` : '';
    }
    case 'bulletList': {
      const r = row as BulletListRow;
      const bullets = r.bullets
        .filter(b => b.text.trim())
        .map(b => `<li>${escapeHtml(b.text)}</li>`)
        .join('');
      return bullets ? `<ul class="bulletList">${bullets}</ul>` : '';
    }
    case 'textRow': {
      const r = row as TextRow;
      return `<p class="textBlock">${escapeHtml(r.text)}</p>`;
    }
    case 'infoRow': {
      const r = row as InfoRow;
      return `<div class="infoLine"><span class="infoLabel">${escapeHtml(r.label)}:</span><span> ${escapeHtml(r.value)}</span></div>`;
    }
    case 'languageRow': {
      const r = row as LanguageRow;
      const level = r.level ? ` (${escapeHtml(r.level)})` : '';
      return `<div class="languageLine"><span class="infoLabel">Language:</span><span> ${escapeHtml(r.name)}${level}</span></div>`;
    }
    case 'linkRow': {
      const r = row as LinkRow;
      const safeUrl = sanitizeUrl(r.url);
      if (!safeUrl) return '';
      const label = escapeHtml(r.label.trim() || r.url);
      return `<p class="linkLine"><a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a></p>`;
    }
    case 'photoRow': {
      const r = row as PhotoRow;
      const safeSrc = sanitizePhotoSrc(r.src);
      if (!safeSrc) return '';
      const sizeMap: Record<string, string> = {
        max: 'width: 150px; height: 150px;',
        medium: 'width: 112px; height: 112px;',
        mini: 'width: 76px; height: 76px;',
      };
      const sizeStyle = sizeMap[r.size] || sizeMap.mini;
      return `<img src="${safeSrc}" alt="Profile Photo" style="border-radius: 10px; object-fit: cover; ${sizeStyle}" />`;
    }
    case 'tagsRow': {
      const r = row as TagsRow;
      const tags = (r.tags ?? []).filter(tag => tag.trim());
      if (tags.length === 0) return '';
      const badges = tags.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
      return `<div class="tagsContainer">${badges}</div>`;
    }

    case 'titleDateRow': {
      const r = row as TitleDateRow;
      const title = escapeHtml(r.title || '');
      const dateParts = [
        r.dateFrom ? escapeHtml(r.dateFrom) : '',
        r.present ? (r.presentLabel || 'Present') : r.dateUntil ? escapeHtml(r.dateUntil) : '',
      ].filter(Boolean);
      const dateText = dateParts.join(' – ');
      if (!title && !dateText) return '';
      return `
        <div class="titleDateRow">
          <span class="titlePrimary">${title}</span>
          ${dateText ? `<span class="titleDate">${dateText}</span>` : ''}
        </div>`;
    }

    case 'subtitleLocationRow': {
      const r = row as SubtitleLocationRow;
      const subtitle = escapeHtml(r.subtitle || '');
      const location = escapeHtml(r.location || '');
      if (!subtitle && !location) return '';
      return `
        <div class="subtitleLocationRow">
          ${subtitle ? `<span class="titleSecondary">${subtitle}</span>` : ''}
          ${location ? `<span class="titleLocation">${location}</span>` : ''}
        </div>`;
    }
    default:
      return '';
  }
}

function renderBlock(block: ResumeBlock): string {
  if (block.type === 'identityBlock') {
    const photoRows = block.rows.filter(row => row.type === 'photoRow' && !isRowEmpty(row));
    const textRows = block.rows.filter(row => row.type !== 'photoRow' && !isRowEmpty(row));
    const textHtml = textRows.map(renderRow).join('');
    const photoHtml = photoRows.map(renderRow).join('');
    return `
<div class="identityRow">
${textHtml ? `<div class="identityText">${textHtml}</div>` : ''}
${photoHtml ? `<div class="identityPhotoColumn">${photoHtml}</div>` : ''}
</div>
`;
  }
  const rowsHtml = block.rows.map(renderRow).join('');
  if (!rowsHtml) return '';
  return `<div class="block">${rowsHtml}</div>`;
}

export function resumeToHtml(resume: ResumeDocument): string {
  const mode = resume.pageFlowMode || 'block'; // default to 'section'

  const avoidSection = mode === 'section';
  const avoidBlock = mode === 'block';

  // Build conditional CSS
  const sectionBreak = avoidSection
    ? 'break-inside: avoid; page-break-inside: avoid;'
    : '';
  const blockBreak = avoidBlock
    ? 'break-inside: avoid; page-break-inside: avoid;'
    : '';

  const visibleSections = resume.sections.filter(s => s.visible);
  const sectionsHtml = visibleSections.map((section, index) => {
    const blocksHtml = section.blocks.map(block => {
      if (block.type === 'identityBlock') {
        const photoRows = block.rows.filter(row => row.type === 'photoRow' && !isRowEmpty(row));
        const textRows = block.rows.filter(row => row.type !== 'photoRow' && !isRowEmpty(row));
        const textHtml = textRows.map(renderRow).join('');
        const photoHtml = photoRows.map(renderRow).join('');
        return `<div class="block identityRow"${blockBreak ? ` style="${blockBreak}"` : ''}>
  ${textHtml ? `<div class="identityText">${textHtml}</div>` : ''}
  ${photoHtml ? `<div class="identityPhotoColumn">${photoHtml}</div>` : ''}
</div>`;
        }
    if (block.type === 'listBlock') {
        // Extract language rows and combine them into a single summary
        const languageRows = block.rows.filter(
          (row): row is LanguageRow => row.type === 'languageRow' && !isRowEmpty(row)
        );
        const otherRows = block.rows.filter(row => row.type !== 'languageRow');

        const languageSummary =
          languageRows.length > 0
            ? `<div class="languageLine"><strong class="infoLabel">Languages:</strong> ${languageRows
                .map(r => `${escapeHtml(r.name)}${r.level ? ` (${escapeHtml(r.level)})` : ''}`)
                .join(', ')}</div>`
            : '';

        const otherHtml = otherRows.map(renderRow).join('');
        return languageSummary + otherHtml
          ? `<div class="block">${languageSummary}${otherHtml}</div>`
          : '';
      }

      // Standard block – render each row in order
      const rowsHtml = block.rows.map(renderRow).join('');
      return rowsHtml ? `<div class="block">${rowsHtml}</div>` : '';
    }).filter(Boolean).join('');



    if (!blocksHtml) return '';
    const titleHtml = section.type !== 'identity'
      ? `<h2 class="section-title">${escapeHtml(section.title)}</h2>`
      : '';
    const sectionHtml = `<section class="section"${sectionBreak ? ` style="${sectionBreak}"` : ''}>${titleHtml}${blocksHtml}</section>`;
    if (index < visibleSections.length - 1) {
      return `${sectionHtml}<hr class="section-divider" />`;
    }


    return sectionHtml;
  }).filter(Boolean).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: https:;">
<title>${escapeHtml(resume.title)}</title>
<style>
@page { size: A4; margin: 18mm; }
body { margin: 0; padding: 0; background: white; color: #1d1d1f; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif; line-height: 1.45; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; box-sizing: border-box; }
.section { margin-bottom: 24px; }
.section:last-child { margin-bottom: 0; }
.section-title { margin: 0 0 4px; font-size: 18px; line-height: 1.2; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #1d1d1f; }
.section-divider { margin: 12px 0 8px 0; border: none; border-top: 1px solid rgba(0, 0, 0, 0.1); }
.identityRow { display: flex; align-items: stretch; justify-content: space-between; gap: 20px; }
.identityText { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
.identityPhotoColumn { flex-shrink: 0; display: flex; align-items: flex-start; justify-content: center; }
.identityName { margin: 0; display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px; font-size: 32px; line-height: 1.15; font-weight: 700; color: #1d1d1f; }
.identityContactLine { margin: 4px 0 0; font-size: 13px; line-height: 1.45; color: #6e6e73; }
.block { margin-bottom: 16px; }
.block:last-child { margin-bottom: 0; }
.titleLine { margin: 0; font-size: 15px; line-height: 1.35; font-weight: 600; color: #1d1d1f; }
.titlePrimary { font: inherit; }
.titleSecondary { font: inherit; font-weight: 600; }
.metaLine { margin: 2px 0 6px; font-size: 13px; line-height: 1.35; color: #6e6e73; }
.textBlock { margin: 0; font-size: 13px; line-height: 1.45; color: #1d1d1f; }
.bulletList { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.45; color: #1d1d1f; }
.bulletList li { margin-bottom: 2px; }
.infoLine, .languageLine { margin: 0 0 3px; font-size: 13px; line-height: 1.45; color: #1d1d1f; }
.infoLabel { font-weight: 600; color: #6e6e73; }
.linkLine { margin: 4px 0 0; font-size: 13px; line-height: 1.35; word-break: break-word; }
.linkLine a { color: #0071e3; text-decoration: none; }
.linkLine a:hover { text-decoration: underline; }

/* Tags (same as viewer) */
.tagsContainer {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 0;
}
.tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 9999px;
  background: rgba(0, 113, 227, 0.08);
  color: #0071e3;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  border: 1px solid rgba(0, 113, 227, 0.2);
  white-space: nowrap;
}
  .titleDateRow {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
.titleDate {
  font-size: 13px;
  color: #6e6e73;
  white-space: nowrap;
}
.subtitleLocationRow {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
.titleLocation {
  font-size: 13px;
  color: #6e6e73;
  white-space: nowrap;
}
</style>
</head>
<body>${sectionsHtml}</body>
</html>`;
}

export function prepareHtmlForJpeg(pdfHtml: string): string {
  return pdfHtml.replace(
    '</style>',
    `
body { width: 794px !important; padding: 68px !important; box-sizing: border-box !important; margin: 0 !important; }
</style>`
  );
}

export function prepareHtmlForDocx(pdfHtml: string): string {
  let html = pdfHtml;
  html = html.replace(
    /-apple-system,\s*BlinkMacSystemFont,\s*"SF Pro Text",\s*"Segoe UI",\s*Roboto,\s*sans-serif/g,
    '"Segoe UI", Arial, sans-serif'
  );
  html = html.replace(
    /<hr class="section-divider"\s*\/?>/g,
    '<hr style="border: none; border-top: 1px solid #cccccc; margin: 16px 0 12px 0;" />'
  );
  html = html.replace(/@page\s*\{[^}]*\}/g, '');
  html = html.replace(/@media print\s*\{[^}]*\}/g, '');
  html = html.replace(/break-inside:\s*avoid;?/g, '');
  html = html.replace(/page-break-inside:\s*avoid;?/g, '');
  html = html.replace(/break-after:\s*page;?/g, '');
  html = html.replace(/page-break-after:\s*always;?/g, '');
  html = html.replace(
    /body\s*\{[^}]*\}/,
    'body { margin: 0; padding: 51pt; font-family: "Segoe UI", Arial, sans-serif; font-size: 10pt; line-height: 1.45; color: #1d1d1f; box-sizing: border-box; }'
  );
  return html;
}

async function resolvePhotoSrc(src: string | null) {
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  if (src.startsWith('/uploads/photos/')) {
    const name = src.slice('/uploads/photos/'.length);
    const buffer = await readPhoto(name);
    return buffer ? 'data:' + photoType(name) + ';base64,' + buffer.toString('base64') : null;
  }
  return null;
}

export async function prepareResumeForExport(resume: ResumeDocument): Promise<ResumeDocument> {
  const prepared = JSON.parse(JSON.stringify(resume)) as ResumeDocument;
  for (const section of prepared.sections) {
    for (const block of section.blocks) {
      for (const row of block.rows) {
        if (row.type === 'photoRow' && row.src) {
          row.src = await resolvePhotoSrc(row.src);
        }
      }
    }
  }
  return prepared;
}