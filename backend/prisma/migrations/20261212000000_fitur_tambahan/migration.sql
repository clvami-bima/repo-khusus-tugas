ALTER TABLE "employees" ADD COLUMN "employee_group" VARCHAR(20) NOT NULL DEFAULT 'staff'
  CHECK ("employee_group" IN ('pejabat', 'staff'));

ALTER TABLE "payroll_periods" DROP CONSTRAINT "payroll_period_status_check";
ALTER TABLE "payroll_periods" ADD CONSTRAINT "payroll_period_status_check"
  CHECK ("status" IN ('draft', 'processing', 'completed', 'locked', 'cancelled'));

CREATE TABLE "payroll_budgets" (
  "year" INTEGER PRIMARY KEY,
  "amount" DECIMAL(16,2) NOT NULL CHECK ("amount" >= 0),
  "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "tickets" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" VARCHAR(150) NOT NULL,
  "category" VARCHAR(30) NOT NULL CHECK ("category" IN ('gaji', 'absensi', 'cuti', 'akun', 'lainnya')),
  "description" TEXT NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'open' CHECK ("status" IN ('open', 'in_progress', 'resolved', 'rejected')),
  "file_name" VARCHAR(200),
  "file_mime" VARCHAR(100),
  "file_data" BYTEA,
  "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "idx_tickets_user" ON "tickets"("user_id");

CREATE TABLE "ticket_comments" (
  "id" SERIAL PRIMARY KEY,
  "ticket_id" INTEGER NOT NULL REFERENCES "tickets"("id") ON DELETE CASCADE,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "body" TEXT NOT NULL,
  "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "idx_ticket_comments_ticket" ON "ticket_comments"("ticket_id");
