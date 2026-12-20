<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Application;
use App\Models\Category;
use App\Models\Notification;
use App\Models\Opportunity;
use App\Models\Organization;
use App\Models\Role;
use App\Models\Skill;
use App\Models\User;
use App\Models\VolunteerHour;
use App\Models\VolunteerParticipation;
use App\Models\VolunteerProfile;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Strict two-role definitions (volunteer & admin_manager only)
        $volunteerRole = Role::firstOrCreate(
            ['slug' => User::ROLE_VOLUNTEER],
            [
                'name' => 'Volunteer',
                'description' => 'Standard volunteer participant',
                'permissions' => ['opportunities.view', 'applications.manage', 'hours.log'],
                'is_system' => true,
            ]
        );

        Role::firstOrCreate(
            ['slug' => User::ROLE_ADMIN_MANAGER],
            [
                'name' => 'Admin Manager',
                'description' => 'System administrator for VolunteerHub',
                'permissions' => ['admin.*'],
                'is_system' => true,
            ]
        );

        Role::whereNotIn('slug', [User::ROLE_VOLUNTEER, User::ROLE_ADMIN_MANAGER])->delete();

        // Provision admin_manager account via dedicated seeder
        $this->call(AdminManagerSeeder::class);

        // 2. Skills
        $skillsData = [
            ['name' => 'First Aid & CPR', 'slug' => 'first-aid-cpr', 'category' => 'Healthcare'],
            ['name' => 'Community Outreach', 'slug' => 'community-outreach', 'category' => 'Social Impact'],
            ['name' => 'Teaching & Mentoring', 'slug' => 'teaching-mentoring', 'category' => 'Education'],
            ['name' => 'Event Logistics', 'slug' => 'event-logistics', 'category' => 'Operations'],
            ['name' => 'Web & Tech Support', 'slug' => 'web-tech-support', 'category' => 'Technology'],
            ['name' => 'Environmental Conservation', 'slug' => 'environmental-conservation', 'category' => 'Environment'],
        ];
        foreach ($skillsData as $skill) {
            Skill::firstOrCreate(['slug' => $skill['slug']], $skill);
        }

        // 3. Categories
        $seedCategory = function (string $slug, array $attributes): ?Category {
            if (DB::table('seeder_tombstones')->where('record_type', 'category')->where('record_key', $slug)->exists()) {
                return null;
            }

            return Category::firstOrCreate(['slug' => $slug], $attributes);
        };
        $categories = [
            'education' => $seedCategory('education', ['name' => 'Education & Youth', 'description' => 'Tutoring, mentoring, and STEM workshops', 'icon' => 'book']),
            'environment' => $seedCategory('environment', ['name' => 'Environment', 'description' => 'Cleanups, urban reforestation, and conservation', 'icon' => 'leaf']),
            'health' => $seedCategory('health', ['name' => 'Community Health', 'description' => 'Wellness drives, food security, and support', 'icon' => 'heart']),
            'tech' => $seedCategory('tech', ['name' => 'Tech for Good', 'description' => 'Digital literacy and nonprofit IT support', 'icon' => 'laptop']),
        ];

        // 4. Organizations
        $seedOrganization = function (string $slug, array $attributes): ?Organization {
            if (DB::table('seeder_tombstones')->where('record_type', 'organization')->where('record_key', $slug)->exists()) {
                return null;
            }

            $organization = Organization::withTrashed()->where('slug', $slug)->first();
            if ($organization) {
                return $organization->trashed() ? null : $organization;
            }

            return Organization::create(['slug' => $slug, ...$attributes]);
        };
        $greenEarth = $seedOrganization('green-earth-alliance', [
                    'name' => 'Green Earth Alliance',
                    'description' => 'Restoring urban ecosystems and coastal habitats with community volunteers.',
                    'website' => 'https://example.org/green-earth',
                    'contact_email' => 'contact@greenearth.example.org',
                    'phone' => '+1-206-555-0181',
                    'city' => 'Seattle',
                    'country' => 'United States',
                    'is_verified' => true,
                    'status' => 'active',
            ]);

        $brightFutures = $seedOrganization('bright-futures-foundation', [
                    'name' => 'Bright Futures Foundation',
                    'description' => 'Empowering underserved students through after-school STEM and reading mentorship.',
                    'website' => 'https://example.org/bright-futures',
                    'contact_email' => 'hello@brightfutures.example.org',
                    'phone' => '+1-512-555-0124',
                    'city' => 'Austin',
                    'country' => 'United States',
                    'is_verified' => true,
                    'status' => 'active',
            ]);

        $civicCare = $seedOrganization('civic-care-network', [
                    'name' => 'Civic Care Network',
                    'description' => 'Coordinating neighborhood food pantries and senior assistance programs.',
                    'website' => 'https://example.org/civic-care',
                    'contact_email' => 'team@civiccare.example.org',
                    'phone' => '+1-312-555-0199',
                    'city' => 'Chicago',
                    'country' => 'United States',
                    'is_verified' => true,
                    'status' => 'active',
            ]);

        $orgs = [
            'green-earth' => $greenEarth,
            'bright-futures' => $brightFutures,
            'civic-care' => $civicCare,
        ];

        // 5. Opportunities
        $opp1 = !DB::table('seeder_tombstones')->where('record_type', 'opportunity')->where('record_key', 'urban-tree-planting-saturday')->exists()
            && $orgs['green-earth'] && ($categories['environment'] ?? null)
            ? Opportunity::withTrashed()->firstOrCreate(
            ['slug' => 'urban-tree-planting-saturday'],
            [
                'organization_id' => $orgs['green-earth']->id,
                'category_id' => $categories['environment']->id,
                'title' => 'Urban Tree Planting & Park Restoration',
                'summary' => 'Help plant 150 native saplings and mulch community park trails.',
                'description' => "Join Green Earth Alliance for a hands-on morning restoring green canopy in Northside Park. Tools, gloves, and refreshments are provided. No prior experience needed — our arborists will guide every team.",
                'location' => 'Northside Park, Seattle, WA',
                'is_remote' => false,
                'starts_at' => now()->addDays(10)->setTime(9, 0),
                'ends_at' => now()->addDays(10)->setTime(13, 0),
                'application_deadline' => now()->addDays(8),
                'slots_total' => 30,
                'slots_filled' => 12,
                'status' => 'published',
                'skills_required' => ['Environmental Conservation', 'Event Logistics'],
            ]
        ) : null;

        $opp2 = !DB::table('seeder_tombstones')->where('record_type', 'opportunity')->where('record_key', 'remote-stem-homework-mentor')->exists()
            && $orgs['bright-futures'] && ($categories['education'] ?? null)
            ? Opportunity::withTrashed()->firstOrCreate(
            ['slug' => 'remote-stem-homework-mentor'],
            [
                'organization_id' => $orgs['bright-futures']->id,
                'category_id' => $categories['education']->id,
                'title' => 'Remote STEM Homework Mentor',
                'summary' => 'Tutor high school students in math, science, and introductory coding online.',
                'description' => "Commit 2 hours per week mentoring students remotely via our supervised virtual classroom. Ideal for engineers, educators, and university students passionate about STEM equity.",
                'location' => 'Remote (Online)',
                'is_remote' => true,
                'starts_at' => now()->addDays(5)->setTime(16, 0),
                'ends_at' => now()->addDays(60)->setTime(18, 0),
                'application_deadline' => now()->addDays(14),
                'slots_total' => 20,
                'slots_filled' => 6,
                'status' => 'published',
                'skills_required' => ['Teaching & Mentoring', 'Web & Tech Support'],
            ]
        ) : null;

        $opp3 = !DB::table('seeder_tombstones')->where('record_type', 'opportunity')->where('record_key', 'weekend-community-food-pantry')->exists()
            && $orgs['civic-care'] && ($categories['health'] ?? null)
            ? Opportunity::withTrashed()->firstOrCreate(
            ['slug' => 'weekend-community-food-pantry'],
            [
                'organization_id' => $orgs['civic-care']->id,
                'category_id' => $categories['health']->id,
                'title' => 'Weekend Community Food Pantry Coordinator',
                'summary' => 'Sort fresh produce and prepare family nutrition boxes for weekend distribution.',
                'description' => "Support our neighborhood food pantry by organizing incoming donations, packing balanced family boxes, and welcoming guests with dignity.",
                'location' => 'West Loop Hub, Chicago, IL',
                'is_remote' => false,
                'starts_at' => now()->addDays(4)->setTime(8, 30),
                'ends_at' => now()->addDays(4)->setTime(12, 30),
                'application_deadline' => now()->addDays(3),
                'slots_total' => 16,
                'slots_filled' => 9,
                'status' => 'published',
                'skills_required' => ['Community Outreach', 'Event Logistics'],
            ]
        ) : null;

        $opp4 = !DB::table('seeder_tombstones')->where('record_type', 'opportunity')->where('record_key', 'nonprofit-website-accessibility-audit')->exists()
            && $orgs['civic-care'] && ($categories['tech'] ?? null)
            ? Opportunity::withTrashed()->firstOrCreate(
            ['slug' => 'nonprofit-website-accessibility-audit'],
            [
                'organization_id' => $orgs['civic-care']->id,
                'category_id' => $categories['tech']->id,
                'title' => 'Nonprofit Website Accessibility Audit',
                'summary' => 'Review partner charity websites for WCAG 2.1 AA compliance and performance.',
                'description' => "Work asynchronously with local nonprofits to identify accessibility barriers and deliver actionable remediation checklists.",
                'location' => 'Remote (Async)',
                'is_remote' => true,
                'starts_at' => now()->addDays(7)->setTime(10, 0),
                'ends_at' => now()->addDays(30)->setTime(17, 0),
                'application_deadline' => now()->addDays(12),
                'slots_total' => 10,
                'slots_filled' => 2,
                'status' => 'published',
                'skills_required' => ['Web & Tech Support'],
            ]
        ) : null;

        // 6. Demo Volunteers & Activity Data (local / testing / staging only)
        if (app()->environment(['local', 'testing', 'staging']) && $opp1 && $opp2 && $opp3 && $opp4) {
            $demoUser = User::firstOrCreate(
                ['email' => 'volunteer@example.com'],
                [
                    'name' => 'Alex Rivera',
                    'phone' => '+1-555-0142',
                    'password' => Hash::make('Password123!'),
                    'status' => 'active',
                    'email_verified_at' => now(),
                ]
            );
            $demoUser->role = User::ROLE_VOLUNTEER;
            $demoUser->save();
            $demoUser->roles()->syncWithoutDetaching([$volunteerRole->id]);

            VolunteerProfile::firstOrCreate(
                ['user_id' => $demoUser->id],
                [
                    'bio' => 'Community volunteer focused on environmental restoration and youth STEM education.',
                    'city' => 'Seattle',
                    'country' => 'United States',
                    'availability' => 'Weekends & Wednesday Evenings',
                    'total_hours' => 12.50,
                ]
            );

            $extraVolunteers = [
                ['email' => 'maya.chen@example.com', 'name' => 'Maya Chen', 'city' => 'Austin', 'status' => 'active', 'months_ago' => 3],
                ['email' => 'jordan.patel@example.com', 'name' => 'Jordan Patel', 'city' => 'Chicago', 'status' => 'active', 'months_ago' => 2],
                ['email' => 'sofia.garcia@example.com', 'name' => 'Sofia Garcia', 'city' => 'Seattle', 'status' => 'active', 'months_ago' => 1],
                ['email' => 'liam.brooks@example.com', 'name' => 'Liam Brooks', 'city' => 'Denver', 'status' => 'suspended', 'months_ago' => 1],
            ];

            $volunteerModels = [$demoUser];
            foreach ($extraVolunteers as $item) {
                $v = User::firstOrCreate(
                    ['email' => $item['email']],
                    [
                        'name' => $item['name'],
                        'phone' => '+1-555-0190',
                        'password' => Hash::make('Password123!'),
                        'status' => $item['status'],
                        'email_verified_at' => now(),
                    ]
                );
                $v->role = User::ROLE_VOLUNTEER;
                $v->created_at = now()->subMonths($item['months_ago']);
                $v->save();
                $v->roles()->syncWithoutDetaching([$volunteerRole->id]);

                VolunteerProfile::firstOrCreate(
                    ['user_id' => $v->id],
                    [
                        'bio' => 'Active VolunteerHub community member.',
                        'city' => $item['city'],
                        'country' => 'United States',
                        'availability' => 'Flexible Weekends',
                        'total_hours' => 6.0,
                    ]
                );
                $volunteerModels[] = $v;
            }

            $app1 = Application::firstOrCreate(
                ['opportunity_id' => $opp1->id, 'user_id' => $demoUser->id],
                [
                    'status' => 'approved',
                    'motivation' => 'Excited to help restore native tree canopy in my neighborhood park.',
                    'availability_note' => 'Available all Saturday morning.',
                    'reviewed_at' => now()->subDays(2),
                ]
            );

            Application::firstOrCreate(
                ['opportunity_id' => $opp2->id, 'user_id' => $volunteerModels[1]->id],
                [
                    'status' => 'pending',
                    'motivation' => 'Software engineer eager to mentor high school STEM students.',
                    'availability_note' => 'Tuesday and Thursday evenings.',
                ]
            );

            Application::firstOrCreate(
                ['opportunity_id' => $opp3->id, 'user_id' => $volunteerModels[2]->id],
                [
                    'status' => 'approved',
                    'motivation' => 'Want to support weekend nutrition distribution in West Loop.',
                    'availability_note' => 'Saturday 8am-1pm',
                    'reviewed_at' => now()->subDay(),
                ]
            );

            Application::firstOrCreate(
                ['opportunity_id' => $opp4->id, 'user_id' => $volunteerModels[3]->id],
                [
                    'status' => 'rejected',
                    'motivation' => 'Interested in web accessibility review.',
                    'reviewer_notes' => 'Position requires prior WCAG testing portfolio.',
                    'reviewed_at' => now()->subDays(3),
                ]
            );

            VolunteerHour::firstOrCreate(
                ['application_id' => $app1->id, 'user_id' => $demoUser->id, 'opportunity_id' => $opp1->id, 'logged_date' => '2026-12-10'],
                [
                    'hours' => 4.0,
                    'notes' => 'Site preparation and sapling staging.',
                    'status' => 'verified',
                    'verified_at' => now(),
                ]
            );

            VolunteerParticipation::firstOrCreate(
                ['opportunity_id' => $opp1->id, 'user_id' => $demoUser->id, 'activity_date' => '2026-12-10'],
                [
                    'application_id' => $app1->id,
                    'attendance_status' => 'attended',
                    'hours_recorded' => 4.0,
                    'notes' => 'Completed morning restoration shift.',
                ]
            );

            $admin = User::where('role', User::ROLE_ADMIN_MANAGER)->first();
            $notif = Notification::firstOrCreate(
                ['title' => 'Welcome to VolunteerHub Season 2027'],
                [
                    'message' => 'New winter and spring community opportunities are now open for applications.',
                    'type' => 'announcement',
                    'target_scope' => 'all_volunteers',
                    'sender_id' => $admin?->id,
                    'recipient_count' => count($volunteerModels),
                    'sent_at' => now()->subHours(6),
                ]
            );
            foreach ($volunteerModels as $vol) {
                $notif->recipients()->syncWithoutDetaching([$vol->id => ['is_read' => false]]);
            }

            ActivityLog::firstOrCreate(
                ['action' => 'system.seeded', 'subject_type' => Opportunity::class, 'subject_id' => $opp1->id],
                ['user_id' => $admin?->id, 'metadata' => ['note' => 'Initial VolunteerHub seed completed'], 'created_at' => now()]
            );
        }
    }
}
