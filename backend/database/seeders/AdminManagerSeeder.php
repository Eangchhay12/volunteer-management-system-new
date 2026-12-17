<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminManagerSeeder extends Seeder
{
    public function run(): void
    {
        $email = (string) env('ADMIN_MANAGER_EMAIL', 'admin@volunteerhub.local');
        $name = (string) env('ADMIN_MANAGER_NAME', 'VolunteerHub Admin');
        $password = env('ADMIN_MANAGER_PASSWORD');

        if (! $password) {
            if (! app()->environment(['local', 'testing', 'staging'])) {
                $this->command?->warn('ADMIN_MANAGER_PASSWORD not set; skipping AdminManagerSeeder in production.');
                return;
            }
            $password = 'AdminManager123!';
        }

        $adminRole = Role::firstOrCreate(
            ['slug' => User::ROLE_ADMIN_MANAGER],
            [
                'name' => 'Admin Manager',
                'description' => 'System administrator for VolunteerHub',
                'permissions' => ['admin.*'],
                'is_system' => true,
            ]
        );

        $admin = User::withTrashed()->firstOrNew(['email' => $email]);
        $admin->fill([
            'name' => $name,
            'password' => Hash::make((string) $password),
            'status' => 'active',
            'email_verified_at' => $admin->email_verified_at ?? now(),
        ]);
        $admin->role = User::ROLE_ADMIN_MANAGER;
        $admin->deleted_at = null;
        $admin->save();

        $admin->roles()->sync([$adminRole->id]);
    }
}
