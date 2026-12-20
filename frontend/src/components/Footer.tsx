import { ArrowUp, HeartHandshake, Mail, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const quickLinks = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Opportunities / Events', to: '/opportunities' },
  { label: 'Contact Us', to: '/contact' },
];

const supportLinks = [
  { label: 'Help Center', to: '/help' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Privacy Policy', to: '/privacy' },
  { label: 'Terms & Conditions', to: '/terms' },
];

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="text-sm text-[#CBD5E1] transition-colors duration-200 hover:text-[#10B981]"
      >
        {children}
      </Link>
    </li>
  );
}

export function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="mt-auto bg-[#0F172A] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <section aria-labelledby="footer-brand">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#10B981]">
                <HeartHandshake className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span id="footer-brand" className="block text-lg font-bold">Volunteer Management</span>
                <span className="block text-xs text-[#CBD5E1]">System</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-[#CBD5E1]">
              Connecting compassionate people with meaningful opportunities to strengthen communities.
            </p>
            <p className="mt-3 text-sm font-medium text-[#10B981]">
              Your time and kindness can create lasting change.
            </p>
          </section>

          <section aria-labelledby="footer-links">
            <h2 id="footer-links" className="text-sm font-bold uppercase tracking-wider">Quick Links</h2>
            <ul className="mt-5 space-y-3">{quickLinks.map((link) => <FooterLink key={link.to} to={link.to}>{link.label}</FooterLink>)}</ul>
          </section>

          <section aria-labelledby="footer-support">
            <h2 id="footer-support" className="text-sm font-bold uppercase tracking-wider">Support</h2>
            <ul className="mt-5 space-y-3">{supportLinks.map((link) => <FooterLink key={link.to} to={link.to}>{link.label}</FooterLink>)}</ul>
          </section>

          <section aria-labelledby="footer-connect">
            <h2 id="footer-connect" className="text-sm font-bold uppercase tracking-wider">Connect With Us</h2>
            <div className="mt-5 space-y-3">
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Facebook"
                className="flex items-center gap-3 text-sm text-[#CBD5E1] transition-colors duration-200 hover:text-[#10B981]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E293B] font-bold" aria-hidden="true">f</span>
                <span>Facebook</span>
              </a>
              <a
                href="https://t.me/eangchhay12"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contact Telegram Admin"
                className="flex items-center gap-3 text-sm text-[#CBD5E1] transition-colors duration-200 hover:text-[#10B981]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E293B]"><Send className="h-4 w-4" aria-hidden="true" /></span>
                <span>Telegram Admin</span>
              </a>
              <a
                href="mailto:Eangchhay13@gmail.com"
                aria-label="Email Volunteer Management System"
                className="flex items-center gap-3 text-sm text-[#CBD5E1] transition-colors duration-200 hover:text-[#10B981]"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#1E293B]"><Mail className="h-4 w-4" aria-hidden="true" /></span>
                <span>Email</span>
              </a>
            </div>
          </section>
        </div>
      </div>

      <div className="border-t border-slate-700/70 bg-[#1E293B]">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-5 text-center text-xs text-[#CBD5E1] sm:px-6 md:flex-row md:justify-between md:text-left lg:px-8">
          <p>Copyright © 2026 Volunteer Management System. All Rights Reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/privacy" className="transition-colors hover:text-[#10B981]">Privacy Policy</Link>
            <Link to="/terms" className="transition-colors hover:text-[#10B981]">Terms &amp; Conditions</Link>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-semibold text-white transition-colors hover:text-[#10B981] focus:outline-none focus:ring-2 focus:ring-[#10B981]"
            >
              Back to Top <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
