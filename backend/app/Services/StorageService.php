<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * Storage abstraction layer for user-uploaded assets.
 *
 * Uses PersistentVolume-backed local disk in development and
 * S3-compatible object storage in staging/production via MEDIA_DISK.
 */
class StorageService
{
    public function diskName(): string
    {
        return (string) config('media.disk', 'public');
    }

    public function storeMedia(UploadedFile $file, string $type, ?string $previousPath = null): string
    {
        $directories = config('media.directories', []);
        $directory = $directories[$type] ?? 'uploads';
        $disk = Storage::disk($this->diskName());

        if ($previousPath && $disk->exists($previousPath)) {
            $disk->delete($previousPath);
        }

        return (string) $disk->putFile($directory, $file);
    }

    public function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        $disk = Storage::disk($this->diskName());

        return $disk->url($path);
    }

    public function delete(?string $path): void
    {
        if ($path) {
            Storage::disk($this->diskName())->delete($path);
        }
    }
}
