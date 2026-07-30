import type { Category, CategoryId } from './types';

/**
 * Accents carry an explicit light/dark pair: the light value is dark enough to
 * read on white, the dark value bright enough to read on near-black.
 */
export const CATEGORIES: readonly Category[] = [
  {
    id: 'smoke',
    name: 'Smoke & Sanity',
    blurb: 'Is the build stable enough to test at all?',
    symbol: 'flame.fill',
    accent: { light: '#E04E14', dark: '#FF9066' },
  },
  {
    id: 'functional',
    name: 'Functional',
    blurb: 'Does each feature match its acceptance criteria?',
    symbol: 'checklist',
    accent: { light: '#1668C4', dark: '#6BB6F7' },
  },
  {
    id: 'regression',
    name: 'Regression',
    blurb: 'Did the change break anything that used to work?',
    symbol: 'arrow.triangle.2.circlepath',
    accent: { light: '#7B1FA2', dark: '#CB84D9' },
  },
  {
    id: 'integration',
    name: 'Integration',
    blurb: 'Do the pieces agree once they talk to each other?',
    symbol: 'puzzlepiece.extension.fill',
    accent: { light: '#00798C', dark: '#54D6E8' },
  },
  {
    id: 'e2e',
    name: 'End-to-End',
    blurb: 'Can a real user finish the whole journey?',
    symbol: 'point.topleft.down.curvedto.point.bottomright.up',
    accent: { light: '#C25E00', dark: '#FFB65C' },
  },
  {
    id: 'api',
    name: 'API',
    blurb: 'Testing the contract underneath the interface.',
    symbol: 'arrow.left.arrow.right',
    accent: { light: '#2E7D32', dark: '#8BD48F' },
  },
  {
    id: 'exploratory',
    name: 'Exploratory',
    blurb: 'Going off-script to find what the script missed.',
    symbol: 'binoculars.fill',
    accent: { light: '#C2185B', dark: '#F888AC' },
  },
  {
    id: 'uat',
    name: 'Acceptance & UAT',
    blurb: 'Does the business agree this is what they wanted?',
    symbol: 'checkmark.seal.fill',
    accent: { light: '#00695C', dark: '#5DC7B8' },
  },
  {
    id: 'performance',
    name: 'Performance',
    blurb: 'Fast enough, and still standing under load.',
    symbol: 'speedometer',
    accent: { light: '#C62828', dark: '#FB8C8C' },
  },
  {
    id: 'accessibility',
    name: 'Accessibility',
    blurb: 'Usable by everyone, not just a mouse and good eyes.',
    // `accessibility` needs SF Symbols 5 (iOS 17); `figure.wave` reads the same
    // and is available further back.
    symbol: 'figure.wave',
    accent: { light: '#303F9F', dark: '#8B96DB' },
  },
  {
    id: 'security',
    name: 'Security',
    blurb: 'Can someone do what they should not be able to do?',
    symbol: 'lock.shield.fill',
    accent: { light: '#512DA8', dark: '#A48FDC' },
  },
  {
    id: 'triage',
    name: 'Bugs & Triage',
    blurb: 'Writing it up, sizing it, and knowing what ships.',
    symbol: 'ladybug.fill',
    accent: { light: '#455A64', dark: '#9FB3BD' },
  },
];

export const CATEGORY_BY_ID: Record<CategoryId, Category> = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category])
) as Record<CategoryId, Category>;

export const getCategory = (id: CategoryId) => CATEGORY_BY_ID[id];
