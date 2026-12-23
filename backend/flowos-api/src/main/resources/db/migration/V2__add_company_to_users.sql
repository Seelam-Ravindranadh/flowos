ALTER TABLE users
ADD COLUMN company_id BIGINT;

ALTER TABLE users
ADD CONSTRAINT fk_users_company
FOREIGN KEY (company_id) REFERENCES companies(id);

-- Backfill existing users to your demo company (company_id = 1)
UPDATE users SET company_id = 1 WHERE company_id IS NULL;