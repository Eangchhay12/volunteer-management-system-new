<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Skill;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VolunteerProfileController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load(['volunteerProfile', 'skills', 'roles']);

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar_url' => $this->storage->url($user->avatar_path),
                'profile' => $user->volunteerProfile,
                'skills' => $user->skills,
                'available_skills' => Skill::orderBy('name')->get(),
                'stats' => [
                    'applications_count' => $user->applications()->count(),
                    'approved_count' => $user->applications()->whereIn('status', ['approved', 'completed'])->count(),
                    'verified_hours' => (float) $user->volunteerHours()->where('status', 'verified')->sum('hours'),
                    'pending_hours' => (float) $user->volunteerHours()->where('status', 'pending')->sum('hours'),
                    'certificates_count' => $user->certificates()->count(),
                ],
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:32'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'availability' => ['nullable', 'string', 'max:120'],
            'emergency_contact_name' => ['nullable', 'string', 'max:120'],
            'emergency_contact_phone' => ['nullable', 'string', 'max:32'],
            'skills' => ['nullable', 'array'],
            'skills.*.id' => ['required_with:skills', 'integer', 'exists:skills,id'],
            'skills.*.proficiency_level' => ['nullable', 'in:beginner,intermediate,advanced,expert'],
        ]);

        $user = $request->user();

        DB::transaction(function () use ($user, $validated) {
            $userFields = array_intersect_key($validated, array_flip(['name', 'phone']));
            if (! empty($userFields)) {
                $user->update($userFields);
            }

            $profileFields = array_intersect_key($validated, array_flip([
                'bio',
                'date_of_birth',
                'city',
                'country',
                'availability',
                'emergency_contact_name',
                'emergency_contact_phone',
            ]));

            $user->volunteerProfile()->updateOrCreate(
                ['user_id' => $user->id],
                $profileFields
            );

            if (array_key_exists('skills', $validated)) {
                $syncData = [];
                foreach ($validated['skills'] ?? [] as $skillItem) {
                    $syncData[$skillItem['id']] = [
                        'proficiency_level' => $skillItem['proficiency_level'] ?? 'intermediate',
                    ];
                }
                $user->skills()->sync($syncData);
            }
        });

        $user->load(['volunteerProfile', 'skills']);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'data' => [
                'name' => $user->name,
                'phone' => $user->phone,
                'avatar_url' => $this->storage->url($user->avatar_path),
                'profile' => $user->volunteerProfile,
                'skills' => $user->skills,
            ],
        ]);
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $maxKb = (int) config('media.max_upload_kb', 5120);
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', "max:{$maxKb}"],
        ]);

        $user = $request->user();
        $path = $this->storage->storeMedia(
            $request->file('avatar'),
            'avatars',
            $user->avatar_path
        );

        $user->update(['avatar_path' => $path]);

        return response()->json([
            'message' => 'Avatar uploaded successfully.',
            'avatar_url' => $this->storage->url($path),
            'storage_disk' => $this->storage->diskName(),
        ]);
    }
}
