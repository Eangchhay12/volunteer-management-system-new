#!/bin/sh
set -eu

# Ensure runtime storage directories exist with proper permissions
mkdir -p \
  /var/www/html/storage/app/public \
  /var/www/html/storage/framework/cache \
  /var/www/html/storage/framework/sessions \
  /var/www/html/storage/framework/views \
  /var/www/html/storage/logs \
  /var/www/html/bootstrap/cache \
  /tmp/nginx_client_temp \
  /tmp/nginx_proxy_temp \
  /tmp/nginx_fastcgi_temp \
  /tmp/nginx_uwsgi_temp \
  /tmp/nginx_scgi_temp

# Link public storage if not already linked
if [ ! -L /var/www/html/public/storage ]; then
  php artisan storage:link --no-interaction || true
fi

# In local dev mode, ensure dependencies and key exist if volume-mounted
if [ "${APP_ENV:-production}" = "local" ]; then
  if [ ! -f /var/www/html/vendor/autoload.php ] && command -v composer >/dev/null 2>&1; then
    composer install --no-interaction --prefer-dist
  fi
fi

# Optionally run migrations when explicitly requested (e.g. local dev or init container)
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "Waiting for database connection..."
  ATTEMPTS=0
  until php -r "try { new PDO('mysql:host=' . getenv('DB_HOST') . ';port=' . (getenv('DB_PORT') ?: 3306) . ';dbname=' . getenv('DB_DATABASE'), getenv('DB_USERNAME'), getenv('DB_PASSWORD')); exit(0); } catch (Throwable \$e) { exit(1); }"; do
    ATTEMPTS=$((ATTEMPTS + 1))
    if [ "$ATTEMPTS" -ge 30 ]; then
      echo "Database connection timed out after 30 attempts."
      exit 1
    fi
    sleep 2
  done

  php artisan migrate --force --no-interaction
  if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    php artisan db:seed --force --no-interaction
  fi
fi

# Cache framework routes/views in production (config cached only if APP_KEY is set)
if [ "${APP_ENV:-production}" = "production" ] || [ "${APP_ENV:-production}" = "staging" ]; then
  php artisan config:clear --no-interaction || true
  php artisan route:cache --no-interaction || true
fi

# Start PHP-FPM in background and Nginx in foreground (non-root)
php-fpm -y /usr/local/etc/php-fpm.conf &
PHP_PID=$!

nginx -e stderr -c /etc/nginx/nginx.conf -g "daemon off;" &
NGINX_PID=$!

trap 'kill -TERM "$PHP_PID" "$NGINX_PID" 2>/dev/null || true' INT TERM

wait "$NGINX_PID"
kill -TERM "$PHP_PID" 2>/dev/null || true
wait "$PHP_PID" 2>/dev/null || true
