import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Globe, MapPin, Search, Users, BadgeCheck } from 'lucide-react';
import { apiClient } from '../api/client';
import type { Category, Opportunity } from '../types';

export function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [remoteFilter, setRemoteFilter] = useState<'' | 'true' | 'false'>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void apiClient.get<{ data: Category[] }>('/categories').then((res) => {
      setCategories(res.data.data);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (search.trim()) params.search = search.trim();
    if (selectedCategory) params.category = selectedCategory;
    if (remoteFilter !== '') params.remote = remoteFilter;

    void apiClient
      .get<{ data: Opportunity[] }>('/opportunities', { params })
      .then((res) => {
        setOpportunities(res.data.data);
      })
      .finally(() => setLoading(false));
  }, [search, selectedCategory, remoteFilter]);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-700 px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-50">
            Community Volunteer Network
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Find meaningful ways to give back
          </h1>
          <p className="text-base text-emerald-50/90">
            Browse verified nonprofit initiatives, apply in seconds, and track your certified volunteer impact hours.
          </p>
        </div>

        <div className="mt-6 grid gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-md md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search opportunities, cities, or skills..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={remoteFilter}
              onChange={(e) => setRemoteFilter(e.target.value as '' | 'true' | 'false')}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            >
              <option value="">In-Person & Remote</option>
              <option value="false">In-Person Only</option>
              <option value="true">Remote Only</option>
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">No opportunities match your filters</p>
          <p className="mt-1 text-sm text-slate-500">Try clearing your search or choosing another category.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {opportunities.map((opp) => (
            <article
              key={opp.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              {(opp.image_url || opp.image_urls?.[0]) && (
                <Link to={`/opportunities/${opp.slug}`} className="mx-auto block w-full max-w-[420px] px-4 pt-4">
                  <img
                    src={opp.image_urls?.[0] || opp.image_url || ''}
                    alt={opp.title}
                    className="block h-auto w-full rounded-xl object-contain"
                  />
                </Link>
              )}
              <div className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {opp.category?.name ?? 'Community'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                      opp.is_remote ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {opp.is_remote ? <Globe className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
                    {opp.is_remote ? 'Remote' : 'In-Person'}
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-bold text-slate-900">
                  <Link to={`/opportunities/${opp.slug}`} className="hover:text-emerald-700">
                    {opp.title}
                  </Link>
                </h2>

                {opp.organization && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500">
                    {opp.organization.name}
                    {opp.organization.is_verified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />}
                  </p>
                )}

                <p className="mt-3 line-clamp-3 text-sm text-slate-600">{opp.summary}</p>
              </div>

              <div className="mx-6 mt-5 space-y-3 border-t border-slate-100 pb-6 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {opp.location || 'Flexible'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {opp.slots_remaining} of {opp.slots_total} spots left
                  </span>
                </div>
                {opp.starts_at && (
                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Starts {new Date(opp.starts_at).toLocaleDateString()}
                  </div>
                )}
                <Link
                  to={`/opportunities/${opp.slug}`}
                  className="block w-full rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  View Details & Apply
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
