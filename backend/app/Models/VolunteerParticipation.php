<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VolunteerParticipation extends Model
{
    protected $fillable = [
        'user_id',
        'opportunity_id',
        'application_id',
        'activity_date',
        'attendance_status',
        'hours_recorded',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'activity_date' => 'date',
            'hours_recorded' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function opportunity(): BelongsTo
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function application(): BelongsTo
    {
        return $this->belongsTo(Application::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
