'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { ResumeTemplateSummary } from '@/lib/resumeTemplates';
import type { TemplateSearchScope } from '@/lib/templateSearch';
import styles from './TemplateBrowser.module.css';

type TemplateLinkMode = 'preview' | 'start';

type TemplateSearchResponse = {
  templates: ResumeTemplateSummary[];
  total: number;
  hasMore: boolean;
  nextSkip: number;
  scope: TemplateSearchScope;
};

type Props = {
  initialTemplates: ResumeTemplateSummary[];
  initialTotal: number;
  linkMode: TemplateLinkMode;
  actionLabel?: string;
  eyebrow?: string;
  title?: string;
  description?: string;
  apiPath?: string;
};

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 220;

const SCOPE_OPTIONS: Array<{ value: TemplateSearchScope; label: string; hint: string }> = [
  { value: 'all', label: 'All', hint: 'Title, sections, and content' },
  { value: 'title', label: 'Title', hint: 'Role title only' },
  { value: 'sections', label: 'Sections', hint: 'Section headings' },
  { value: 'content', label: 'Full content', hint: 'Bullets, skills, text' },
];

function createTemplateHref({
  template,
  linkMode,
}: {
  template: ResumeTemplateSummary;
  linkMode: TemplateLinkMode;
}) {
  if (linkMode === 'start') {
    return `/?template=${encodeURIComponent(template.key)}`;
  }
  return `/templates/${encodeURIComponent(template.key)}`;
}

async function fetchTemplates({
  apiPath,
  query,
  skip,
  scope,
}: {
  apiPath: string;
  query: string;
  skip: number;
  scope: TemplateSearchScope;
}) {
  const params = new URLSearchParams({
    q: query,
    skip: String(skip),
    limit: String(PAGE_SIZE),
    scope,
  });
  const response = await fetch(`${apiPath}?${params.toString()}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error('Could not load templates.');
  }
  return (await response.json()) as TemplateSearchResponse;
}

export default function TemplateBrowser({
  initialTemplates,
  initialTotal,
  linkMode,
  actionLabel = 'Use Template',
  eyebrow = 'Templates',
  title = 'Choose a resume template',
  description = 'Search all templates without loading the full collection up front.',
  apiPath = '/api/templates/search',
}: Props) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [scope, setScope] = useState<TemplateSearchScope>('all');
  const [templates, setTemplates] = useState(initialTemplates);
  const [total, setTotal] = useState(initialTotal);
  const [nextSkip, setNextSkip] = useState(initialTemplates.length);
  const [hasMore, setHasMore] = useState(initialTemplates.length < initialTotal);
  const [status, setStatus] = useState<'idle' | 'loading' | 'loadingMore' | 'error'>('idle');
  const latestRequestIdRef = useRef(0);

  function handleSearchInputChange(value: string) {
    setSearchInput(value);
    setStatus('loading');
  }

  function handleScopeChange(nextScope: TemplateSearchScope) {
    setScope(nextScope);
    setStatus('loading');
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timeoutId);
  }, [searchInput]);

  // Refetch whenever the debounced query OR scope changes
  useEffect(() => {
    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;

    fetchTemplates({ apiPath, query: debouncedSearch, skip: 0, scope })
      .then((result) => {
        if (latestRequestIdRef.current !== requestId) return;
        setTemplates(result.templates);
        setTotal(result.total);
        setNextSkip(result.nextSkip);
        setHasMore(result.hasMore);
        setStatus('idle');
      })
      .catch(() => {
        if (latestRequestIdRef.current !== requestId) return;
        setStatus('error');
      });
  }, [apiPath, debouncedSearch, scope]);

  async function showMoreTemplates() {
    setStatus('loadingMore');
    try {
      const result = await fetchTemplates({
        apiPath,
        query: debouncedSearch,
        skip: nextSkip,
        scope,
      });
      setTemplates((current) => [...current, ...result.templates]);
      setTotal(result.total);
      setNextSkip(result.nextSkip);
      setHasMore(result.hasMore);
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  }

  const isLoadingFirstPage = status === 'loading';
  const isLoadingMore = status === 'loadingMore';

  return (
    <section className={styles.browser}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>

        <label className={styles.searchField}>
          <span>Search by role, profession, skill, or keyword</span>
          <input
            type="search"
            value={searchInput}
            placeholder="Try doctor, nurse, React, teacher, marketing..."
            onChange={(event) => handleSearchInputChange(event.target.value)}
          />
        </label>

        <div className={styles.scopeRow} role="group" aria-label="Search scope">
          <span className={styles.scopeLabel}>Search in:</span>
          <div className={styles.scopePills}>
            {SCOPE_OPTIONS.map((option) => {
              const isActive = scope === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`${styles.scopePill} ${isActive ? styles.scopePillActive : ''}`}
                  onClick={() => handleScopeChange(option.value)}
                  aria-pressed={isActive}
                  title={option.hint}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <p className={styles.resultSummary}>
          {isLoadingFirstPage
            ? 'Searching templates...'
            : `Showing ${templates.length} of ${total} matching templates.`}
        </p>
        {status === 'error' && (
          <p className={styles.errorText}>Could not load templates. Please try again.</p>
        )}
      </header>

      {templates.length > 0 ? (
        <>
          <div className={styles.grid} aria-busy={isLoadingFirstPage ? 'true' : 'false'}>
            {templates.map((template) => (
              <article key={template.key} className={styles.card}>
                <div className={styles.cardHeader}>
                  <div>
                    <p className={styles.profession}>{template.profession}</p>
                    <h2 className={styles.cardTitle}>{template.title}</h2>
                  </div>
                  <span className={styles.levelBadge}>{template.experienceLevel}</span>
                </div>
                <p className={styles.cardDescription}>{template.description}</p>
                {template.tags.length > 0 && (
                  <ul className={styles.tagList}>
                    {template.tags.slice(0, 5).map((tag) => (
                      <li key={`${template.key}-${tag}`}>{tag}</li>
                    ))}
                  </ul>
                )}
                <Link
                  href={createTemplateHref({ template, linkMode })}
                  className={styles.primaryLink}
                >
                  {actionLabel}
                </Link>
              </article>
            ))}
          </div>
          {hasMore && (
            <div className={styles.showMoreArea}>
              <button
                type="button"
                className={styles.showMoreButton}
                disabled={isLoadingMore}
                onClick={showMoreTemplates}
              >
                {isLoadingMore ? 'Loading...' : 'Show 10 more'}
              </button>
              <p className={styles.remainingText}>
                {Math.max(0, total - templates.length)} more result
                {total - templates.length === 1 ? '' : 's'} available.
              </p>
            </div>
          )}
        </>
      ) : (
        !isLoadingFirstPage && (
          <div className={styles.emptyState}>
            <h2>No templates found</h2>
            <p>
              {scope === 'title'
                ? 'No template titles match your search. Try the "All" scope to search deeper.'
                : scope === 'sections'
                ? 'No section titles match your search. Try the "All" or "Full content" scope.'
                : scope === 'content'
                ? 'No resume content matches your search. Try a broader keyword.'
                : 'Try a broader search term like "developer", "healthcare", "teacher", "sales", or "manager".'}
            </p>
          </div>
        )
      )}
    </section>
  );
}