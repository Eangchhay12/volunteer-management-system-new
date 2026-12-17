<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'role')) {
            Schema::table('users', function (Blueprint $table) {
                $table->enum('role', ['volunteer', 'admin_manager'])
                    ->default('volunteer')
                    ->after('status')
                    ->index();
            });
        }

        if (! Schema::hasColumn('users', 'preferences')) {
            Schema::table('users', function (Blueprint $table) {
                $table->json('preferences')->nullable()->after('last_login_at');
            });
        }

        // Preserve existing user records as volunteer accounts
        DB::table('users')->whereNull('role')->update(['role' => 'volunteer']);

        // Enforce strict two-role system (volunteer, admin_manager)
        if (Schema::hasTable('roles')) {
            DB::table('roles')->whereNotIn('slug', ['volunteer', 'admin_manager'])->delete();
        }

        Schema::create('volunteer_participations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('opportunity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('application_id')->nullable()->constrained()->nullOnDelete();
            $table->date('activity_date')->index();
            $table->enum('attendance_status', ['registered', 'attended', 'absent', 'excused'])
                ->default('registered')
                ->index();
            $table->decimal('hours_recorded', 6, 2)->default(0);
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['opportunity_id', 'user_id', 'activity_date'], 'vp_opp_user_date_unique');
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->string('title', 180);
            $table->text('message');
            $table->enum('type', ['announcement', 'individual', 'system'])->default('announcement')->index();
            $table->enum('target_scope', ['all_volunteers', 'selected_volunteers'])->default('all_volunteers');
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('recipient_count')->default(0);
            $table->timestamp('sent_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('notification_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('notification_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->boolean('is_read')->default(false)->index();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->unique(['notification_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_user');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('volunteer_participations');

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'preferences')) {
                $table->dropColumn('preferences');
            }
            if (Schema::hasColumn('users', 'role')) {
                $table->dropColumn('role');
            }
        });
    }
};
