<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Organization;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminOrganizationController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function index(Request $request): JsonResponse
    {
        $query = Organization::query()->withCount('opportunities');

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('contact_email', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        $organizations = $query
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 12));

        $organizations->getCollection()->transform(fn (Organization $org) => [
            'id' => $org->id,
            'name' => $org->name,
            'slug' => $org->slug,
            'description' => $org->description,
            'logo_url' => $this->storage->url($org->logo_path),
            'website' => $org->website,
            'contact_email' => $org->contact_email,
            'phone' => $org->phone,
            'city' => $org->city,
            'country' => $org->country,
            'is_verified' => $org->is_verified,
            'status' => $org->status,
            'opportunities_count' => $org->opportunities_count,
            'created_at' => $org->created_at?->toIso8601String(),
        ]);

        return response()->json($organizations);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:2000'],
            'website' => ['nullable', 'url', 'max:255'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'is_verified' => ['boolean'],
            'status' => ['in:active,pending,suspended'],
        ]);

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug;
        $counter = 1;
        while (Organization::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $org = Organization::create([
            ...$validated,
            'slug' => $slug,
            'status' => $validated['status'] ?? 'active',
            'is_verified' => $validated['is_verified'] ?? true,
        ]);
        DB::table('seeder_tombstones')
            ->where('record_type', 'organization')
            ->where('record_key', $org->slug)
            ->delete();

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.organization.created',
            'subject_type' => Organization::class,
            'subject_id' => $org->id,
            'metadata' => ['name' => $org->name],
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Organization created.',
            'data' => $org,
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $org = Organization::with(['opportunities' => fn ($q) => $q->with('category:id,name')->latest()])
            ->withCount('opportunities')
            ->findOrFail($id);

        return response()->json(['data' => $org]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $org = Organization::findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:2000'],
            'website' => ['nullable', 'url', 'max:255'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'is_verified' => ['boolean'],
            'status' => ['in:active,pending,suspended'],
        ]);

        $org->update($validated);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.organization.updated',
            'subject_type' => Organization::class,
            'subject_id' => $org->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Organization updated.',
            'data' => $org->fresh(),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $org = Organization::findOrFail($id);
        $slug = $org->slug;
        $opportunitySlugs = $org->opportunities()->withTrashed()->pluck('slug');
        if ($org->logo_path) {
            $this->storage->delete($org->logo_path);
        }
        $org->forceDelete();
        DB::table('seeder_tombstones')->updateOrInsert(
            ['record_type' => 'organization', 'record_key' => $slug],
            ['deleted_at' => now()]
        );
        foreach ($opportunitySlugs as $opportunitySlug) {
            DB::table('seeder_tombstones')->updateOrInsert(
                ['record_type' => 'opportunity', 'record_key' => $opportunitySlug],
                ['deleted_at' => now()]
            );
        }

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.organization.deleted',
            'subject_type' => Organization::class,
            'subject_id' => $org->id,
            'metadata' => ['name' => $org->name],
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Organization deleted.',
        ]);
    }
}
