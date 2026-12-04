const query = `query {
  user(login: "dsutton1080") {
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) { nodes { name description url isArchived pushedAt stargazerCount primaryLanguage { name } } }
    contributionsCollection { totalCommitContributions totalPullRequestContributions totalPullRequestReviewContributions restrictedContributionsCount contributionCalendar { totalContributions } }
  }
  search(query: "author:dsutton1080 is:pr is:merged -user:dsutton1080 sort:updated-desc", type: ISSUE, first: 100) { nodes { ... on PullRequest { title url mergedAt additions deletions repository { nameWithOwner owner { login } } } } }
}`

type Repo = { name: string; description: string | null; url: string; isArchived: boolean; pushedAt: string; stargazerCount: number; primaryLanguage: { name: string } | null }
type PR = { title: string; url: string; mergedAt: string; additions: number; deletions: number; repository: { nameWithOwner: string; owner: { login: string } } }
type Response = { user: { repositories: { nodes: Repo[] }; contributionsCollection: { totalCommitContributions: number; totalPullRequestContributions: number; totalPullRequestReviewContributions: number; restrictedContributionsCount: number; contributionCalendar: { totalContributions: number } } }; search: { nodes: PR[] } }

export function shapeActivity(data: Response, featured = '') {
  const repos = data.user.repositories.nodes.filter((repo) => !repo.isArchived).sort((a, b) => b.pushedAt.localeCompare(a.pushedAt))
  const names = featured.split(',').map((name) => name.trim().toLowerCase()).filter(Boolean)
  const selected = names.length ? names.flatMap((name) => repos.filter((repo) => repo.name.toLowerCase() === name)) : repos.slice(0, 6)
  const c = data.user.contributionsCollection
  return { repos: selected, prs: data.search.nodes.filter((pr) => pr.repository.owner.login.toLowerCase() !== 'dsutton1080'), totals: { total: c.contributionCalendar.totalContributions, commits: c.totalCommitContributions, prs: c.totalPullRequestContributions, reviews: c.totalPullRequestReviewContributions, private: c.restrictedContributionsCount } }
}

export async function getActivity(token = process.env.GITHUB_TOKEN) {
  if (!token) return null
  try {
    const response = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }), next: { revalidate: 86400 } })
    if (!response.ok) return null
    const result = await response.json()
    if (result.errors || !result.data?.user) return null
    return shapeActivity(result.data, process.env.GITHUB_FEATURED_REPOS)
  } catch { return null }
}
