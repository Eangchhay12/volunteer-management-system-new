<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Certificate;
use App\Models\VolunteerHour;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VolunteerHourController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function index(Request $request): JsonResponse
    {
        $hours = $request->user()
            ->volunteerHours()
            ->with('opportunity:id,title,slug')
            ->orderByDesc('logged_date')
            ->get();

        return response()->json([
            'data' => $hours,
            'summary' => [
                'verified_hours' => (float) $hours->where('status', 'verified')->sum('hours'),
                'pending_hours' => (float) $hours->where('status', 'pending')->sum('hours'),
                'total_entries' => $hours->count(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'opportunity_id' => ['required', 'integer', 'exists:opportunities,id'],
            'hours' => ['required', 'numeric', 'min:0.5', 'max:24'],
            'logged_date' => ['required', 'date', 'before_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $user = $request->user();

        $application = $user->applications()
            ->where('opportunity_id', $validated['opportunity_id'])
            ->whereIn('status', ['approved', 'completed'])
            ->first();

        if (! $application) {
            return response()->json([
                'message' => 'You can only log hours for opportunities with an approved or completed application.',
            ], 422);
        }

        $entry = VolunteerHour::create([
            'application_id' => $application->id,
            'user_id' => $user->id,
            'opportunity_id' => $validated['opportunity_id'],
            'hours' => $validated['hours'],
            'logged_date' => $validated['logged_date'],
            'notes' => $validated['notes'] ?? null,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Volunteer hours logged and awaiting verification.',
            'data' => $entry->load('opportunity:id,title,slug'),
        ], 201);
    }

    public function certificates(Request $request): JsonResponse
    {
        $certificates = $request->user()
            ->certificates()
            ->with(['opportunity:id,title,slug', 'organization:id,name,slug'])
            ->orderByDesc('issued_at')
            ->get()
            ->map(function (Certificate $cert) {
                return [
                    'id' => $cert->id,
                    'certificate_number' => $cert->certificate_number,
                    'title' => $cert->title,
                    'hours_completed' => (float) $cert->hours_completed,
                    'issued_at' => $cert->issued_at?->toIso8601String(),
                    'file_url' => $this->storage->url($cert->file_path),
                    'opportunity' => $cert->opportunity,
                    'organization' => $cert->organization,
                ];
            });

        return response()->json(['data' => $certificates]);
    }
}
