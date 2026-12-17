<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminManagerApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_volunteer_cannot_escalate_role_or_access_admin_apis(): void
    {
        $this->seed(DatabaseSeeder::class);

        // Attempt mass-assignment role escalation during public registration
        $reg = $this->postJson('/api/auth/register', [
            'name' => 'Sneaky Volunteer',
            'email' => 'sneaky@example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
            'role' => 'admin_manager',
        ]);

        $reg->assertCreated()->assertJsonPath('user.role', User::ROLE_VOLUNTEER);
        $volToken = $reg->json('token');

        // Volunteer cannot sign in via Admin Login
        $this->postJson('/api/admin/auth/login', [
            'email' => 'sneaky@example.com',
            'password' => 'Password123!',
        ])->assertForbidden();

        // Volunteer cannot access any /api/admin/* endpoint
        $this->withToken($volToken)->getJson('/api/admin/dashboard')->assertForbidden();
        $this->withToken($volToken)->getJson('/api/admin/volunteers')->assertForbidden();
        $this->withToken($volToken)->postJson('/api/admin/organizations', ['name' => 'Hack Org'])->assertForbidden();
    }

    public function test_admin_manager_can_manage_full_volunteer_system(): void
    {
        $this->seed(DatabaseSeeder::class);

        $login = $this->postJson('/api/admin/auth/login', [
            'email' => 'admin@volunteerhub.local',
            'password' => 'AdminManager123!',
        ]);

        $login->assertOk()->assertJsonPath('user.role', User::ROLE_ADMIN_MANAGER);
        $token = $login->json('token');

        // Dashboard metrics & charts
        $this->withToken($token)->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'stats' => ['total_volunteers', 'active_volunteers', 'total_organizations', 'published_opportunities', 'pending_applications', 'approved_applications'],
                    'charts' => ['registrations_overview', 'applications_overview', 'monthly_activities', 'categories_distribution'],
                    'recent_activities',
                ],
            ]);

        // Create organization, category, opportunity, and toggle publish
        $orgRes = $this->withToken($token)->postJson('/api/admin/organizations', [
            'name' => 'Hope Community Builders',
            'city' => 'Boston',
            'country' => 'United States',
            'contact_email' => 'hope@example.org',
        ]);
        $orgRes->assertCreated();
        $orgId = $orgRes->json('data.id');

        $catRes = $this->withToken($token)->postJson('/api/admin/categories', [
            'name' => 'Disaster Relief',
            'description' => 'Emergency response and preparedness',
        ]);
        $catRes->assertCreated();
        $catId = $catRes->json('data.id');

        $oppRes = $this->withToken($token)->postJson('/api/admin/opportunities', [
            'organization_id' => $orgId,
            'category_id' => $catId,
            'title' => 'Emergency Supply Kit Packing',
            'summary' => 'Assemble preparedness kits for local families.',
            'description' => 'Full-day packing event at warehouse.',
            'location' => 'Boston, MA',
            'slots_total' => 25,
            'status' => 'draft',
        ]);
        $oppRes->assertCreated();
        $oppId = $oppRes->json('data.id');

        $this->withToken($token)->patchJson("/api/admin/opportunities/{$oppId}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        // Review pending application and approve
        $apps = $this->withToken($token)->getJson('/api/admin/applications?status=pending')->assertOk();
        $pendingId = $apps->json('data.0.id');
        if ($pendingId) {
            $this->withToken($token)->patchJson("/api/admin/applications/{$pendingId}/status", [
                'status' => 'approved',
                'reviewer_notes' => 'Strong STEM background.',
            ])->assertOk()->assertJsonPath('data.status', 'approved');
        }

        // Send notification & check reports
        $this->withToken($token)->postJson('/api/admin/notifications', [
            'title' => 'Winter Orientation',
            'message' => 'Orientation starts Monday at 9 AM.',
            'type' => 'announcement',
            'target_scope' => 'all_volunteers',
        ])->assertCreated();

        $this->withToken($token)->getJson('/api/admin/reports')->assertOk()
            ->assertJsonStructure(['data' => ['summary', 'registrations_report', 'applications_report', 'opportunities_report', 'participation_report']]);
    }
}
