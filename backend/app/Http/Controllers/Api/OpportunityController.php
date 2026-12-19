<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Opportunity;
use App\Models\Organization;
use App\Services\StorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OpportunityController extends Controller
{
    public function __construct(private readonly StorageService $storage) {}

    public function index(Request $request): JsonResponse
    {
        $query = Opportunity::query()
            ->with(['organization:id,name,slug,logo_path,city,country,is_verified', 'category:id,name,slug,icon'])
            ->where('status', 'published');

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('summary', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        if ($categorySlug = $request->string('category')->trim()->toString()) {
            $query->whereHas('category', fn ($q) => $q->where('slug', $categorySlug));
        }

        if ($request->has('remote') && $request->input('remote') !== '') {
            $query->where('is_remote', filter_var($request->input('remote'), FILTER_VALIDATE_BOOLEAN));
        }

        if ($organizationId = $request->integer('organization_id')) {
            $query->where('organization_id', $organizationId);
        }

        $opportunities = $query
            ->orderBy('starts_at')
            ->paginate($request->integer('per_page', 12));

        $opportunities->getCollection()->transform(function (Opportunity $item) {
            return $this->transformOpportunity($item);
        });

        return response()->json($opportunities);
    }

    public function show(string $slug): JsonResponse
    {
        $opportunity = Opportunity::query()
            ->with(['organization', 'category'])
            ->where('slug', $slug)
            ->whereIn('status', ['published', 'closed', 'completed'])
            ->firstOrFail();

        return response()->json([
            'data' => $this->transformOpportunity($opportunity),
        ]);
    }

    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => Category::orderBy('name')->get(),
        ]);
    }

    public function organizations(): JsonResponse
    {
        $orgs = Organization::query()
            ->where('status', 'active')
            ->withCount(['opportunities' => fn ($q) => $q->where('status', 'published')])
            ->orderBy('name')
            ->get()
            ->map(function (Organization $org) {
                return [
                    'id' => $org->id,
                    'name' => $org->name,
                    'slug' => $org->slug,
                    'description' => $org->description,
                    'logo_url' => $this->storage->url($org->logo_path),
                    'website' => $org->website,
                    'city' => $org->city,
                    'country' => $org->country,
                    'is_verified' => $org->is_verified,
                    'published_opportunities_count' => $org->opportunities_count,
                ];
            });

        return response()->json(['data' => $orgs]);
    }

    private function transformOpportunity(Opportunity $item): array
    {
        $imagePaths = $item->image_paths ?: ($item->image_path ? [$item->image_path] : []);
        return [
            'id' => $item->id,
            'title' => $item->title,
            'slug' => $item->slug,
            'summary' => $item->summary,
            'description' => $item->description,
            'image_url' => $this->storage->url($item->image_path),
            'image_urls' => array_values(array_filter(array_map(
                fn (?string $path) => $this->storage->url($path),
                $imagePaths
            ))),
            'location' => $item->location,
            'is_remote' => $item->is_remote,
            'starts_at' => $item->starts_at?->toIso8601String(),
            'ends_at' => $item->ends_at?->toIso8601String(),
            'application_deadline' => $item->application_deadline?->toIso8601String(),
            'slots_total' => $item->slots_total,
            'slots_filled' => $item->slots_filled,
            'slots_remaining' => max(0, $item->slots_total - $item->slots_filled),
            'status' => $item->status,
            'skills_required' => $item->skills_required ?? [],
            'organization' => $item->organization ? [
                'id' => $item->organization->id,
                'name' => $item->organization->name,
                'slug' => $item->organization->slug,
                'logo_url' => $this->storage->url($item->organization->logo_path),
                'city' => $item->organization->city,
                'country' => $item->organization->country,
                'is_verified' => $item->organization->is_verified,
            ] : null,
            'category' => $item->category,
        ];
    }
}
