<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Application;
use App\Models\Opportunity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ApplicationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = $request->user()
            ->applications()
            ->with(['opportunity.organization:id,name,slug,city,country', 'opportunity.category:id,name,slug'])
            ->latest();

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'opportunity_id' => ['required', 'integer', 'exists:opportunities,id'],
            'motivation' => ['required', 'string', 'min:10', 'max:2000'],
            'availability_note' => ['nullable', 'string', 'max:255'],
        ]);

        $user = $request->user();

        $result = DB::transaction(function () use ($validated, $user, $request) {
            $opportunity = Opportunity::lockForUpdate()->findOrFail($validated['opportunity_id']);

            if ($opportunity->status !== 'published') {
                return ['error' => 'This opportunity is no longer accepting applications.', 'code' => 422];
            }

            if ($opportunity->slots_filled >= $opportunity->slots_total) {
                return ['error' => 'All volunteer slots for this opportunity are filled.', 'code' => 422];
            }

            $existing = Application::where('opportunity_id', $opportunity->id)
                ->where('user_id', $user->id)
                ->first();

            if ($existing && $existing->status !== 'withdrawn') {
                return ['error' => 'You have already applied to this opportunity.', 'code' => 409];
            }

            $application = $existing
                ? tap($existing)->update([
                    'status' => 'pending',
                    'motivation' => $validated['motivation'],
                    'availability_note' => $validated['availability_note'] ?? null,
                ])
                : Application::create([
                    'opportunity_id' => $opportunity->id,
                    'user_id' => $user->id,
                    'status' => 'pending',
                    'motivation' => $validated['motivation'],
                    'availability_note' => $validated['availability_note'] ?? null,
                ]);

            ActivityLog::create([
                'user_id' => $user->id,
                'action' => 'application.submitted',
                'subject_type' => Application::class,
                'subject_id' => $application->id,
                'metadata' => ['opportunity_id' => $opportunity->id],
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);

            return ['application' => $application->load('opportunity.organization')];
        });

        if (isset($result['error'])) {
            return response()->json(['message' => $result['error']], $result['code']);
        }

        return response()->json([
            'message' => 'Application submitted successfully.',
            'data' => $result['application'],
        ], 201);
    }

    public function withdraw(Request $request, int $id): JsonResponse
    {
        $application = $request->user()->applications()->findOrFail($id);

        if (! in_array($application->status, ['pending', 'approved'], true)) {
            return response()->json([
                'message' => 'Only pending or approved applications can be withdrawn.',
            ], 422);
        }

        DB::transaction(function () use ($application, $request) {
            $wasApproved = $application->status === 'approved';
            $application->update(['status' => 'withdrawn']);

            if ($wasApproved) {
                Opportunity::where('id', $application->opportunity_id)
                    ->where('slots_filled', '>', 0)
                    ->decrement('slots_filled');
            }

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'application.withdrawn',
                'subject_type' => Application::class,
                'subject_id' => $application->id,
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'message' => 'Application withdrawn.',
            'data' => $application->fresh(),
        ]);
    }
}
