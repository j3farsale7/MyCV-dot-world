import type { ResumeTemplateSummary } from './resumeTemplates';

export type TemplateFilterValues = {
  query?: string | null;
  profession?: string | null;
  experienceLevel?: string | null;
};

function normalizeFilterValue(value?: string | null) {
  const normalizedValue = value?.trim() ?? '';

  return normalizedValue || null;
}

function normalizeForSearch(value: string) {
  return value.trim().toLowerCase();
}

export function getExperienceLabel(experienceLevel: string) {
  switch (experienceLevel) {
    case 'student':
      return 'Student';

    case 'freshGraduate':
      return 'Fresh graduate';

    case 'junior':
      return 'Junior';

    case 'mid':
      return 'Experienced';

    case 'senior':
      return 'Senior';

    default:
      return experienceLevel;
  }
}

export function getTemplateProfessions(templates: ResumeTemplateSummary[]) {
  return Array.from(
    new Set(templates.map((template) => template.profession))
  ).sort((a, b) => a.localeCompare(b));
}

export function getTemplateExperienceLevels(
  templates: ResumeTemplateSummary[]
) {
  return Array.from(
    new Set(templates.map((template) => template.experienceLevel))
  ).sort((a, b) => getExperienceLabel(a).localeCompare(getExperienceLabel(b)));
}

export function hasActiveTemplateFilters(filters: TemplateFilterValues) {
  return Boolean(
    normalizeFilterValue(filters.query) ||
      normalizeFilterValue(filters.profession) ||
      normalizeFilterValue(filters.experienceLevel)
  );
}

export function isRecommendedTemplate(
  template: ResumeTemplateSummary,
  filters: TemplateFilterValues
) {
  const profession = normalizeFilterValue(filters.profession);
  const experienceLevel = normalizeFilterValue(filters.experienceLevel);

  if (!profession && !experienceLevel) {
    return false;
  }

  const professionMatches =
    !profession ||
    template.profession.toLowerCase() === profession.toLowerCase();

  const experienceMatches =
    !experienceLevel || template.experienceLevel === experienceLevel;

  return professionMatches && experienceMatches;
}

export function filterResumeTemplates(
  templates: ResumeTemplateSummary[],
  filters: TemplateFilterValues
) {
  const query = normalizeFilterValue(filters.query);
  const profession = normalizeFilterValue(filters.profession);
  const experienceLevel = normalizeFilterValue(filters.experienceLevel);

  const normalizedQuery = query ? normalizeForSearch(query) : null;

  return templates.filter((template) => {
    const matchesProfession =
      !profession ||
      template.profession.toLowerCase() === profession.toLowerCase();

    const matchesExperience =
      !experienceLevel || template.experienceLevel === experienceLevel;

    const searchableText = normalizeForSearch(
      [
        template.title,
        template.profession,
        template.description,
        template.experienceLevel,
        ...template.tags,
      ].join(' ')
    );

    const matchesQuery =
      !normalizedQuery || searchableText.includes(normalizedQuery);

    return matchesProfession && matchesExperience && matchesQuery;
  });
}

export function sortTemplatesWithRecommendations(
  templates: ResumeTemplateSummary[],
  filters: TemplateFilterValues
) {
  return [...templates].sort((a, b) => {
    const aRecommended = isRecommendedTemplate(a, filters);
    const bRecommended = isRecommendedTemplate(b, filters);

    if (aRecommended && !bRecommended) {
      return -1;
    }

    if (!aRecommended && bRecommended) {
      return 1;
    }

    return `${a.profession} ${a.title}`.localeCompare(
      `${b.profession} ${b.title}`
    );
  });
}