import { Link } from 'react-router-dom'
import Button from '../components/ui/Button'
import { BookIcon } from '../components/ui/Icons'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-animated relative flex flex-col items-center justify-center gap-5 text-center p-4 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute w-80 h-80 rounded-full -top-20 -left-20 opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(15,91,76,0.6) 0%, transparent 70%)' }}
        />
        <div
          className="absolute w-56 h-56 rounded-full bottom-10 right-10 opacity-12"
          style={{ background: 'radial-gradient(circle, rgba(201,168,76,0.45) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative animate-fade-in glass-elevated rounded-2xl px-6 py-9 max-w-sm w-full border border-sand-300/18">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl
          bg-gradient-to-br from-gold-300 to-gold-600 mb-4 shadow-md">
          <BookIcon className="w-6 h-6 text-forest-950" />
        </div>

        <p className="text-6xl sm:text-7xl font-black leading-none mb-1.5 gradient-text tabular-nums">
          404
        </p>
        <h1 className="text-cream-50 text-lg font-bold mb-1.5">Page Not Found</h1>
        <p className="text-sand-300 text-xs max-w-xs mx-auto mb-6">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <Link to="/dashboard">
          <Button variant="primary" size="lg">
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  )
}
