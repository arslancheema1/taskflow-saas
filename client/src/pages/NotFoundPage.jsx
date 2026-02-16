import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <p className="text-8xl font-black text-gray-100 select-none">404</p>
        <h1 className="text-2xl font-bold text-gray-800 -mt-4">Page not found</h1>
        <p className="text-gray-500 mt-2 mb-6">The page you're looking for doesn't exist.</p>
        <Link to="/dashboard" className="btn-primary inline-flex">Go to Dashboard</Link>
      </div>
    </div>
  );
}
