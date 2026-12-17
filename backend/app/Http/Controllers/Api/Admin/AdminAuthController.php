<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminAuthController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials provided.',
            ], 401);
        }

        if (! $user->isAdminManager()) {
            ActivityLog::create([
                'user_id' => $user->id,
                'action' => 'admin.login_denied_non_admin',
                'subject_type' => User::class,
                'subject_id' => $user->id,
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);

            return response()->json([
                'message' => 'Access denied. Only admin_manager accounts may sign in here.',
            ], 403);
        }

        if ($user->status !== 'active') {
            return response()->json([
                'message' => 'Your administrator account is currently '.$user->status.'.',
            ], 403);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'admin.logged_in',
            'subject_type' => User::class,
            'subject_id' => $user->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $token = $user->createToken('admin-manager-portal', ['admin_manager'])->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->formatAdmin($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->formatAdmin($request->user()),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->currentAccessToken()?->delete();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'admin.logged_out',
            'subject_type' => User::class,
            'subject_id' => $user->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Admin session signed out.',
        ]);
    }

    public function formatAdmin(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role,
            'status' => $user->status,
            'avatar_url' => $this->storage->url($user->avatar_path),
            'preferences' => $user->preferences ?? [
                'theme' => 'light',
                'email_notifications' => true,
                'application_alerts' => true,
                'weekly_digest' => false,
            ],
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ];
    }
}
