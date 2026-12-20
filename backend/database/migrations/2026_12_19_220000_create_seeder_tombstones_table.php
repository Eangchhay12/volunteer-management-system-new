<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('seeder_tombstones', function (Blueprint $table) {
            $table->id();
            $table->string('record_type', 64);
            $table->string('record_key', 255);
            $table->timestamp('deleted_at');
            $table->unique(['record_type', 'record_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('seeder_tombstones');
    }
};
