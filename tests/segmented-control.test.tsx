import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SegmentedControl } from '@/features/common/segmented-control';

describe('SegmentedControl', () => {
  it('calls back with the selected option', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SegmentedControl
        value="accounts"
        onChange={onChange}
        options={[
          { value: 'accounts', label: 'Accounts' },
          { value: 'cards', label: 'Cards' },
        ]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cards' }));
    expect(onChange).toHaveBeenCalledWith('cards');
  });
});
