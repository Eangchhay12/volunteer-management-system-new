<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminCategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = Category::query()
            ->withCount('opportunities')
            ->with(['opportunities' => fn ($q) => $q->select('id', 'category_id', 'organization_id', 'title', 'status', 'starts_at')->with('organization:id,name')])
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $categories]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:255'],
            'icon' => ['nullable', 'string', 'max:64'],
        ]);

        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug;
        $counter = 1;
        while (Category::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $category = Category::create([
            ...$validated,
            'slug' => $slug,
        ]);
        DB::table('seeder_tombstones')
            ->where('record_type', 'category')
            ->where('record_key', $category->slug)
            ->delete();

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.category.created',
            'subject_type' => Category::class,
            'subject_id' => $category->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Category created.',
            'data' => $category->loadCount('opportunities'),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:255'],
            'icon' => ['nullable', 'string', 'max:64'],
        ]);

        $category->update($validated);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.category.updated',
            'subject_type' => Category::class,
            'subject_id' => $category->id,
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Category updated.',
            'data' => $category->fresh()->loadCount('opportunities'),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $category = Category::findOrFail($id);
        $slug = $category->slug;
        $category->delete();
        DB::table('seeder_tombstones')->updateOrInsert(
            ['record_type' => 'category', 'record_key' => $slug],
            ['deleted_at' => now()]
        );

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'admin.category.deleted',
            'subject_type' => Category::class,
            'subject_id' => $category->id,
            'metadata' => ['name' => $category->name],
            'ip_address' => $request->ip(),
            'created_at' => now(),
        ]);

        return response()->json(['message' => 'Category deleted.']);
    }
}
