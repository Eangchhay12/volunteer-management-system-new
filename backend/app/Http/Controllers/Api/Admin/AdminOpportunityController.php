<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Opportunity;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminOpportunityController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function index(Request $request): JsonResponse
    {
        $query = Opportunity::query()
            ->with(['organization:id,name', 'category:id,name'])
            ->withCount('applications');

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($orgId = $request->integer('organization_id')) {
            $query->where('organization_id', $orgId);
        }

        if ($catId = $request->integer('category_id')) {
            $query->where('category_id', $catId);
        }

        $opportunities = $query
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 12));

        $opportunities->getCollection()->transform(function (Opportunity $opportunity) {
            $paths = $opportunity->image_paths ?: ($opportunity->image_path ? [$opportunity->image_path] : []);
            $opportunity->setAttribute('image_urls', array_values(array_filter(array_map(
                fn (?string $path) => $this->storage->url($path),
                $paths
            ))));
            return $opportunity;
        });

        return response()->json($opportunities);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'organization_id' => ['required', 'integer', 'exists:organizations,id'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:180'],
            'summary' => ['required', 'string', 'max:320'],
            'description' => ['required', 'string'],
            'location' => ['nullable', 'string', 'max:180'],
            'is_remote' => ['boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'application_deadline' => ['nullable', 'date'],
            'slots_total' => ['required', 'integer', 'min:1', 'max:5000'],
            'status' => ['in:draft,published,closed,completed,cancelled'],
            'skills_required' => ['nullable', 'array'],
            'images' => ['required', 'array', 'min:1', 'max:4'],
            'images.*' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $images = $request->file('images', []);
        unset($validated['images']);
        $imagePaths = [];
        foreach ($images as $image) {
            $imagePaths[] = $this->storage->storeMedia($image, 'opportunity_images');
        }
        $validated['image_path'] = $imagePaths[0];
        $validated['image_paths'] = $imagePaths;

        $baseSlug = Str::slug($validated['title']);
        $slug = $baseSlug;
        $counter = 1;
        while (Opportunity::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $opp = Opportunity::create([
            ...$validated,
            'slug' => $slug,
            'created_by' => $request->user()->id,
            'status' => $validated['status'] ?? 'published',
        ]);
        DB::table('seeder_tombstones')
            ->where('record_type', 'opportunity')
            ->where('record_key', $opp->slug)
            ->delete();

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.opportunity.created',
            'subject_type' => Opportunity::class,
            'subject_id' => $opp->id,
            'metadata' => ['title' => $opp->title],
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Opportunity created.',
            'data' => $opp->load(['organization:id,name', 'category:id,name']),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $opp = Opportunity::findOrFail($id);

        $validated = $request->validate([
            'organization_id' => ['required', 'integer', 'exists:organizations,id'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:180'],
            'summary' => ['required', 'string', 'max:320'],
            'description' => ['required', 'string'],
            'location' => ['nullable', 'string', 'max:180'],
            'is_remote' => ['boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'application_deadline' => ['nullable', 'date'],
            'slots_total' => ['required', 'integer', 'min:1', 'max:5000'],
            'status' => ['in:draft,published,closed,completed,cancelled'],
            'skills_required' => ['nullable', 'array'],
            'images' => ['nullable', 'array', 'max:4'],
            'images.*' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        if ($request->hasFile('images')) {
            $imagePaths = [];
            foreach ($request->file('images', []) as $image) {
                $imagePaths[] = $this->storage->storeMedia($image, 'opportunity_images');
            }
            if ($imagePaths) {
                $validated['image_path'] = $imagePaths[0];
                $validated['image_paths'] = $imagePaths;
            }
        }
        unset($validated['images']);
        $opp->update($validated);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.opportunity.updated',
            'subject_type' => Opportunity::class,
            'subject_id' => $opp->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Opportunity updated.',
            'data' => $opp->fresh(['organization:id,name', 'category:id,name']),
        ]);
    }

    public function togglePublish(Request $request, int $id): JsonResponse
    {
        $opp = Opportunity::findOrFail($id);
        $nextStatus = $request->input('status');
        if (! in_array($nextStatus, ['published', 'draft'], true)) {
            $nextStatus = $opp->status === 'published' ? 'draft' : 'published';
        }

        $previous = $opp->status;
        $opp->update(['status' => $nextStatus]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.opportunity.publish_toggled',
            'subject_type' => Opportunity::class,
            'subject_id' => $opp->id,
            'metadata' => ['from' => $previous, 'to' => $nextStatus],
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Opportunity status updated.',
            'data' => $opp->fresh(['organization:id,name', 'category:id,name']),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $opp = Opportunity::findOrFail($id);
        $slug = $opp->slug;
        foreach (array_unique(array_filter($opp->image_paths ?: ($opp->image_path ? [$opp->image_path] : []))) as $path) {
            $this->storage->delete($path);
        }
        $opp->forceDelete();
        DB::table('seeder_tombstones')->updateOrInsert(
            ['record_type' => 'opportunity', 'record_key' => $slug],
            ['deleted_at' => now()]
        );

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.opportunity.deleted',
            'subject_type' => Opportunity::class,
            'subject_id' => $opp->id,
            'metadata' => ['title' => $opp->title],
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json(['message' => 'Opportunity deleted.']);
    }
}
