<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminVolunteerController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->where('role', User::ROLE_VOLUNTEER)
            ->with(['volunteerProfile', 'skills:id,name'])
            ->withCount(['applications', 'participations']);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($from = $request->string('registered_from')->trim()->toString()) {
            $query->whereDate('created_at', '>=', $from);
        }

        if ($to = $request->string('registered_to')->trim()->toString()) {
            $query->whereDate('created_at', '<=', $to);
        }

        $volunteers = $query
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 12));

        $volunteers->getCollection()->transform(fn (User $v) => [
            'id' => $v->id,
            'name' => $v->name,
            'email' => $v->email,
            'phone' => $v->phone,
            'role' => $v->role,
            'status' => $v->status,
            'avatar_url' => $this->storage->url($v->avatar_path),
            'city' => $v->volunteerProfile?->city,
            'country' => $v->volunteerProfile?->country,
            'total_hours' => (float) ($v->volunteerProfile?->total_hours ?? 0),
            'applications_count' => $v->applications_count,
            'participations_count' => $v->participations_count,
            'created_at' => $v->created_at?->toIso8601String(),
        ]);

        return response()->json($volunteers);
    }

    public function show(int $id): JsonResponse
    {
        $volunteer = User::query()
            ->where('role', User::ROLE_VOLUNTEER)
            ->with([
                'volunteerProfile',
                'skills',
                'applications' => fn ($q) => $q->with('opportunity.organization:id,name')->latest(),
                'participations' => fn ($q) => $q->with('opportunity:id,title,location')->orderByDesc('activity_date'),
                'volunteerHours' => fn ($q) => $q->with('opportunity:id,title')->orderByDesc('logged_date'),
            ])
            ->findOrFail($id);

        return response()->json([
            'data' => [
                'id' => $volunteer->id,
                'name' => $volunteer->name,
                'email' => $volunteer->email,
                'phone' => $volunteer->phone,
                'role' => $volunteer->role,
                'status' => $volunteer->status,
                'avatar_url' => $this->storage->url($volunteer->avatar_path),
                'last_login_at' => $volunteer->last_login_at?->toIso8601String(),
                'created_at' => $volunteer->created_at?->toIso8601String(),
                'profile' => $volunteer->volunteerProfile,
                'skills' => $volunteer->skills,
                'applications' => $volunteer->applications,
                'participations' => $volunteer->participations,
                'volunteer_hours' => $volunteer->volunteerHours,
            ],
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $volunteer = User::where('role', User::ROLE_VOLUNTEER)->findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($volunteer->id)],
            'phone' => ['nullable', 'string', 'max:32'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'availability' => ['nullable', 'string', 'max:120'],
        ]);

        DB::transaction(function () use ($volunteer, $validated, $request) {
            $volunteer->update([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
            ]);

            $volunteer->volunteerProfile()->updateOrCreate(
                ['user_id' => $volunteer->id],
                [
                    'bio' => $validated['bio'] ?? null,
                    'city' => $validated['city'] ?? null,
                    'country' => $validated['country'] ?? null,
                    'availability' => $validated['availability'] ?? null,
                ]
            );

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'admin.volunteer.updated',
                'subject_type' => User::class,
                'subject_id' => $volunteer->id,
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);
        });

        return $this->show($volunteer->id);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $volunteer = User::where('role', User::ROLE_VOLUNTEER)->findOrFail($id);

        $validated = $request->validate([
            'status' => ['required', 'in:active,suspended'],
        ]);

        DB::transaction(function () use ($volunteer, $validated, $request) {
            $previous = $volunteer->status;
            $volunteer->update(['status' => $validated['status']]);

            if ($validated['status'] !== 'active') {
                $volunteer->tokens()->delete();
            }

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'admin.volunteer.status_changed',
                'subject_type' => User::class,
                'subject_id' => $volunteer->id,
                'metadata' => ['from' => $previous, 'to' => $validated['status']],
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'message' => 'Volunteer status updated.',
            'data' => [
                'id' => $volunteer->id,
                'status' => $volunteer->status,
            ],
        ]);
    }
}
