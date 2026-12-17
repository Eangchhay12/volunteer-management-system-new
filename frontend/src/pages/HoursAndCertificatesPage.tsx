import { useEffect, useState, type FormEvent } from 'react';
import { Award, Clock } from 'lucide-react';
import { apiClient } from '../api/client';
import type { Application, Certificate, VolunteerHour } from '../types';

export function HoursAndCertificatesPage() {
  const [hours, setHours] = useState<VolunteerHour[]>([]);
  const [summary, setSummary] = useState({ verified_hours: 0, pending_hours: 0, total_entries: 0 });
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [approvedApps, setApprovedApps] = useState<Application[]>([]);
  const [opportunityId, setOpportunityId] = useState('');
  const [loggedHours, setLoggedHours] = useState('2');
  const [loggedDate, setLoggedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const fetchData = async () => {
    const [hoursRes, certsRes, appsRes] = await Promise.all([
      apiClient.get<{ data: VolunteerHour[]; summary: typeof summary }>('/hours'),
      apiClient.get<{ data: Certificate[] }>('/certificates'),
      apiClient.get<{ data: Application[] }>('/applications'),
    ]);
    setHours(hoursRes.data.data);
    setSummary(hoursRes.data.summary);
    setCertificates(certsRes.data.data);
    const eligible = appsRes.data.data.filter((a) => a.status === 'approved' || a.status === 'completed');
    setApprovedApps(eligible);
    if (eligible.length > 0 && !opportunityId) {
      setOpportunityId(String(eligible[0].opportunity_id));
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const handleLogHours = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    await apiClient.post('/hours', {
      opportunity_id: Number(opportunityId),
      hours: Number(loggedHours),
      logged_date: loggedDate,
      notes,
    });
    setNotes('');
    setMessage('Hours logged and submitted for verification.');
    await fetchData();
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Verified Hours</p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">{summary.verified_hours}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pending Review</p>
          <p className="mt-2 text-3xl font-extrabold text-amber-600">{summary.pending_hours}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Certificates Earned</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{certificates.length}</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Clock className="h-5 w-5 text-emerald-600" /> Log Volunteer Hours
          </h2>
          {message && (
            <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800">{message}</div>
          )}
          {approvedApps.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Once an application is approved, you can log your volunteer hours here.
            </p>
          ) : (
            <form onSubmit={handleLogHours} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Opportunity</label>
                <select
                  required
                  value={opportunityId}
                  onChange={(e) => setOpportunityId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {approvedApps.map((app) => (
                    <option key={app.id} value={app.opportunity_id}>
                      {app.opportunity?.title ?? `Opportunity #${app.opportunity_id}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Hours</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    required
                    value={loggedHours}
                    onChange={(e) => setLoggedHours(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Date</label>
                  <input
                    type="date"
                    required
                    value={loggedDate}
                    onChange={(e) => setLoggedDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Activity Notes</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe what you worked on..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Submit Hours
              </button>
            </form>
          )}
        </section>

        <section className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Logged Hours History</h2>
            {hours.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No volunteer hours recorded yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {hours.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {entry.opportunity?.title ?? `Opportunity #${entry.opportunity_id}`}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(entry.logged_date).toLocaleDateString()} {entry.notes ? `• ${entry.notes}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">{entry.hours} hrs</p>
                      <span className="text-xs font-semibold capitalize text-slate-500">{entry.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Award className="h-5 w-5 text-emerald-600" /> Volunteer Certificates
            </h2>
            {certificates.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Certificates issued by organizations upon completing volunteer activities will appear here.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {certificates.map((cert) => (
                  <div key={cert.id} className="rounded-xl border border-slate-200 p-4">
                    <p className="font-bold text-slate-900">{cert.title}</p>
                    <p className="text-xs text-slate-500">
                      #{cert.certificate_number} • {cert.hours_completed} hrs
                    </p>
                    {cert.file_url && (
                      <a
                        href={cert.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Download Certificate
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
