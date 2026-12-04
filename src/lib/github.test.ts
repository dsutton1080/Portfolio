import { describe, expect, it, vi } from 'vitest'
import { getActivity, shapeActivity } from './github'

describe('GitHub activity', () => {
  it('filters own pull requests, orders selected repositories, and maps counts', () => {
    const repo = (name: string, pushedAt: string, isArchived = false) => ({ name, pushedAt, isArchived, description: null, url: name, stargazerCount: 0, primaryLanguage: null })
    const pr = (owner: string) => ({ title: owner, url: owner, mergedAt: '', additions: 1, deletions: 2, repository: { nameWithOwner: owner, owner: { login: owner } } })
    const data = { user: { repositories: { nodes: [repo('a', '2024'), repo('b', '2025'), repo('c', '2026', true)] }, contributionsCollection: { totalCommitContributions: 4, totalPullRequestContributions: 2, totalPullRequestReviewContributions: 1, restrictedContributionsCount: 3, contributionCalendar: { totalContributions: 10 } } }, search: { nodes: [pr('dsutton1080'), pr('other')] } }
    expect(shapeActivity(data).repos.map((r) => r.name)).toEqual(['b', 'a'])
    const result = shapeActivity(data, 'a,b,c')
    expect(result.repos.map((r) => r.name)).toEqual(['a', 'b'])
    expect(result.prs.map((p) => p.title)).toEqual(['other'])
    expect(result.totals).toEqual({ total: 10, commits: 4, prs: 2, reviews: 1, private: 3 })
  })
  it('returns a fallback without a token or network call', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    expect(await getActivity('')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })
})
