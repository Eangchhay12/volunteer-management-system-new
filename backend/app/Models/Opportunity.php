<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Opportunity extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'organization_id',
        'category_id',
        'created_by',
        'title',
        'slug',
        'summary',
        'description',
        'image_path',
        'image_paths',
        'location',
        'is_remote',
        'starts_at',
        'ends_at',
        'application_deadline',
        'slots_total',
        'slots_filled',
        'status',
        'skills_required',
    ];

    protected function casts(): array
    {
        return [
            'is_remote' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'application_deadline' => 'datetime',
            'skills_required' => 'array',
            'image_paths' => 'array',
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }
}
