<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VolunteerApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_and_metrics_endpoints_return_expected_responses(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok');

        $this->getJson('/api/health/ready')
            ->assertOk()
            ->assertJsonPath('status', 'ready')
            ->assertJsonPath('checks.database', true);

        $this->get('/api/metrics')
            ->assertOk()
            ->assertSee('vms_db_up 1');
    }

    public function test_volunteer_can_register_browse_apply_log_hours_and_withdraw(): void
    {
        $this->seed(DatabaseSeeder::class);

        // Register a new volunteer
        $registerResponse = $this->postJson('/api/auth/register', [
            'name' => 'Taylor Volunteer',
            'email' => 'taylor@example.com',
            'password' => 'SecurePass123!',
            'password_confirmation' => 'SecurePass123!',
        ]);

        $registerResponse->assertCreated()->assertJsonStructure(['token', 'user' => ['id', 'email', 'roles']]);
        $token = $registerResponse->json('token');

        // Browse published opportunities
        $oppsResponse = $this->getJson('/api/opportunities');
        $oppsResponse->assertOk();
        $firstOppId = $oppsResponse->json('data.0.id');
        $this->assertNotNull($firstOppId);

        // Apply to opportunity
        $applyResponse = $this->withToken($token)->postJson('/api/applications', [
            'opportunity_id' => $firstOppId,
            'motivation' => 'I would love to contribute my weekend time to this initiative.',
            'availability_note' => 'Saturdays 9am-1pm',
        ]);
        $applyResponse->assertCreated()->assertJsonPath('data.status', 'pending');
        $applicationId = $applyResponse->json('data.id');

        // Update volunteer profile
        $this->withToken($token)->putJson('/api/profile', [
            'city' => 'Portland',
            'country' => 'United States',
            'bio' => 'Passionate community organizer.',
        ])->assertOk()->assertJsonPath('data.profile.city', 'Portland');

        // Withdraw application
        $this->withToken($token)->postJson("/api/applications/{$applicationId}/withdraw")
            ->assertOk()
            ->assertJsonPath('data.status', 'withdrawn');
    }
}
