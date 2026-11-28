import React, { useState, useEffect, useMemo } from 'react';
import  {
  Users, UserPlus, Search, BriefcaseBusiness, DollarSign, LayoutDashboard,
  Building2, RefreshCw, Pencil, Trash2, X, Menu, ChevronDown, AlertCircle,
  CheckCircle2, LoaderCircle, Filter, Mail, BadgeCheck
} from 'lucide-react';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const emptyEmployee = { first_name: '', last_name: '', email: '', department: '', job_title: '', salary: '' };

async function api(path, options = {}) {
const response = await fetch(`${API_BASE_URL}${path}`, {    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
  }
  return payload;
}

function money(value) {
  const amount = Number(value || 0);
  return amount.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
}

function initials(employee) {
  return `${employee.first_name?.[0] || ''}${employee.last_name?.[0] || ''}`.toUpperCase() || '??';
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={19}/></button></div>
        {children}
      </section>
    </div>
  );
}

function EmployeeForm({ employee, onCancel, onSave, saving }) {
  const [form, setForm] = useState({ ...emptyEmployee, ...employee, salary: employee?.salary ?? '' });
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const submit = (event) => {
    event.preventDefault();
    onSave({ ...form, salary: form.salary === '' ? null : Number(form.salary) });
  };
  return (
    <form className="employee-form" onSubmit={submit}>
      <div className="form-grid">
        <label>First name<input required value={form.first_name} onChange={e => update('first_name', e.target.value)} placeholder="First name"/></label>
        <label>Last name<input required value={form.last_name} onChange={e => update('last_name', e.target.value)} placeholder="Last name"/></label>
        <label className="span-2">Email address<input required type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="name@company.com"/></label>
        <label>Department<input value={form.department} onChange={e => update('department', e.target.value)} placeholder="Engineering"/></label>
        <label>Job title<input value={form.job_title} onChange={e => update('job_title', e.target.value)} placeholder="Software Engineer"/></label>
        <label className="span-2">Salary (₹)<input type="number" min="0" step="0.01" value={form.salary} onChange={e => update('salary', e.target.value)} placeholder="Annual salary"/></label>
      </div>
      <div className="form-actions"><button type="button" className="btn btn-light" onClick={onCancel}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving && <LoaderCircle size={16} className="spin"/>}{saving ? 'Saving…' : 'Save employee'}</button></div>
    </form>
  );
}

export default function App() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All departments');
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadEmployees = async () => {
    setLoading(true); setError('');
    try {
      const data = await api('/employees');
      setEmployees(Array.isArray(data) ? data : data?.employees || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadEmployees(); }, []);

  const departments = useMemo(() => ['All departments', ...new Set(employees.map(e => e.department).filter(Boolean))], [employees]);
  const filtered = useMemo(() => employees.filter((e) => {
    const haystack = `${e.first_name} ${e.last_name} ${e.email} ${e.department} ${e.job_title}`.toLowerCase();
    return haystack.includes(search.toLowerCase()) && (department === 'All departments' || e.department === department);
  }), [employees, search, department]);
  const totalSalary = employees.reduce((sum, e) => sum + Number(e.salary || 0), 0);
  const avgSalary = employees.length ? totalSalary / employees.length : 0;

  const saveEmployee = async (payload) => {
    setSaving(true);
    try {
      if (modal?.employee?.id) {
        await api(`/employees/${modal.employee.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        setNotice('Employee updated successfully.');
      } else {
        await api('/employees', { method: 'POST', body: JSON.stringify(payload) });
        setNotice('Employee added successfully.');
      }
      setModal(null); await loadEmployees();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  const deleteEmployee = async (employee) => {
    if (!window.confirm(`Delete ${employee.first_name} ${employee.last_name}? This action cannot be undone.`)) return;
    try { await api(`/employees/${employee.id}`, { method: 'DELETE' }); setNotice('Employee deleted.'); await loadEmployees(); }
    catch (err) { setError(err.message); }
  };

  useEffect(() => { if (notice) { const timer = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(timer); } }, [notice]);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Users size={21}/></div><span>People<span className="brand-light">Flow</span></span></div>
        <div className="nav-label">WORKSPACE</div>
        <button className="nav-item active"><LayoutDashboard size={18}/> Dashboard</button>
        <button className="nav-item"><Users size={18}/> Employees <span className="nav-count">{employees.length}</span></button>
        <button className="nav-item"><Building2 size={18}/> Departments</button>
        <div className="sidebar-bottom"><div className="profile"><div className="profile-avatar">AR</div><div><strong>Admin User</strong><span>Administrator</span></div><ChevronDown size={16}/></div></div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="mobile-menu icon-btn" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>Dashboard</strong></div>
          <div className="topbar-right"><span className="status-dot"/><span className="status-text">API connected via config</span><button className="icon-btn" onClick={loadEmployees} title="Refresh"><RefreshCw size={17}/></button></div>
        </header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Employee dashboard</h1><p className="subheading">Manage your people, teams, and employee information.</p></div><button className="btn btn-primary" onClick={() => setModal({ employee: null })}><UserPlus size={17}/> Add employee</button></div>
          {error && <div className="alert alert-error"><AlertCircle size={18}/><span>{error}</span><button onClick={() => setError('')}><X size={16}/></button></div>}
          {notice && <div className="alert alert-success"><CheckCircle2 size={18}/><span>{notice}</span></div>}
          <section className="stats-grid">
            <Stat icon={<Users/>} label="Total employees" value={employees.length} detail="Active employee records" tint="blue"/>
            <Stat icon={<Building2/>} label="Departments" value={new Set(employees.map(e => e.department).filter(Boolean)).size} detail="Across the organization" tint="violet"/>
            <Stat icon={<BriefcaseBusiness/>} label="Filtered results" value={filtered.length} detail="Matching your current filters" tint="green"/>
            <Stat icon={<DollarSign/>} label="Average salary" value={money(avgSalary)} detail="Average across employee records" tint="orange"/>
          </section>
          <section className="table-card">
            <div className="table-title-row"><div><h2>Employee directory</h2><p>Browse and manage employee records</p></div><div className="table-tools"><div className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees..."/></div><div className="filter-box"><Filter size={16}/><select value={department} onChange={e => setDepartment(e.target.value)}>{departments.map(d => <option key={d}>{d}</option>)}</select></div></div></div>
            <div className="table-wrap"><table><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>JOB TITLE</th><th>SALARY</th><th>STATUS</th><th className="actions-head">ACTIONS</th></tr></thead><tbody>
              {loading ? <tr><td colSpan="6" className="empty"><LoaderCircle className="spin" size={22}/> Loading employee data…</td></tr> :
              filtered.length === 0 ? <tr><td colSpan="6" className="empty"><Users size={24}/><strong>No employees found</strong><span>Try changing your search or add an employee.</span></td></tr> :
              filtered.map((employee, index) => <tr key={employee.id ?? index}><td><div className="employee-cell"><div className={`avatar avatar-${index % 5}`}>{initials(employee)}</div><div className="employee-name"><strong>{employee.first_name} {employee.last_name}</strong><span><Mail size={13}/>{employee.email}</span></div></div></td><td><span className="department-pill">{employee.department || 'Unassigned'}</span></td><td className="job-title">{employee.job_title || '—'}</td><td className="salary">{money(employee.salary)}</td><td><span className="status-pill"><span/>Active</span></td><td><div className="actions"><button className="icon-btn edit-btn" title="Edit employee" onClick={() => setModal({ employee })}><Pencil size={16}/></button><button className="icon-btn delete-btn" title="Delete employee" onClick={() => deleteEmployee(employee)}><Trash2 size={16}/></button></div></td></tr>)
              }
            </tbody></table></div>
            <div className="table-footer"><span>Showing <strong>{filtered.length}</strong> of <strong>{employees.length}</strong> employees</span><span className="footer-note"><BadgeCheck size={15}/> Data loaded from backend API</span></div>
          </section>
          <footer className="footer">PeopleFlow Employee Management <span>•</span> React + Flask + MySQL</footer>
        </div>
      </main>
      {modal && <Modal title={modal.employee ? 'Edit employee' : 'Add employee'} onClose={() => setModal(null)}><EmployeeForm employee={modal.employee} onCancel={() => setModal(null)} onSave={saveEmployee} saving={saving}/></Modal>}
    </div>
  );
}

function Stat({ icon, label, value, detail, tint }) {
  return <div className="stat-card"><div className={`stat-icon ${tint}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></div>;
}
