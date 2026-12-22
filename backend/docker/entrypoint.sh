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

# Validate production database configuration even when migrations are disabled.
if [ "${APP_ENV:-production}" = "production" ] || [ "${APP_ENV:-production}" = "staging" ]; then
  if [ "${DB_CONNECTION:-mysql}" != "mysql" ]; then
    echo "Deployment configuration error: DB_CONNECTION must be mysql." >&2
    exit 1
  fi

  for variable in DB_HOST DB_DATABASE DB_USERNAME DB_PASSWORD; do
    eval "value=\${$variable:-}"
    if [ -z "$value" ]; then
      echo "Deployment configuration error: $variable is required for production MySQL configuration." >&2
      exit 1
    fi
  done

  if [ -n "${MYSQL_ATTR_SSL_CA:-}" ]; then
    case "${MYSQL_ATTR_SSL_CA}" in
      *"BEGIN CERTIFICATE"* )
        printf '%s' "${MYSQL_ATTR_SSL_CA}" > /tmp/mysql-ca.pem
        export MYSQL_ATTR_SSL_CA=/tmp/mysql-ca.pem
        ;;
      * )
        if [ ! -f "${MYSQL_ATTR_SSL_CA}" ]; then
          echo "Deployment configuration error: MYSQL_ATTR_SSL_CA must be a readable CA file path or PEM certificate." >&2
          exit 1
        fi
        ;;
    esac
  fi
fi

# Optionally run migrations when explicitly requested (e.g. local dev or init container)
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
until php -r '
try {
    $options = [];

    $sslCa = getenv("MYSQL_ATTR_SSL_CA");

    if ($sslCa) {
        $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
    }

    $dsn = "mysql:host=" . getenv("DB_HOST")
        . ";port=" . (getenv("DB_PORT") ?: 3306)
        . ";dbname=" . getenv("DB_DATABASE");

    new PDO(
        $dsn,
        getenv("DB_USERNAME"),
        getenv("DB_PASSWORD"),
        $options
    );

    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, "Database connection error: " . $e->getMessage() . PHP_EOL);
    exit(1);
}
'; do
    ATTEMPTS=$((ATTEMPTS + 1))
    echo "Waiting for database... attempt $ATTEMPTS/30"

    if [ "$ATTEMPTS" -ge 30 ]; then
        echo "Database connection failed after 30 attempts." >&2
        exit 1
    fi

    sleep 2
done

echo "Database connection successful."
  # echo "Waiting for database connection..."
  # ATTEMPTS=0
  # until php -r '
  #   try {
  #     $options = [];
  #     $sslCa = getenv("MYSQL_ATTR_SSL_CA");
  #     if ($sslCa) {
  #       $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
  #     }
  #     new PDO(
  #       "mysql:host=" . getenv("DB_HOST") . ";port=" . (getenv("DB_PORT") ?: 3306) . ";dbname=" . getenv("DB_DATABASE"),
  #       getenv("DB_USERNAME"),
  #       getenv("DB_PASSWORD"),
  #       $options
  #     );
  #     exit(0);
  #   } catch (Throwable $e) {
  #     fwrite(STDERR, $e->getMessage() . PHP_EOL);
  #     exit(1);
  #   }
  # '; do
  #   ATTEMPTS=$((ATTEMPTS + 1))
  #   if [ "$ATTEMPTS" -ge 30 ]; then
  #     # echo "Database connection timed out after 30 attempts."
  #     echo "Database connection successful.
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
