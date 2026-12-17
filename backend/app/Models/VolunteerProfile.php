<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VolunteerProfile extends Model
{
    protected $fillable = [
        'user_id',
        'bio',
        'date_of_birth',
        'city',
        'country',
        'availability',
        'emergency_contact_name',
        'emergency_contact_phone',
        'total_hours',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'total_hours' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
