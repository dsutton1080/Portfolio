import { SimpleLayout } from '@/components/SimpleLayout'
import { getActivity } from '@/lib/github'

export const revalidate = 86400
export const metadata = { title: 'Open Source & Activity', description: 'GitHub activity and open source work.' }

export default async function ActivityPage() {
  const activity = await getActivity()
  const heading = 'text-xl font-semibold text-zinc-800 dark:text-zinc-100'
  const link = 'font-medium text-teal-700 underline dark:text-teal-400'
  return <SimpleLayout title="Open Source & Activity" intro="A look at my GitHub activity, including private contributions counted without exposing private code.">
    {!activity ? <p className="text-zinc-600 dark:text-zinc-400">Activity is temporarily unavailable. Visit <a className={link} href="https://github.com/dsutton1080">DeRon’s GitHub profile</a> to explore my public work.</p> : <div className="space-y-16 text-zinc-700 dark:text-zinc-300">
      <section><h2 className={heading}>Activity in the last 12 months</h2><p className="mt-4">{activity.totals.total} total contributions · {activity.totals.commits} commits · {activity.totals.prs} pull requests · {activity.totals.reviews} reviews · {activity.totals.private} private contributions</p></section>
      <section><h2 className={heading}>Open-source contributions</h2>{activity.prs.length === 0 ? <p className="mt-4">No merged contributions to other repositories yet. More to come!</p> : <ul className="mt-6 space-y-6">{activity.prs.map((pr) => <li key={pr.url}><a className={link} href={pr.url}>{pr.repository.nameWithOwner}: {pr.title}</a><p>Merged {pr.mergedAt.slice(0, 10)} · +{pr.additions} / −{pr.deletions} lines</p></li>)}</ul>}</section>
      <section><h2 className={heading}>Featured public repositories</h2><ul className="mt-6 space-y-6">{activity.repos.map((repo) => <li key={repo.url}><a className={link} href={repo.url}>{repo.name} on GitHub</a><p>{repo.description}</p><p>{repo.primaryLanguage?.name ?? 'Language not specified'} · {repo.stargazerCount} stars · Last pushed {repo.pushedAt.slice(0, 10)}</p></li>)}</ul></section>
    </div>}
  </SimpleLayout>
}
