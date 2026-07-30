import { fireEvent, render, screen } from '@testing-library/react-native';

import { ChoiceRow } from './choice-row';
import { withAlpha } from './pill';
import { ProgressBar } from './progress-bar';

// Note: in @testing-library/react-native v14 `render` is async and the queries
// live on the `screen` singleton rather than on a return value.

describe('withAlpha', () => {
  it('appends an alpha channel to a 6-digit hex', () => {
    expect(withAlpha('#4C4CF5', 1)).toBe('#4C4CF5ff');
    expect(withAlpha('#4C4CF5', 0)).toBe('#4C4CF500');
    expect(withAlpha('#4C4CF5', 0.14)).toBe('#4C4CF524');
  });

  it('tolerates a missing leading hash', () => {
    expect(withAlpha('4C4CF5', 1)).toBe('#4C4CF5ff');
  });

  it('clamps out-of-range alpha', () => {
    expect(withAlpha('#000000', 5)).toBe('#000000ff');
    expect(withAlpha('#000000', -2)).toBe('#00000000');
  });

  it('returns non-6-digit input untouched rather than producing a broken colour', () => {
    expect(withAlpha('#FFF', 0.5)).toBe('#FFF');
    expect(withAlpha('rebeccapurple', 0.5)).toBe('rebeccapurple');
  });
});

describe('ProgressBar', () => {
  it('reports its value to accessibility services', async () => {
    await render(<ProgressBar value={0.42} label="Quiz progress" />);
    expect(screen.getByLabelText('Quiz progress').props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 42,
    });
  });

  it('clamps values outside 0–1', async () => {
    await render(<ProgressBar value={2.5} label="over" />);
    expect(screen.getByLabelText('over').props.accessibilityValue.now).toBe(100);
  });

  it('treats a non-finite value as zero rather than rendering NaN', async () => {
    await render(<ProgressBar value={Number.NaN} label="nan" />);
    expect(screen.getByLabelText('nan').props.accessibilityValue.now).toBe(0);
  });

  it('handles a divide-by-zero ratio', async () => {
    await render(<ProgressBar value={0 / 0} label="zero" />);
    expect(screen.getByLabelText('zero').props.accessibilityValue.now).toBe(0);
  });
});

describe('ChoiceRow', () => {
  it('labels itself with its letter prefix for screen readers', async () => {
    await render(
      <ChoiceRow index={2} label="Smoke testing" state="idle" disabled={false} onPress={() => {}} />
    );
    expect(screen.getByLabelText('C. Smoke testing')).toBeTruthy();
  });

  it('renders the choice text', async () => {
    await render(
      <ChoiceRow index={0} label="Regression testing" state="idle" disabled={false} onPress={() => {}} />
    );
    expect(screen.getByText('Regression testing')).toBeTruthy();
  });

  it('calls onPress when tapped', async () => {
    const onPress = jest.fn();
    await render(
      <ChoiceRow index={0} label="Pick me" state="idle" disabled={false} onPress={onPress} />
    );

    fireEvent.press(screen.getByTestId('choice-0'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire once the answer is revealed', async () => {
    const onPress = jest.fn();
    await render(<ChoiceRow index={0} label="Locked" state="correct" disabled onPress={onPress} />);

    fireEvent.press(screen.getByTestId('choice-0'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('marks itself disabled to accessibility services when revealed', async () => {
    await render(<ChoiceRow index={1} label="Locked" state="muted" disabled onPress={() => {}} />);
    expect(screen.getByTestId('choice-1').props.accessibilityState.disabled).toBe(true);
  });
});
