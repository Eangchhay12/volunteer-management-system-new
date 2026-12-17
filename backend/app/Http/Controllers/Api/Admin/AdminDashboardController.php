<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Application;
use App\Models\Category;
use App\Models\Notification;
use App\Models\Opportunity;
use App\Models\Organization;
use App\Models\User;
use App\Models\VolunteerHour;
use App\Models\VolunteerParticipation;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

class AdminDashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $now = now();
        $currentStart = $now->copy()->subDays(30);
        $prevStart = $now->copy()->subDays(60);

        $totalVolunteers = User::where('role', User::ROLE_VOLUNTEER)->count();
        $activeVolunteers = User::where('role', User::ROLE_VOLUNTEER)->where('status', 'active')->count();
        $totalOrganizations = Organization::count();
        $publishedOpportunities = Opportunity::where('status', 'published')->count();
        $pendingApplications = Application::where('status', 'pending')->count();
        $approvedApplications = Application::where('status', 'approved')->count();

        $volCurrent = User::where('role', User::ROLE_VOLUNTEER)->where('created_at', '>=', $currentStart)->count();
        $volPrev = User::where('role', User::ROLE_VOLUNTEER)->whereBetween('created_at', [$prevStart, $currentStart])->count();

        $appCurrent = Application::where('created_at', '>=', $currentStart)->count();
        $appPrev = Application::whereBetween('created_at', [$prevStart, $currentStart])->count();

        $oppCurrent = Opportunity::where('status', 'published')->where('created_at', '>=', $currentStart)->count();
        $oppPrev = Opportunity::where('status', 'published')->whereBetween('created_at', [$prevStart, $currentStart])->count();

        // Build 6-month series in PHP so queries run identically across MySQL 8 and SQLite
        $months = collect(range(5, 0))->map(fn (int $offset) => $now->copy()->startOfMonth()->subMonths($offset));

        $volunteers = User::where('role', User::ROLE_VOLUNTEER)
            ->where('created_at', '>=', $months->first())
            ->get(['id', 'created_at', 'status']);

        $applications = Application::where('created_at', '>=', $months->first())
            ->get(['id', 'status', 'created_at']);

        $participations = VolunteerParticipation::where('activity_date', '>=', $months->first()->toDateString())
            ->get(['id', 'activity_date', 'hours_recorded', 'attendance_status']);

        $hoursFallback = VolunteerHour::where('logged_date', '>=', $months->first()->toDateString())
            ->get(['id', 'logged_date', 'hours']);

        $registrationsOverview = $this->mapMonthlyRegistrations($months, $volunteers);
        $applicationsOverview = $this->mapMonthlyApplications($months, $applications);
        $monthlyActivities = $this->mapMonthlyActivities($months, $participations, $hoursFallback);

        $categoriesDistribution = Category::withCount('opportunities')
            ->orderByDesc('opportunities_count')
            ->get()
            ->map(fn (Category $cat) => [
                'name' => $cat->name,
                'value' => $cat->opportunities_count,
            ]);

        $recentVolunteers = User::where('role', User::ROLE_VOLUNTEER)
            ->latest()
            ->limit(5)
            ->get(['id', 'name', 'email', 'status', 'created_at']);

        $recentApplications = Application::with(['user:id,name,email', 'opportunity:id,title,slug'])
            ->latest()
            ->limit(5)
            ->get();

        $recentOpportunities = Opportunity::with(['organization:id,name', 'category:id,name'])
            ->latest()
            ->limit(5)
            ->get(['id', 'organization_id', 'category_id', 'title', 'status', 'slots_filled', 'slots_total', 'created_at']);

        $recentStatusChanges = ActivityLog::with('user:id,name,role')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        $unreadNotifications = Notification::count();

        return response()->json([
            'data' => [
                'stats' => [
                    'total_volunteers' => [
                        'value' => $totalVolunteers,
                        'change_percent' => $this->percentDelta($volCurrent, $volPrev),
                    ],
                    'active_volunteers' => [
                        'value' => $activeVolunteers,
                        'change_percent' => null,
                    ],
                    'total_organizations' => [
                        'value' => $totalOrganizations,
                        'change_percent' => null,
                    ],
                    'published_opportunities' => [
                        'value' => $publishedOpportunities,
                        'change_percent' => $this->percentDelta($oppCurrent, $oppPrev),
                    ],
                    'pending_applications' => [
                        'value' => $pendingApplications,
                        'change_percent' => $this->percentDelta($appCurrent, $appPrev),
                    ],
                    'approved_applications' => [
                        'value' => $approvedApplications,
                        'change_percent' => null,
                    ],
                ],
                'charts' => [
                    'registrations_overview' => $registrationsOverview,
                    'applications_overview' => $applicationsOverview,
                    'monthly_activities' => $monthlyActivities,
                    'categories_distribution' => $categoriesDistribution,
                ],
                'recent_activities' => [
                    'volunteers' => $recentVolunteers,
                    'applications' => $recentApplications,
                    'opportunities' => $recentOpportunities,
                    'status_changes' => $recentStatusChanges,
                ],
                'notifications_total' => $unreadNotifications,
            ],
        ]);
    }

    private function percentDelta(int $current, int $previous): ?float
    {
        if ($previous === 0) {
            return null;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }

    /** @param Collection<int, Carbon> $months */
    private function mapMonthlyRegistrations(Collection $months, Collection $volunteers): array
    {
        return $months->map(function (Carbon $month) use ($volunteers) {
            $key = $month->format('Y-m');
            $count = $volunteers->filter(fn ($v) => $v->created_at->format('Y-m') === $key)->count();

            return [
                'month' => $month->format('M Y'),
                'volunteers' => $count,
            ];
        })->values()->all();
    }

    /** @param Collection<int, Carbon> $months */
    private function mapMonthlyApplications(Collection $months, Collection $applications): array
    {
        return $months->map(function (Carbon $month) use ($applications) {
            $key = $month->format('Y-m');
            $slice = $applications->filter(fn ($a) => $a->created_at->format('Y-m') === $key);

            return [
                'month' => $month->format('M Y'),
                'pending' => $slice->where('status', 'pending')->count(),
                'approved' => $slice->whereIn('status', ['approved', 'completed'])->count(),
                'rejected' => $slice->where('status', 'rejected')->count(),
            ];
        })->values()->all();
    }

    /** @param Collection<int, Carbon> $months */
    private function mapMonthlyActivities(Collection $months, Collection $participations, Collection $hoursFallback): array
    {
        return $months->map(function (Carbon $month) use ($participations, $hoursFallback) {
            $key = $month->format('Y-m');
            $partSlice = $participations->filter(fn ($p) => Carbon::parse($p->activity_date)->format('Y-m') === $key);
            $hourSlice = $hoursFallback->filter(fn ($h) => Carbon::parse($h->logged_date)->format('Y-m') === $key);

            $hours = (float) $partSlice->sum('hours_recorded');
            if ($hours === 0.0) {
                $hours = (float) $hourSlice->sum('hours');
            }

            return [
                'month' => $month->format('M Y'),
                'participations' => $partSlice->count() ?: $hourSlice->count(),
                'hours' => round($hours, 1),
            ];
        })->values()->all();
    }
}
