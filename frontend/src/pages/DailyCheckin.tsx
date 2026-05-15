import { Link } from 'react-router-dom'

export default function DailyCheckin() {
  return (
    <div className="card max-w-xl">
      <h1 className="text-2xl font-bold mb-2">Good morning.</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-4">
        Morning check-in arrives in Phase 5. For now, head to your North Star.
      </p>
      <Link to="/north-star" className="btn-primary inline-flex">
        Go to North Star →
      </Link>
    </div>
  )
}
