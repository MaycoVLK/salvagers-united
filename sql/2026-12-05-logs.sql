-- COURIERS UNITED · Moins de logs Supabase : chaque passage de pg_cron écrit des lignes de log.
-- La relance des messages Discord des jobs (simple filet de sécurité) passe de chaque minute à toutes les 5 minutes.
select cron.schedule('cu-job-discord-retry', '*/5 * * * *', 'select cu_private.job_discord_retry_run()');
