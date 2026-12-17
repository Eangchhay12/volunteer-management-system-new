<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\User;
use App\Models\VolunteerProfile;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $user = DB::transaction(function () use ($validated, $request) {
            $user = new User([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'] ?? null,
                'password' => $validated['password'],
                'status' => 'active',
                'last_login_at' => now(),
            ]);
            $user->role = User::ROLE_VOLUNTEER;
            $user->save();

            $volunteerRole = Role::firstOrCreate(
                ['slug' => User::ROLE_VOLUNTEER],
                [
                    'name' => 'Volunteer',
                    'description' => 'Standard volunteer account',
                    'permissions' => ['opportunities.view', 'applications.manage', 'hours.log'],
                    'is_system' => true,
                ]
            );

            $user->roles()->attach($volunteerRole->id, ['assigned_at' => now()]);

            VolunteerProfile::create([
                'user_id' => $user->id,
            ]);

            ActivityLog::create([
                'user_id' => $user->id,
                'action' => 'user.registered',
                'subject_type' => User::class,
                'subject_id' => $user->id,
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);

            return $user;
        });

        $token = $user->createToken('web-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->formatUser($user),
        ], 201);
    }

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

        if ($user->status !== 'active') {
            return response()->json([
                'message' => 'Your account is currently '.$user->status.'.',
            ], 403);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'user.logged_in',
            'subject_type' => User::class,
            'subject_id' => $user->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        $token = $user->createToken('web-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->formatUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $this->formatUser($request->user()),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    private function formatUser(User $user): array
    {
        $user->loadMissing(['roles', 'volunteerProfile', 'skills']);

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role ?? User::ROLE_VOLUNTEER,
            'status' => $user->status,
            'avatar_url' => $this->storage->url($user->avatar_path),
            'roles' => [$user->role ?? User::ROLE_VOLUNTEER],
            'profile' => $user->volunteerProfile,
            'skills' => $user->skills,
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ];
    }
}
