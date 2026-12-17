<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Application;
use App\Models\Opportunity;
use App\Models\VolunteerParticipation;
use App\Models\VolunteerProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminActivityController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $now = now();

        $opportunities = Opportunity::with(['organization:id,name', 'category:id,name'])
            ->withCount(['applications as approved_volunteers_count' => fn ($q) => $q->whereIn('status', ['approved', 'completed'])])
            ->orderBy('starts_at')
            ->get();

        $upcoming = $opportunities->filter(fn ($o) => $o->status !== 'completed' && ($o->starts_at === null || $o->starts_at->gt($now)))->values();
        $ongoing = $opportunities->filter(fn ($o) => $o->status === 'published' && $o->starts_at && $o->starts_at->lte($now) && (! $o->ends_at || $o->ends_at->gte($now)))->values();
        $completed = $opportunities->filter(fn ($o) => $o->status === 'completed' || ($o->ends_at && $o->ends_at->lt($now)))->values();

        $participations = VolunteerParticipation::with([
            'user:id,name,email',
            'opportunity:id,title,location',
            'recorder:id,name',
        ])
            ->orderByDesc('activity_date')
            ->limit(100)
            ->get();

        $approvedAssignments = Application::with(['user:id,name,email', 'opportunity:id,title'])
            ->whereIn('status', ['approved', 'completed'])
            ->latest()
            ->get();

        return response()->json([
            'data' => [
                'upcoming' => $upcoming,
                'ongoing' => $ongoing,
                'completed' => $completed,
                'participations' => $participations,
                'approved_assignments' => $approvedAssignments,
            ],
        ]);
    }

    public function storeParticipation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'opportunity_id' => ['required', 'integer', 'exists:opportunities,id'],
            'activity_date' => ['required', 'date'],
            'attendance_status' => ['required', 'in:registered,attended,absent,excused'],
            'hours_recorded' => ['required', 'numeric', 'min:0', 'max:24'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $participation = DB::transaction(function () use ($validated, $request) {
            $application = Application::where('user_id', $validated['user_id'])
                ->where('opportunity_id', $validated['opportunity_id'])
                ->first();

            $participation = VolunteerParticipation::updateOrCreate(
                [
                    'opportunity_id' => $validated['opportunity_id'],
                    'user_id' => $validated['user_id'],
                    'activity_date' => $validated['activity_date'],
                ],
                [
                    'application_id' => $application?->id,
                    'attendance_status' => $validated['attendance_status'],
                    'hours_recorded' => $validated['hours_recorded'],
                    'notes' => $validated['notes'] ?? null,
                    'recorded_by' => $request->user()->id,
                ]
            );

            $totalHours = (float) VolunteerParticipation::where('user_id', $validated['user_id'])
                ->where('attendance_status', 'attended')
                ->sum('hours_recorded');

            VolunteerProfile::updateOrCreate(
                ['user_id' => $validated['user_id']],
                ['total_hours' => $totalHours]
            );

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'admin.activity.participation_recorded',
                'subject_type' => VolunteerParticipation::class,
                'subject_id' => $participation->id,
                'metadata' => [
                    'volunteer_id' => $validated['user_id'],
                    'hours_recorded' => $validated['hours_recorded'],
                    'attendance_status' => $validated['attendance_status'],
                ],
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);

            return $participation->load(['user:id,name,email', 'opportunity:id,title,location']);
        });

        return response()->json([
            'message' => 'Volunteer attendance and hours recorded.',
            'data' => $participation,
        ], 201);
    }
}
