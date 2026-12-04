import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from '../src/validators/employee.schema';
import { loginSchema } from '../src/validators/auth.schema';

const validEmployee = {
  employee_code: 'EMP900',
  name: 'Budi Santoso',
  email: 'budi@company.com',
  join_date: '2026-01-15',
};

describe('createEmployeeSchema', () => {
  it('menerima data minimal yang valid', () => {
    assert.equal(createEmployeeSchema.safeParse(validEmployee).success, true);
  });

  it('menolak email dengan format salah', () => {
    const r = createEmployeeSchema.safeParse({ ...validEmployee, email: 'bukan-email' });
    assert.equal(r.success, false);
  });

  it('menolak gaji pokok negatif', () => {
    const r = createEmployeeSchema.safeParse({ ...validEmployee, base_salary: -1 });
    assert.equal(r.success, false);
  });

  it('menolak tanggal join yang tidak valid', () => {
    const r = createEmployeeSchema.safeParse({ ...validEmployee, join_date: 'kemarin' });
    assert.equal(r.success, false);
  });

  it('menolak field wajib yang kosong', () => {
    const r = createEmployeeSchema.safeParse({ ...validEmployee, name: '   ' });
    assert.equal(r.success, false);
  });

  it('membuang field asing dan men-trim string', () => {
    const r = createEmployeeSchema.parse({ ...validEmployee, name: '  Budi  ', role: 'admin' });
    assert.equal(r.name, 'Budi');
    assert.equal('role' in r, false);
  });
});

describe('updateEmployeeSchema', () => {
  it('menolak body kosong', () => {
    assert.equal(updateEmployeeSchema.safeParse({}).success, false);
  });

  it('menerima update sebagian (partial)', () => {
    assert.equal(updateEmployeeSchema.safeParse({ department: 'IT' }).success, true);
  });
});

describe('listEmployeesQuerySchema', () => {
  it('menerima filter department dan status', () => {
    const r = listEmployeesQuerySchema.parse({ department: 'IT', status: 'active' });
    assert.equal(r.department, 'IT');
    assert.equal(r.status, 'active');
  });

  it('mengubah page dan limit string menjadi angka', () => {
    const r = listEmployeesQuerySchema.parse({ page: '2', limit: '5' });
    assert.equal(r.page, 2);
    assert.equal(r.limit, 5);
  });

  it('menolak limit bukan angka atau di atas 100', () => {
    assert.equal(listEmployeesQuerySchema.safeParse({ limit: 'abc' }).success, false);
    assert.equal(listEmployeesQuerySchema.safeParse({ limit: '101' }).success, false);
  });
});

describe('loginSchema', () => {
  it('menolak body kosong', () => {
    assert.equal(loginSchema.safeParse({}).success, false);
  });

  it('menerima email dan password valid', () => {
    assert.equal(
      loginSchema.safeParse({ email: 'admin@company.com', password: 'admin123' }).success,
      true,
    );
  });
});