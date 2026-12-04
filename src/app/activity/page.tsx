import { Card } from '@/components/Card'
import { SimpleLayout } from '@/components/SimpleLayout'
import { getActivity } from '@/lib/github'

export const revalidate = 86400
export const metadata = {
  title: 'Open Source & Activity',
  description: 'GitHub activity and open source work.',
}

type Activity = NonNullable<Awaited<ReturnType<typeof getActivity>>>
const heading = 'text-xl font-semibold text-zinc-800 dark:text-zinc-100'
const grid =
  'mt-8 grid grid-cols-1 gap-x-12 gap-y-16 sm:grid-cols-2 lg:grid-cols-3'

function ActivityStats({ activity }: { activity: Activity }) {
  const stats = [
    ['Total contributions', activity.totals.total],
    ['Commits', activity.totals.commits],
    ['Pull requests', activity.totals.prs],
    ['Reviews', activity.totals.reviews],
    ['Private contributions', activity.totals.private],
  ] as const
  const colors = [
    'fill-zinc-200 dark:fill-zinc-700',
    'fill-teal-200 dark:fill-teal-900',
    'fill-teal-400 dark:fill-teal-700',
    'fill-teal-600 dark:fill-teal-500',
    'fill-teal-800 dark:fill-teal-300',
  ]
  return (
    <section>
      <h2 className={heading}>Activity in the last 12 months</h2>
      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/50"
          >
            <dt className="text-sm text-zinc-600 dark:text-zinc-400">
              {label}
            </dt>
            <dd className="mt-2 text-2xl font-semibold text-zinc-800 dark:text-zinc-100">
              {value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 overflow-x-auto">
        <svg
          role="img"
          aria-label={`${activity.totals.total} contributions in the last 12 months`}
          width={activity.calendar.length * 14}
          height="98"
          className="min-w-max"
        >
          {activity.calendar.map((week, x) =>
            week.map((day, y) => (
              <rect
                key={day.date}
                x={x * 14}
                y={y * 14}
                width="11"
                height="11"
                rx="2"
                className={colors[day.level]}
              >
                <title>{`${day.date}: ${day.contributionCount} contribution${
                  day.contributionCount === 1 ? '' : 's'
                }`}</title>
              </rect>
            )),
          )}
        </svg>
      </div>
    </section>
  )
}
function Contributions({ activity }: { activity: Activity }) {
  return (
    <section>
      <h2 className={heading}>Open-source contributions</h2>
      {activity.prs.length === 0 ? (
        <p className="mt-4">
          No merged contributions to other repositories yet. More to come!
        </p>
      ) : (
        <ul role="list" className={grid}>
          {activity.prs.map((pr) => (
            <Card as="li" key={pr.url}>
              <h3 className="text-base font-semibold text-zinc-800 dark:text-zinc-100">
                <Card.Link href={pr.url}>
                  {pr.repository.nameWithOwner}: {pr.title}
                </Card.Link>
              </h3>
              <Card.Description>
                Merged {pr.mergedAt.slice(0, 10)} · +{pr.additions} / −
                {pr.deletions} lines
              </Card.Description>
            </Card>
          ))}
        </ul>
      )}
    </section>
  )
}
function Repositories({ activity }: { activity: Activity }) {
  return (
    <section>
      <h2 className={heading}>Featured public repositories</h2>
      <ul role="list" className={grid}>
        {activity.repos.map((repo) => (
          <Card as="li" key={repo.url}>
            <h3 className="text-base font-semibold text-zinc-800 dark:text-zinc-100">
              <Card.Link href={repo.url}>{repo.name}</Card.Link>
            </h3>
            {repo.description && (
              <Card.Description>{repo.description}</Card.Description>
            )}
            <p className="relative z-10 mt-6 text-sm text-zinc-600 dark:text-zinc-400">
              {repo.primaryLanguage?.name ?? 'Language not specified'} ·{' '}
              {repo.stargazerCount}{' '}
              {repo.stargazerCount === 1 ? 'star' : 'stars'} · Last pushed{' '}
              {repo.pushedAt.slice(0, 10)}
            </p>
          </Card>
        ))}
      </ul>
    </section>
  )
}
export default async function ActivityPage() {
  const activity = await getActivity()
  return (
    <SimpleLayout
      title="Open Source & Activity"
      intro="A look at my GitHub activity, including private contributions counted without exposing private code."
    >
      {!activity ? (
        <p className="text-zinc-600 dark:text-zinc-400">
          Activity is temporarily unavailable. Visit{' '}
          <a
            className="font-medium text-teal-700 underline dark:text-teal-400"
            href="https://github.com/dsutton1080"
          >
            DeRon’s GitHub profile
          </a>{' '}
          to explore my public work.
        </p>
      ) : (
        <div className="space-y-16 text-zinc-700 dark:text-zinc-300">
          <ActivityStats activity={activity} />
          <Contributions activity={activity} />
          <Repositories activity={activity} />
        </div>
      )}
    </SimpleLayout>
  )
}
