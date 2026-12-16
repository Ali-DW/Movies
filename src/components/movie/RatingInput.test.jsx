import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RatingInput } from './RatingInput';

function setup(value) {
  const onChange = vi.fn();
  render(<RatingInput value={value} onChange={onChange} />);
  return { onChange, slider: screen.getByRole('slider', { name: 'Your rating' }) };
}

describe('RatingInput', () => {
  it('describes the current value for screen readers', () => {
    const { slider } = setup(8);
    expect(slider.getAttribute('aria-valuenow')).toBe('8');
    expect(slider.getAttribute('aria-valuetext')).toBe('8 out of 10, Great');
  });

  it('announces when nothing is rated yet', () => {
    const { slider } = setup(null);
    expect(slider.getAttribute('aria-valuetext')).toBe('Not rated');
    expect(slider.hasAttribute('aria-valuenow')).toBe(false);
  });

  it.each([
    ['ArrowRight', 7],
    ['ArrowUp', 7],
    ['ArrowLeft', 5],
    ['Home', 1],
    ['End', 10],
    ['3', 3],
    ['0', 10],
  ])('%s changes a 6 to %i', (key, expected) => {
    const { onChange, slider } = setup(6);
    fireEvent.keyDown(slider, { key });
    expect(onChange).toHaveBeenCalledWith(expected);
  });

  it('starts at 1 from an empty rating and stays within 1–10', () => {
    const empty = setup(null);
    fireEvent.keyDown(empty.slider, { key: 'ArrowRight' });
    expect(empty.onChange).toHaveBeenCalledWith(1);
  });

  it('clears the rating with Delete or Backspace', () => {
    const { onChange, slider } = setup(9);
    fireEvent.keyDown(slider, { key: 'Delete' });
    fireEvent.keyDown(slider, { key: 'Backspace' });
    expect(onChange).toHaveBeenNthCalledWith(1, null);
    expect(onChange).toHaveBeenNthCalledWith(2, null);
  });

  it('ignores keys that would not change anything', () => {
    const { onChange, slider } = setup(10);
    fireEvent.keyDown(slider, { key: 'End' });
    fireEvent.keyDown(slider, { key: 'a' });
    expect(onChange).not.toHaveBeenCalled();
  });
});
