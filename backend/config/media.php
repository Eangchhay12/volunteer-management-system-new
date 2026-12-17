<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Media Storage Disk
    |--------------------------------------------------------------------------
    |
    | Local development uses 'public' backed by a PersistentVolume / local volume.
    | Production uses 's3' (AWS S3 or S3-compatible object storage like MinIO/R2).
    |
    */
    'disk' => env('MEDIA_DISK', 'public'),

    'directories' => [
        'avatars' => 'avatars',
        'organization_logos' => 'organizations/logos',
        'opportunity_images' => 'opportunities/images',
        'certificates' => 'certificates',
    ],

    'max_upload_kb' => (int) env('MEDIA_MAX_UPLOAD_KB', 5120),
];
