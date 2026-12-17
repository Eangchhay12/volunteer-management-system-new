import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { Application } from '../types';

const STATUS_STYLES: Record<Application['status'], string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  completed: 'bg-sky-50 text-sky-800 border-sky-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  withdrawn: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const loadApplications = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get<{ data: Application[] }>('/applications');
      setApplications(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadApplications();
  }, []);

  const handleWithdraw = async (id: number) => {
    await apiClient.post(`/applications/${id}/withdraw`);
    await loadApplications();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Volunteer Applications</h1>
        <p className="text-sm text-slate-500">Track application status across all opportunities you applied to.</p>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-white" />
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">No applications yet</p>
          <p className="mt-1 text-sm text-slate-500">Explore open opportunities and submit your first application.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Browse Opportunities
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      STATUS_STYLES[app.status]
                    }`}
                  >
                    {app.status}
                  </span>
                  <span className="text-xs text-slate-400">
                    Applied {new Date(app.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  {app.opportunity ? (
                    <Link to={`/opportunities/${app.opportunity.slug}`} className="hover:text-emerald-700">
                      {app.opportunity.title}
                    </Link>
                  ) : (
                    `Opportunity #${app.opportunity_id}`
                  )}
                </h2>
                {app.opportunity?.organization && (
                  <p className="text-sm text-slate-500">{app.opportunity.organization.name}</p>
                )}
                {app.motivation && <p className="mt-2 text-sm text-slate-600">{app.motivation}</p>}
              </div>

              {(app.status === 'pending' || app.status === 'approved') && (
                <button
                  type="button"
                  onClick={() => void handleWithdraw(app.id)}
                  className="shrink-0 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Withdraw
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
