<?php

namespace App\Console\Commands;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateAdminManagerCommand extends Command
{
    protected $signature = 'vms:create-admin
                            {--name= : Admin Manager display name}
                            {--email= : Admin Manager email address}
                            {--password= : Admin Manager password (min 10 chars)}';

    protected $description = 'Create or update an admin_manager account securely via CLI';

    public function handle(): int
    {
        $name = (string) ($this->option('name') ?: $this->ask('Admin Manager Name', 'VolunteerHub Admin'));
        $email = (string) ($this->option('email') ?: $this->ask('Admin Manager Email'));
        $password = (string) ($this->option('password') ?: $this->secret('Admin Manager Password (min 10 characters)'));

        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'password' => $password,
        ], [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:10'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }
            return self::FAILURE;
        }

        $admin = User::withTrashed()->firstOrNew(['email' => $email]);
        $admin->fill([
            'name' => $name,
            'password' => Hash::make($password),
            'status' => 'active',
            'email_verified_at' => $admin->email_verified_at ?? now(),
        ]);
        $admin->role = User::ROLE_ADMIN_MANAGER;
        $admin->deleted_at = null;
        $admin->save();

        ActivityLog::create([
            'user_id' => $admin->id,
            'action' => 'admin_manager.provisioned',
            'subject_type' => User::class,
            'subject_id' => $admin->id,
            'metadata' => ['email' => $admin->email, 'via' => 'artisan_command'],
            'created_at' => now(),
        ]);

        $this->info("Admin Manager account ready: {$admin->email} (role: {$admin->role})");

        return self::SUCCESS;
    }
}
