<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Skill extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'category',
    ];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'volunteer_skills')
            ->withPivot('proficiency_level')
            ->withTimestamps();
    }
}
