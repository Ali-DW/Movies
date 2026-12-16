import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { SearchBox } from './SearchBox';
import SearchPage from '../../pages/SearchPage';
import { __reloadForTests, addToSearchHistory, getState } from '../../lib/storage';

// Regression: recent searches are stored as { query, date } objects. Rendering
// them as strings crashed the page as soon as the history was shown.
beforeEach(() => {
  window.localStorage.clear();
  __reloadForTests();
  addToSearchHistory('Heat');
  addToSearchHistory('Dune');
});

const recentQueries = () => getState().searchHistory.map((item) => item.query);

describe('SearchBox with recent searches', () => {
  it('lists recent searches when the empty field is focused', () => {
    render(
      <MemoryRouter>
        <SearchBox />
      </MemoryRouter>,
    );
    fireEvent.focus(screen.getByRole('combobox'));
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      expect.stringContaining('Dune'),
      expect.stringContaining('Heat'),
    ]);
  });

  it('removes a recent search', () => {
    render(
      <MemoryRouter>
        <SearchBox variant="inline" />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove “Heat” from recent searches' }));
    expect(recentQueries()).toEqual(['Dune']);
  });
});

describe('Search page without a query', () => {
  it('links each recent search to its results', () => {
    render(
      <MemoryRouter initialEntries={['/search']}>
        <SearchPage />
      </MemoryRouter>,
    );
    const recent = screen.getByRole('region', { name: 'Recent searches' });
    const links = within(recent).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/search?q=Dune', '/search?q=Heat']);
    fireEvent.click(within(recent).getByRole('button', { name: 'Remove “Dune” from recent searches' }));
    expect(recentQueries()).toEqual(['Heat']);
  });
});
