<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminNotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notifications = Notification::query()
            ->with('sender:id,name,email')
            ->orderByDesc('sent_at')
            ->orderByDesc('id')
            ->paginate($request->integer('per_page', 15));

        $volunteers = User::where('role', User::ROLE_VOLUNTEER)
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        return response()->json([
            'notifications' => $notifications,
            'volunteers' => $volunteers,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'message' => ['required', 'string', 'max:4000'],
            'type' => ['required', 'in:announcement,individual,system'],
            'target_scope' => ['required', 'in:all_volunteers,selected_volunteers'],
            'recipient_ids' => ['required_if:target_scope,selected_volunteers', 'array'],
            'recipient_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $notification = DB::transaction(function () use ($validated, $request) {
            if ($validated['target_scope'] === 'all_volunteers') {
                $recipientIds = User::where('role', User::ROLE_VOLUNTEER)
                    ->where('status', 'active')
                    ->pluck('id')
                    ->all();
            } else {
                $recipientIds = User::where('role', User::ROLE_VOLUNTEER)
                    ->whereIn('id', $validated['recipient_ids'] ?? [])
                    ->pluck('id')
                    ->all();
            }

            $notification = Notification::create([
                'title' => $validated['title'],
                'message' => $validated['message'],
                'type' => $validated['type'],
                'target_scope' => $validated['target_scope'],
                'sender_id' => $request->user()->id,
                'recipient_count' => count($recipientIds),
                'sent_at' => now(),
            ]);

            if (! empty($recipientIds)) {
                $attachPayload = array_fill_keys($recipientIds, ['is_read' => false]);
                $notification->recipients()->attach($attachPayload);
            }

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'admin.notification.sent',
                'subject_type' => Notification::class,
                'subject_id' => $notification->id,
                'metadata' => [
                    'type' => $notification->type,
                    'recipient_count' => $notification->recipient_count,
                ],
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);

            return $notification->load('sender:id,name,email');
        });

        return response()->json([
            'message' => 'Notification sent successfully.',
            'data' => $notification,
        ], 201);
    }
}
