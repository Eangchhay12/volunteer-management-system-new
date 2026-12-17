<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Application;
use App\Models\Opportunity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminApplicationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Application::query()
            ->with([
                'user:id,name,email,phone,status',
                'opportunity:id,organization_id,title,slug,slots_total,slots_filled,starts_at',
                'opportunity.organization:id,name',
            ]);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->whereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"))
                    ->orWhereHas('opportunity', fn ($o) => $o->where('title', 'like', "%{$search}%"));
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($opportunityId = $request->integer('opportunity_id')) {
            $query->where('opportunity_id', $opportunityId);
        }

        $applications = $query
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 12));

        return response()->json($applications);
    }

    public function show(int $id): JsonResponse
    {
        $application = Application::with([
            'user.volunteerProfile',
            'user.skills',
            'opportunity.organization',
            'opportunity.category',
        ])->findOrFail($id);

        return response()->json(['data' => $application]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,approved,rejected,completed'],
            'reviewer_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $result = DB::transaction(function () use ($id, $validated, $request) {
            $application = Application::lockForUpdate()->findOrFail($id);
            $opportunity = Opportunity::lockForUpdate()->findOrFail($application->opportunity_id);

            $previousStatus = $application->status;
            $nextStatus = $validated['status'];

            $wasOccupyingSlot = in_array($previousStatus, ['approved', 'completed'], true);
            $willOccupySlot = in_array($nextStatus, ['approved', 'completed'], true);

            if (! $wasOccupyingSlot && $willOccupySlot) {
                if ($opportunity->slots_filled >= $opportunity->slots_total) {
                    return ['error' => 'No remaining volunteer slots available for this opportunity.', 'code' => 422];
                }
                $opportunity->increment('slots_filled');
            } elseif ($wasOccupyingSlot && ! $willOccupySlot && $opportunity->slots_filled > 0) {
                $opportunity->decrement('slots_filled');
            }

            $application->update([
                'status' => $nextStatus,
                'reviewer_notes' => array_key_exists('reviewer_notes', $validated)
                    ? $validated['reviewer_notes']
                    : $application->reviewer_notes,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'admin.application.status_updated',
                'subject_type' => Application::class,
                'subject_id' => $application->id,
                'metadata' => ['from' => $previousStatus, 'to' => $nextStatus],
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);

            return ['application' => $application->fresh(['user:id,name,email', 'opportunity.organization:id,name'])];
        });

        if (isset($result['error'])) {
            return response()->json(['message' => $result['error']], $result['code']);
        }

        return response()->json([
            'message' => 'Application status updated.',
            'data' => $result['application'],
        ]);
    }
}
