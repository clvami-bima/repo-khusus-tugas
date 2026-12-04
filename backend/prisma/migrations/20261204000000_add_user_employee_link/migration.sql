-- Menghubungkan akun login (users) ke data karyawan (employees).
ALTER TABLE "users" ADD COLUMN "employee_id" INTEGER;
CREATE UNIQUE INDEX "users_employee_id_key" ON "users"("employee_id");
ALTER TABLE "users" ADD CONSTRAINT "users_employee_id_fkey"
  FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION;