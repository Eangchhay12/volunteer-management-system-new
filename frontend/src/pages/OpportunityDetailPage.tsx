import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Calendar, ChevronLeft, ChevronRight, Globe, MapPin, Users, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Opportunity } from '../types';

function OpportunityImageGallery({ images, title }: { images: string[]; title: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; scrollLeft: number } | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const scrollToIndex = (index: number) => {
    if (!scrollerRef.current || images.length < 2) return;
    const nextIndex = (index + images.length) % images.length;
    scrollerRef.current.scrollTo({
      left: nextIndex * scrollerRef.current.clientWidth,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxIndex(null);
      if (event.key === 'ArrowLeft') setLightboxIndex((current) => current === null ? null : (current - 1 + images.length) % images.length);
      if (event.key === 'ArrowRight') setLightboxIndex((current) => current === null ? null : (current + 1) % images.length);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, images.length]);

  if (images.length === 0) return null;

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    setActiveIndex(Math.min(images.length - 1, Math.round(scroller.scrollLeft / scroller.clientWidth)));
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (images.length < 2 || event.pointerType === 'touch') return;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, scrollLeft: event.currentTarget.scrollLeft };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.currentTarget.scrollLeft = drag.scrollLeft - (event.clientX - drag.startX);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    scrollToIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth));
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[560px] space-y-3">
        <div className="relative">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`flex aspect-[16/10] w-full max-w-full cursor-${images.length > 1 ? 'grab' : 'zoom-in'} snap-x snap-mandatory gap-0 overflow-x-auto overflow-y-hidden rounded-2xl bg-slate-100 ${images.length > 1 ? 'touch-pan-x' : 'touch-auto'} [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
          >
            {images.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="h-full w-full shrink-0 snap-center"
                aria-label={`Open ${title} image ${index + 1}`}
              >
                <img src={image} alt={`${title} ${index + 1}`} className="h-full w-full select-none object-contain" draggable={false} />
              </button>
            ))}
          </div>
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => scrollToIndex(activeIndex - 1)} className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-slate-950/70 text-white shadow-lg backdrop-blur hover:bg-slate-950" aria-label="Previous image"><ChevronLeft size={22} /></button>
              <button type="button" onClick={() => scrollToIndex(activeIndex + 1)} className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-slate-950/70 text-white shadow-lg backdrop-blur hover:bg-slate-950" aria-label="Next image"><ChevronRight size={22} /></button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-2">
              {images.map((image, index) => (
                <button key={image} type="button" onClick={() => scrollToIndex(index)} aria-label={`Show image ${index + 1}`} className={`h-2 rounded-full transition-all ${activeIndex === index ? 'w-6 bg-emerald-600' : 'w-2 bg-slate-300 hover:bg-slate-400'}`} />
              ))}
            </div>
            <span className="text-xs font-semibold tabular-nums text-slate-500">{activeIndex + 1} / {images.length}</span>
          </div>
        )}
      </div>

      {lightboxIndex !== null && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/95 p-4" role="dialog" aria-modal="true" aria-label={`${title} image preview`} onMouseDown={(event) => { if (event.target === event.currentTarget) setLightboxIndex(null); }}>
          <button type="button" onClick={() => setLightboxIndex(null)} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close preview"><X size={24} /></button>
          <img src={images[lightboxIndex]} alt={`${title} ${lightboxIndex + 1}`} className="max-h-[85vh] max-w-[92vw] rounded-xl object-contain" />
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => setLightboxIndex((lightboxIndex - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Previous preview"><ChevronLeft size={28} /></button>
              <button type="button" onClick={() => setLightboxIndex((lightboxIndex + 1) % images.length)} className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Next preview"><ChevronRight size={28} /></button>
              <span className="absolute bottom-5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">{lightboxIndex + 1} / {images.length}</span>
            </>
          )}
        </div>
      )}
    </>
  );
}

export function OpportunityDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [motivation, setMotivation] = useState('');
  const [availabilityNote, setAvailabilityNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    void apiClient
      .get<{ data: Opportunity }>(`/opportunities/${slug}`)
      .then((res) => {
        setOpportunity(res.data.data);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    if (!opportunity) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      await apiClient.post('/applications', {
        opportunity_id: opportunity.id,
        motivation,
        availability_note: availabilityNote || undefined,
      });
      setFeedback({ type: 'success', text: 'Your volunteer application has been submitted!' });
      setMotivation('');
      setAvailabilityNote('');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Unable to submit application.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-white p-8" />;
  }

  if (!opportunity) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center">
        <p className="text-lg font-semibold text-slate-900">Opportunity not found</p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
          <ArrowLeft className="h-4 w-4" /> Back to opportunities
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to all opportunities
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 sm:p-8">
          <OpportunityImageGallery
            images={opportunity.image_urls?.length ? opportunity.image_urls : opportunity.image_url ? [opportunity.image_url] : []}
            title={opportunity.title}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              {opportunity.category?.name ?? 'Community'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {opportunity.is_remote ? <Globe className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
              {opportunity.location || (opportunity.is_remote ? 'Remote' : 'TBD')}
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{opportunity.title}</h1>
            {opportunity.organization && (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-slate-600">
                Hosted by <span className="text-slate-900">{opportunity.organization.name}</span>
                {opportunity.organization.is_verified && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
              </p>
            )}
          </div>

          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Schedule</p>
              <p className="mt-1 flex items-center gap-1.5 font-semibold text-slate-800">
                <Calendar className="h-4 w-4 text-emerald-600" />
                {opportunity.starts_at ? new Date(opportunity.starts_at).toLocaleDateString() : 'Flexible'}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Openings</p>
              <p className="mt-1 flex items-center gap-1.5 font-semibold text-slate-800">
                <Users className="h-4 w-4 text-emerald-600" />
                {opportunity.slots_remaining} / {opportunity.slots_total} spots
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Status</p>
              <p className="mt-1 font-semibold capitalize text-emerald-700">{opportunity.status}</p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">About this opportunity</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{opportunity.description}</p>
          </div>

          {opportunity.skills_required.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900">Helpful Skills</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {opportunity.skills_required.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Apply to Volunteer</h2>
          <p className="mt-1 text-sm text-slate-500">
            Share why you want to participate and when you are available.
          </p>

          {feedback && (
            <div
              className={`mt-4 rounded-xl p-3 text-sm font-medium ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {user ? (
            <form onSubmit={handleApply} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Motivation *</label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Tell the organization why you are excited to join..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Availability Note</label>
                <input
                  type="text"
                  value={availabilityNote}
                  onChange={(e) => setAvailabilityNote(e.target.value)}
                  placeholder="e.g., Available Saturday mornings"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || opportunity.slots_remaining === 0}
                className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-sm text-slate-600">Sign in to your volunteer account to apply.</p>
              <Link
                to="/login"
                className="block w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Sign in to Apply
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
