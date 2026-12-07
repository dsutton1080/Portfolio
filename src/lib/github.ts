import { unstable_cache } from 'next/cache'

const query = `query {
  user(login: "dsutton1080") {
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) {
      nodes { name description url isArchived pushedAt stargazerCount primaryLanguage { name } }
    }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions
      restrictedContributionsCount
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
  }
  search(query: "author:dsutton1080 is:pr is:merged -user:dsutton1080 sort:updated-desc", type: ISSUE, first: 100) {
    nodes { ... on PullRequest { title url mergedAt additions deletions repository { nameWithOwner owner { login } } } }
  }
}`

export type Repo = {
  name: string
  description: string | null
  url: string
  isArchived: boolean
  pushedAt: string
  stargazerCount: number
  primaryLanguage: { name: string } | null
}
export type PR = {
  title: string
  url: string
  mergedAt: string
  additions: number
  deletions: number
  repository: { nameWithOwner: string; owner: { login: string } }
}
export type Response = {
  user: {
    repositories: { nodes: Repo[] }
    contributionsCollection: {
      totalCommitContributions: number
      totalPullRequestContributions: number
      totalPullRequestReviewContributions: number
      restrictedContributionsCount: number
      contributionCalendar: {
        totalContributions: number
        weeks: {
          contributionDays: { date: string; contributionCount: number }[]
        }[]
      }
    }
  }
  search: { nodes: PR[] }
}

export function shapeActivity(data: Response, featured = '') {
  const repos = data.user.repositories.nodes
    .filter((repo) => !repo.isArchived)
    .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))
  const names = featured
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean)
  const selected = names.length
    ? names.flatMap((name) =>
        repos.filter((repo) => repo.name.toLowerCase() === name),
      )
    : repos.slice(0, 6)
  const c = data.user.contributionsCollection
  return {
    calendar: shapeCalendar(c.contributionCalendar.weeks),
    repos: selected,
    prs: data.search.nodes.filter(
      (pr) => pr.repository.owner.login.toLowerCase() !== 'dsutton1080',
    ),
    totals: {
      total: c.contributionCalendar.totalContributions,
      commits: c.totalCommitContributions,
      prs: c.totalPullRequestContributions,
      reviews: c.totalPullRequestReviewContributions,
      private: c.restrictedContributionsCount,
    },
  }
}

export function shapeCalendar(
  weeks: Response['user']['contributionsCollection']['contributionCalendar']['weeks'],
) {
  const max = Math.max(
    0,
    ...weeks.flatMap((week) =>
      week.contributionDays.map((day) => day.contributionCount),
    ),
  )
  return weeks.map((week) =>
    week.contributionDays.map((day) => ({
      ...day,
      level:
        day.contributionCount === 0
          ? 0
          : Math.ceil((day.contributionCount / max) * 4),
    })),
  )
}

async function fetchActivity(token: string): Promise<Response> {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  })
  if (!response.ok) throw new Error(`GitHub API ${response.status}`)
  const result = await response.json()
  if (result.errors || !result.data?.user) throw new Error('GitHub API error')
  return result.data
}

export async function getActivity(token = process.env.GITHUB_TOKEN) {
  if (!token) return null
  try {
    // Cached at runtime rather than at build, so a stale snapshot can't ship
    // inside the Docker image and survive redeploys. The token is captured in
    // the closure to keep it out of the cache key; failures throw and are not
    // cached.
    const data = await unstable_cache(
      () => fetchActivity(token),
      ['github-activity'],
      { revalidate: 86400 },
    )()
    return shapeActivity(data, process.env.GITHUB_FEATURED_REPOS)
  } catch {
    return null
  }
}
