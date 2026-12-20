import { Link, useLocation } from 'react-router-dom';

const pages: Record<string, { title: string; description: string }> = {
  '/about': { title: 'About Us', description: 'Volunteer Management System connects volunteers, organizations, and communities through meaningful and accessible service opportunities.' },
  '/contact': { title: 'Contact Us', description: 'Need assistance or want to partner with us? Contact the team through email or Telegram Admin.' },
  '/help': { title: 'Help Center', description: 'Find guidance for creating an account, applying for opportunities, and managing your volunteer profile.' },
  '/faq': { title: 'Frequently Asked Questions', description: 'Common questions about volunteer applications, opportunities, certificates, and account support.' },
  '/privacy': { title: 'Privacy Policy', description: 'We respect your privacy and are committed to handling account and volunteer information responsibly.' },
  '/terms': { title: 'Terms & Conditions', description: 'By using Volunteer Management System, you agree to use the platform responsibly and follow applicable community guidelines.' },
};

export function InformationPage() {
  const { pathname } = useLocation();
  const page = pages[pathname] ?? pages['/help'];

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
      <h1 className="text-3xl font-bold text-slate-900">{page.title}</h1>
      <p className="mt-4 leading-7 text-slate-600">{page.description}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/" className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">Back to opportunities</Link>
        {pathname === '/contact' && (
          <a href="https://t.me/eangchhay12" target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Contact Telegram Admin</a>
        )}
      </div>
    </section>
  );
}
