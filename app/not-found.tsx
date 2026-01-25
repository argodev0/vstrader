import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center p-8 max-w-md">
        <div className="mb-6">
          <div className="w-20 h-20 mx-auto bg-slate-800 rounded-full flex items-center justify-center">
            <span className="text-4xl font-bold text-slate-400">404</span>
          </div>
        </div>
        
        <h1 className="text-2xl font-bold text-white mb-2">
          Page Not Found
        </h1>
        
        <p className="text-slate-400 mb-6">
          The page you're looking for doesn't exist or has been moved.
        </p>
        
        <div className="flex gap-3 justify-center">
          <Link
            href="/dashboard"
            className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
          >
            Go to Dashboard
          </Link>
          
          <Link
            href="/"
            className="px-6 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
