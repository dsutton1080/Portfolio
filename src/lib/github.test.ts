import { describe, expect, it, vi } from 'vitest'
import { getActivity, shapeActivity, shapeCalendar } from './github'

describe('GitHub activity', () => {
  it('filters own pull requests, orders selected repositories, and maps counts', () => {
    const repo = (name: string, pushedAt: string, isArchived = false) => ({
      name,
      pushedAt,
      isArchived,
      description: null,
      url: name,
      stargazerCount: 0,
      primaryLanguage: null,
    })
    const pr = (owner: string) => ({
      title: owner,
      url: owner,
      mergedAt: '',
      additions: 1,
      deletions: 2,
      repository: { nameWithOwner: owner, owner: { login: owner } },
    })
    const data = {
      user: {
        repositories: {
          nodes: [
            repo('a', '2024'),
            repo('b', '2025'),
            repo('c', '2026', true),
          ],
        },
        contributionsCollection: {
          totalCommitContributions: 4,
          totalPullRequestContributions: 2,
          totalPullRequestReviewContributions: 1,
          restrictedContributionsCount: 3,
          contributionCalendar: { totalContributions: 10, weeks: [] },
        },
      },
      search: { nodes: [pr('DSutton1080'), pr('other')] },
    }
    expect(shapeActivity(data).repos.map((r) => r.name)).toEqual(['b', 'a'])
    const result = shapeActivity(data, 'B,unknown,A,c')
    expect(result.repos.map((r) => r.name)).toEqual(['b', 'a'])
    expect(result.prs.map((p) => p.title)).toEqual(['other'])
    expect(result.totals).toEqual({
      total: 10,
      commits: 4,
      prs: 2,
      reviews: 1,
      private: 3,
    })
  })
  it('returns a fallback without a token or network call', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    expect(await getActivity('')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })
})

describe('GitHub failures and calendar', () => {
  it.each(['http', 'graphql', 'throw'])(
    'returns null on %s failure',
    async (kind) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
      if (kind === 'throw') fetchSpy.mockRejectedValueOnce(new Error('offline'))
      else
        fetchSpy.mockResolvedValueOnce({
          ok: kind !== 'http',
          json: async () => ({ errors: [{ message: 'error' }] }),
        } as Response)
      expect(await getActivity('token')).toBeNull()
      fetchSpy.mockRestore()
    },
  )
  it('buckets calendar counts relative to the maximum and handles zero', () => {
    const weeks = [
      {
        contributionDays: [0, 1, 4, 8].map((contributionCount, i) => ({
          date: String(i),
          contributionCount,
        })),
      },
    ]
    expect(shapeCalendar(weeks)[0].map((day) => day.level)).toEqual([
      0, 1, 2, 4,
    ])
    expect(
      shapeCalendar([
        { contributionDays: [{ date: 'today', contributionCount: 0 }] },
      ])[0][0].level,
    ).toBe(0)
  })
})
