import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import ActivityPage from './page'

vi.mock('@/lib/github', () => ({
  getActivity: vi.fn().mockResolvedValue(null),
}))

it('offers a profile link when activity is unavailable', async () => {
  render(await ActivityPage())
  expect(
    screen.getByText(/Activity is temporarily unavailable/),
  ).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /GitHub profile/ })).toHaveAttribute(
    'href',
    'https://github.com/dsutton1080',
  )
})
