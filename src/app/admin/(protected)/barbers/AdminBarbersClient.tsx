'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, CheckCircle2, UserCheck, UserMinus } from 'lucide-react';
import { useRouter } from 'next/navigation';

type Barber = {
  id: number;
  name: string;
  active: boolean;
};

export default function AdminBarbersClient({ initialBarbers }: { initialBarbers: Barber[] }) {
  const router = useRouter();
  const [barbers, setBarbers] = useState(initialBarbers);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [isEditing, setIsEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/barbers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al crear');
      }
      const newBarber = await res.json();
      const BARBER_ORDER = ['DemoA', 'DemoB', 'DemoC'];
      setBarbers([...barbers, newBarber].sort((a, b) => {
        const ai = BARBER_ORDER.indexOf(a.name);
        const bi = BARBER_ORDER.indexOf(b.name);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      }));
      setNewName('');
      setIsAdding(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id: number) => {
    if (!editName.trim()) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/barbers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al actualizar');
      }
      const updatedBarber = await res.json();
      setBarbers(barbers.map(b => b.id === id ? updatedBarber : b));
      setIsEditing(null);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (id: number, currentActive: boolean) => {
    if (!confirm(`¿Estás seguro de que deseas ${currentActive ? 'desactivar' : 'activar'} a este barbero?`)) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/barbers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !currentActive }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al actualizar estado');
      }
      const updatedBarber = await res.json();
      setBarbers(barbers.map(b => b.id === id ? updatedBarber : b));
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card" style={{ padding: '2rem' }}>
      
      {error && (
        <div className="alert-error" style={{ marginBottom: '1.5rem' }}>
          <span>⚠️</span> <p>{error}</p>
        </div>
      )}

      {/* Header action */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontFamily: "'Inter', sans-serif", fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 600 }}>
          Lista de Personal
        </h2>
        {!isAdding && (
          <button onClick={() => setIsAdding(true)} className="btn-gold" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Plus size={16} /> Nuevo Barbero
          </button>
        )}
      </div>

      {/* Add Form */}
      {isAdding && (
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nombre del barbero"
            className="input-gold"
            style={{ flex: 1 }}
            autoFocus
            required
          />
          <button type="submit" disabled={loading} className="btn-gold" style={{ padding: '0.5rem 1.5rem' }}>
            Guardar
          </button>
          <button type="button" disabled={loading} onClick={() => { setIsAdding(false); setError(null); }} className="btn-ghost" style={{ padding: '0.5rem 1.5rem' }}>
            Cancelar
          </button>
        </form>
      )}

      {/* Table */}
      <div style={{ overflowX: 'auto' }}>
        <table className="table-base">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Estado</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {barbers.map(barber => (
              <tr key={barber.id} style={{ opacity: barber.active ? 1 : 0.5 }}>
                <td style={{ color: 'var(--text-muted)' }}>#{barber.id}</td>
                <td>
                  {isEditing === barber.id ? (
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="input-gold"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.9rem' }}
                      autoFocus
                    />
                  ) : (
                    <span style={{ fontWeight: 600, color: barber.active ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {barber.name}
                    </span>
                  )}
                </td>
                <td>
                  {barber.active ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', background: 'rgba(92,184,138,0.1)', color: 'var(--success)', padding: '2px 8px', borderRadius: '12px' }}>
                      <UserCheck size={12} /> Activo
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', padding: '2px 8px', borderRadius: '12px' }}>
                      <UserMinus size={12} /> Inactivo
                    </span>
                  )}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                    {isEditing === barber.id ? (
                      <>
                        <button onClick={() => handleUpdate(barber.id)} disabled={loading} className="btn-gold" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}>Guardar</button>
                        <button onClick={() => setIsEditing(null)} disabled={loading} className="btn-ghost" style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem' }}>Cancelar</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => { setIsEditing(barber.id); setEditName(barber.name); }} disabled={loading} className="btn-ghost" style={{ padding: '0.4rem', color: 'var(--text-muted)' }} title="Editar Nombre">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleToggleActive(barber.id, barber.active)} disabled={loading} className="btn-ghost" style={{ padding: '0.4rem', color: barber.active ? 'var(--error)' : 'var(--success)' }} title={barber.active ? 'Desactivar Barbero' : 'Activar Barbero'}>
                          {barber.active ? <Trash2 size={16} /> : <CheckCircle2 size={16} />}
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {barbers.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                  No hay barberos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
