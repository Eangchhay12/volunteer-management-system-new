<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\Opportunity;
use App\Models\User;
use App\Models\VolunteerHour;
use App\Models\VolunteerParticipation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $from = $request->string('from')->trim()->toString();
        $to = $request->string('to')->trim()->toString();

        $volQuery = User::where('role', User::ROLE_VOLUNTEER);
        $appQuery = Application::query();
        $oppQuery = Opportunity::query();
        $partQuery = VolunteerParticipation::query();
        $hourQuery = VolunteerHour::query();

        if ($from) {
            $volQuery->whereDate('created_at', '>=', $from);
            $appQuery->whereDate('created_at', '>=', $from);
            $oppQuery->whereDate('created_at', '>=', $from);
            $partQuery->whereDate('activity_date', '>=', $from);
            $hourQuery->whereDate('logged_date', '>=', $from);
        }

        if ($to) {
            $volQuery->whereDate('created_at', '<=', $to);
            $appQuery->whereDate('created_at', '<=', $to);
            $oppQuery->whereDate('created_at', '<=', $to);
            $partQuery->whereDate('activity_date', '<=', $to);
            $hourQuery->whereDate('logged_date', '<=', $to);
        }

        $volunteers = (clone $volQuery)->with('volunteerProfile:user_id,city,country,total_hours')->get();
        $applications = (clone $appQuery)->with(['user:id,name,email', 'opportunity:id,title'])->latest()->get();
        $opportunities = (clone $oppQuery)->with(['organization:id,name', 'category:id,name'])->withCount('applications')->get();
        $participations = (clone $partQuery)->with(['user:id,name,email', 'opportunity:id,title'])->get();

        $participationHours = (float) $participations->where('attendance_status', 'attended')->sum('hours_recorded');
        $loggedHours = (float) (clone $hourQuery)->where('status', 'verified')->sum('hours');
        $totalVolunteerHours = round($participationHours + $loggedHours, 2);

        return response()->json([
            'data' => [
                'filters' => ['from' => $from ?: null, 'to' => $to ?: null],
                'summary' => [
                    'total_volunteers' => $volunteers->count(),
                    'active_volunteers' => $volunteers->where('status', 'active')->count(),
                    'total_applications' => $applications->count(),
                    'approved_applications' => $applications->whereIn('status', ['approved', 'completed'])->count(),
                    'pending_applications' => $applications->where('status', 'pending')->count(),
                    'rejected_applications' => $applications->where('status', 'rejected')->count(),
                    'total_opportunities' => $opportunities->count(),
                    'published_opportunities' => $opportunities->where('status', 'published')->count(),
                    'total_participations' => $participations->count(),
                    'attended_participations' => $participations->where('attendance_status', 'attended')->count(),
                    'total_volunteer_hours' => $totalVolunteerHours,
                ],
                'registrations_report' => $volunteers->map(fn (User $v) => [
                    'id' => $v->id,
                    'name' => $v->name,
                    'email' => $v->email,
                    'status' => $v->status,
                    'city' => $v->volunteerProfile?->city,
                    'registered_at' => $v->created_at?->toDateString(),
                ]),
                'applications_report' => $applications->take(50)->map(fn (Application $a) => [
                    'id' => $a->id,
                    'volunteer' => $a->user?->name,
                    'opportunity' => $a->opportunity?->title,
                    'status' => $a->status,
                    'applied_at' => $a->created_at?->toDateString(),
                ]),
                'opportunities_report' => $opportunities->map(fn (Opportunity $o) => [
                    'id' => $o->id,
                    'title' => $o->title,
                    'organization' => $o->organization?->name,
                    'category' => $o->category?->name,
                    'status' => $o->status,
                    'slots_filled' => $o->slots_filled,
                    'slots_total' => $o->slots_total,
                    'applications_count' => $o->applications_count,
                ]),
                'participation_report' => $participations->map(fn (VolunteerParticipation $p) => [
                    'id' => $p->id,
                    'volunteer' => $p->user?->name,
                    'opportunity' => $p->opportunity?->title,
                    'activity_date' => $p->activity_date?->toDateString(),
                    'attendance_status' => $p->attendance_status,
                    'hours_recorded' => (float) $p->hours_recorded,
                ]),
            ],
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $type = $request->string('type', 'volunteers')->toString();
        $from = $request->string('from')->trim()->toString();
        $to = $request->string('to')->trim()->toString();

        return response()->streamDownload(function () use ($type, $from, $to) {
            $handle = fopen('php://output', 'w');

            if ($type === 'applications') {
                fputcsv($handle, ['ID', 'Volunteer', 'Email', 'Opportunity', 'Status', 'Applied At']);
                $q = Application::with(['user:id,name,email', 'opportunity:id,title']);
                if ($from) $q->whereDate('created_at', '>=', $from);
                if ($to) $q->whereDate('created_at', '<=', $to);
                foreach ($q->cursor() as $row) {
                    fputcsv($handle, [$row->id, $row->user?->name, $row->user?->email, $row->opportunity?->title, $row->status, $row->created_at?->toDateString()]);
                }
            } elseif ($type === 'participations') {
                fputcsv($handle, ['ID', 'Volunteer', 'Opportunity', 'Activity Date', 'Attendance', 'Hours Recorded']);
                $q = VolunteerParticipation::with(['user:id,name', 'opportunity:id,title']);
                if ($from) $q->whereDate('activity_date', '>=', $from);
                if ($to) $q->whereDate('activity_date', '<=', $to);
                foreach ($q->cursor() as $row) {
                    fputcsv($handle, [$row->id, $row->user?->name, $row->opportunity?->title, $row->activity_date?->toDateString(), $row->attendance_status, $row->hours_recorded]);
                }
            } else {
                fputcsv($handle, ['ID', 'Name', 'Email', 'Status', 'Registered At']);
                $q = User::where('role', User::ROLE_VOLUNTEER);
                if ($from) $q->whereDate('created_at', '>=', $from);
                if ($to) $q->whereDate('created_at', '<=', $to);
                foreach ($q->cursor() as $row) {
                    fputcsv($handle, [$row->id, $row->name, $row->email, $row->status, $row->created_at?->toDateString()]);
                }
            }

            fclose($handle);
        }, "volunteerhub-{$type}-report.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
