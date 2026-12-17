<?php

use App\Http\Controllers\Api\Admin\AdminActivityController;
use App\Http\Controllers\Api\Admin\AdminApplicationController;
use App\Http\Controllers\Api\Admin\AdminAuthController;
use App\Http\Controllers\Api\Admin\AdminCategoryController;
use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\AdminNotificationController;
use App\Http\Controllers\Api\Admin\AdminOpportunityController;
use App\Http\Controllers\Api\Admin\AdminOrganizationController;
use App\Http\Controllers\Api\Admin\AdminReportController;
use App\Http\Controllers\Api\Admin\AdminSettingsController;
use App\Http\Controllers\Api\Admin\AdminVolunteerController;
use App\Http\Controllers\Api\ApplicationController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\OpportunityController;
use App\Http\Controllers\Api\VolunteerHourController;
use App\Http\Controllers\Api\VolunteerNotificationController;
use App\Http\Controllers\Api\VolunteerProfileController;
use Illuminate\Support\Facades\Route;

// Infrastructure health & Prometheus metrics endpoints
Route::get('/health', [HealthController::class, 'liveness']);
Route::get('/health/ready', [HealthController::class, 'readiness']);
Route::get('/metrics', [HealthController::class, 'metrics']);

// Public volunteer authentication endpoints (no public admin registration)
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Public volunteer discovery endpoints
Route::get('/opportunities', [OpportunityController::class, 'index']);
Route::get('/opportunities/{slug}', [OpportunityController::class, 'show']);
Route::get('/categories', [OpportunityController::class, 'categories']);
Route::get('/organizations', [OpportunityController::class, 'organizations']);

// Authenticated volunteer endpoints (Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/profile', [VolunteerProfileController::class, 'show']);
    Route::put('/profile', [VolunteerProfileController::class, 'update']);
    Route::post('/profile/avatar', [VolunteerProfileController::class, 'uploadAvatar']);

    Route::get('/applications', [ApplicationController::class, 'index']);
    Route::post('/applications', [ApplicationController::class, 'store']);
    Route::post('/applications/{id}/withdraw', [ApplicationController::class, 'withdraw']);

    Route::get('/hours', [VolunteerHourController::class, 'index']);
    Route::post('/hours', [VolunteerHourController::class, 'store']);
    Route::get('/certificates', [VolunteerHourController::class, 'certificates']);

    Route::get('/notifications', [VolunteerNotificationController::class, 'index']);
    Route::patch('/notifications/{id}/read', [VolunteerNotificationController::class, 'markRead']);
});

// ==============================================================================
// Admin Manager Portal API (Strict role: admin_manager only)
// ==============================================================================
Route::prefix('admin')->group(function () {
    Route::post('/auth/login', [AdminAuthController::class, 'login']);

    Route::middleware(['auth:sanctum', 'admin.manager'])->group(function () {
        Route::get('/auth/me', [AdminAuthController::class, 'me']);
        Route::post('/auth/logout', [AdminAuthController::class, 'logout']);

        Route::get('/dashboard', [AdminDashboardController::class, 'index']);

        // Volunteer Management
        Route::get('/volunteers', [AdminVolunteerController::class, 'index']);
        Route::get('/volunteers/{id}', [AdminVolunteerController::class, 'show']);
        Route::put('/volunteers/{id}', [AdminVolunteerController::class, 'update']);
        Route::patch('/volunteers/{id}/status', [AdminVolunteerController::class, 'updateStatus']);

        // Organization Management
        Route::get('/organizations', [AdminOrganizationController::class, 'index']);
        Route::post('/organizations', [AdminOrganizationController::class, 'store']);
        Route::get('/organizations/{id}', [AdminOrganizationController::class, 'show']);
        Route::put('/organizations/{id}', [AdminOrganizationController::class, 'update']);
        Route::delete('/organizations/{id}', [AdminOrganizationController::class, 'destroy']);

        // Opportunity Management
        Route::get('/opportunities', [AdminOpportunityController::class, 'index']);
        Route::post('/opportunities', [AdminOpportunityController::class, 'store']);
        Route::put('/opportunities/{id}', [AdminOpportunityController::class, 'update']);
        Route::delete('/opportunities/{id}', [AdminOpportunityController::class, 'destroy']);
        Route::patch('/opportunities/{id}/publish', [AdminOpportunityController::class, 'togglePublish']);

        // Category Management
        Route::get('/categories', [AdminCategoryController::class, 'index']);
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::put('/categories/{id}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy']);

        // Application Management
        Route::get('/applications', [AdminApplicationController::class, 'index']);
        Route::get('/applications/{id}', [AdminApplicationController::class, 'show']);
        Route::patch('/applications/{id}/status', [AdminApplicationController::class, 'updateStatus']);

        // Volunteer Activities & Attendance
        Route::get('/activities', [AdminActivityController::class, 'index']);
        Route::post('/activities/participations', [AdminActivityController::class, 'storeParticipation']);

        // Reports & Exports
        Route::get('/reports', [AdminReportController::class, 'index']);
        Route::get('/reports/export', [AdminReportController::class, 'exportCsv']);

        // Notifications
        Route::get('/notifications', [AdminNotificationController::class, 'index']);
        Route::post('/notifications', [AdminNotificationController::class, 'store']);

        // Settings & Profile
        Route::get('/settings', [AdminSettingsController::class, 'index']);
        Route::put('/profile', [AdminSettingsController::class, 'updateProfile']);
        Route::post('/profile/avatar', [AdminSettingsController::class, 'uploadAvatar']);
    });
});
