<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AdminSettingsController extends Controller
{
    public function __construct(
        private readonly StorageService $storage,
        private readonly AdminAuthController $authFormatter
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->authFormatter->formatAdmin($request->user()),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $admin = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($admin->id)],
            'phone' => ['nullable', 'string', 'max:32'],
            'current_password' => ['required_with:new_password', 'string'],
            'new_password' => ['nullable', 'confirmed', Password::min(8)],
            'preferences' => ['nullable', 'array'],
            'preferences.theme' => ['nullable', 'in:light,dark'],
            'preferences.email_notifications' => ['nullable', 'boolean'],
            'preferences.application_alerts' => ['nullable', 'boolean'],
            'preferences.weekly_digest' => ['nullable', 'boolean'],
        ]);

        if (! empty($validated['new_password'])) {
            if (! Hash::check($validated['current_password'], $admin->password)) {
                return response()->json(['message' => 'Current password does not match.'], 422);
            }
            $admin->password = $validated['new_password'];
        }

        if (isset($validated['name'])) $admin->name = $validated['name'];
        if (isset($validated['email'])) $admin->email = $validated['email'];
        if (array_key_exists('phone', $validated)) $admin->phone = $validated['phone'];
        if (isset($validated['preferences'])) {
            $admin->preferences = array_merge($admin->preferences ?? [], $validated['preferences']);
        }

        $admin->save();

        ActivityLog::create([
            'user_id' => $admin->id,
            'action' => 'admin.settings.updated',
            'subject_type' => get_class($admin),
            'subject_id' => $admin->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Admin settings updated.',
            'data' => $this->authFormatter->formatAdmin($admin->fresh()),
        ]);
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $maxKb = (int) config('media.max_upload_kb', 5120);
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', "max:{$maxKb}"],
        ]);

        $admin = $request->user();
        $path = $this->storage->storeMedia($request->file('avatar'), 'avatars', $admin->avatar_path);
        $admin->update(['avatar_path' => $path]);

        return response()->json([
            'message' => 'Admin avatar updated.',
            'avatar_url' => $this->storage->url($path),
        ]);
    }
}
