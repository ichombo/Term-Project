-- Privileged accounts must be provisioned through the private configuration.
UPDATE users SET role = 'customer', session_version = session_version + 1
WHERE role = 'admin';
