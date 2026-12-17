<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\Opportunity;
use App\Models\User;
use App\Models\VolunteerHour;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class HealthController extends Controller
{
    public function liveness(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'service' => config('app.name'),
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    public function readiness(): JsonResponse
    {
        $checks = [
            'database' => false,
            'storage' => false,
        ];

        try {
            DB::connection()->getPdo();
            DB::select('SELECT 1');
            $checks['database'] = true;
        } catch (Throwable) {
            $checks['database'] = false;
        }

        try {
            $disk = (string) config('media.disk', 'public');
            Storage::disk($disk)->exists('.healthcheck');
            $checks['storage'] = true;
        } catch (Throwable) {
            $checks['storage'] = false;
        }

        $healthy = ! in_array(false, $checks, true);

        return response()->json([
            'status' => $healthy ? 'ready' : 'degraded',
            'checks' => $checks,
            'timestamp' => now()->toIso8601String(),
        ], $healthy ? 200 : 503);
    }

    public function metrics(): Response
    {
        $dbUp = 1;
        $usersTotal = 0;
        $opportunitiesPublished = 0;
        $applicationsTotal = 0;
        $hoursTotal = 0.0;

        try {
            DB::connection()->getPdo();
            $usersTotal = User::count();
            $opportunitiesPublished = Opportunity::where('status', 'published')->count();
            $applicationsTotal = Application::count();
            $hoursTotal = (float) VolunteerHour::sum('hours');
        } catch (Throwable) {
            $dbUp = 0;
        }

        $lines = [
            '# HELP vms_db_up Whether the MySQL database connection is healthy (1 = up, 0 = down).',
            '# TYPE vms_db_up gauge',
            "vms_db_up {$dbUp}",
            '# HELP vms_users_total Total registered user accounts.',
            '# TYPE vms_users_total gauge',
            "vms_users_total {$usersTotal}",
            '# HELP vms_opportunities_published Total published volunteer opportunities.',
            '# TYPE vms_opportunities_published gauge',
            "vms_opportunities_published {$opportunitiesPublished}",
            '# HELP vms_applications_total Total volunteer applications.',
            '# TYPE vms_applications_total gauge',
            "vms_applications_total {$applicationsTotal}",
            '# HELP vms_volunteer_hours_total Total logged volunteer hours.',
            '# TYPE vms_volunteer_hours_total gauge',
            "vms_volunteer_hours_total {$hoursTotal}",
        ];

        return response(implode("\n", $lines)."\n", 200, [
            'Content-Type' => 'text/plain; version=0.0.4; charset=utf-8',
        ]);
    }
}
