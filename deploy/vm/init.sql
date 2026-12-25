-- Only on an empty PostgreSQL volume. The NestJS process never gets the admin password.
\getenv app_password APP_PASSWORD
\getenv migration_password MIGRATION_PASSWORD
CREATE ROLE vethelp LOGIN PASSWORD :'migration_password';
CREATE ROLE vethelp_runtime LOGIN PASSWORD :'app_password';
ALTER DATABASE vethelp OWNER TO vethelp;
CREATE ROLE vethelp_ocr_byte_executor NOLOGIN;
